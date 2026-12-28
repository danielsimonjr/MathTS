import { parentPort } from 'node:worker_threads';
import { render, type InputType, type OutputFormat } from '@danielsimonjr/sciengjs';

type ExpressionParseModule = Pick<
  typeof import('@danielsimonjr/mathts-expression'),
  'mathMLDocument' | 'parse'
>;

let exprModulePromise: Promise<ExpressionParseModule> | undefined;

function loadExpressionParser(): Promise<ExpressionParseModule> {
  if (!exprModulePromise) {
    exprModulePromise = import('@danielsimonjr/mathts-expression').then((mod) => ({
      mathMLDocument: mod.mathMLDocument,
      parse: mod.parse,
    }));
  }
  return exprModulePromise;
}

export type SciEngWorkerKind = 'equation' | 'mathml' | 'graphviz' | 'chemistry' | 'cad';
export type SciEngOutputFormat = 'svg' | 'png' | 'json';
export type ChemistryInputType = 'smiles' | 'mol' | 'sdf';
export type CadInputType = 'cad' | 'stl' | 'step' | 'brep' | 'obj' | 'ply';

export interface SciEngWorkerRequest {
  id: number;
  kind: SciEngWorkerKind;
  source: string | Uint8Array;
  format: SciEngOutputFormat;
  inputType?: ChemistryInputType | CadInputType;
  scale?: number;
}

export type SciEngWorkerReply =
  | {
      id: number;
      ok: true;
      format: SciEngOutputFormat;
      mime: string;
      backend: string;
      bytes: Uint8Array;
      warnings: string[];
    }
  | {
      id: number;
      ok: false;
      error: string;
    };

const MAX_EQUATION_CHARS = 2_048;
const MAX_TEXT_SOURCE_BYTES = 65_536;
const MAX_BINARY_SOURCE_BYTES = 262_144;
const MAX_OUTPUT_BYTES = 1024 * 1024;
const MAX_PNG_PIXELS = 4_000_000;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;

const BINARY_CAD_TYPES = new Set<CadInputType>(['stl', 'step', 'brep', 'ply']);
const TEXT_CAD_TYPES = new Set<CadInputType>(['cad', 'obj']);
const CHEMISTRY_TYPES = new Set<ChemistryInputType>(['smiles', 'mol', 'sdf']);

const utf8Decoder = new TextDecoder('utf-8', { fatal: true });
const utf8Encoder = new TextEncoder();

function baseConfig(maxSourceBytes: number) {
  return {
    allowNetwork: 'none' as const,
    maxMathChars: 32_768,
    maxSourceBytes,
    maxMemoryMb: 192,
    timeoutMs: 12_000,
  };
}

function validateScale(scale: unknown): number {
  if (scale === undefined) return 2;
  if (typeof scale !== 'number' || !Number.isFinite(scale) || scale < 0.5 || scale > 4) {
    throw new Error('Render scale must be a finite number between 0.5 and 4.');
  }
  return scale;
}

function hasPngSignature(bytes: Uint8Array): boolean {
  if (bytes.byteLength < 24) return false;
  for (let i = 0; i < PNG_SIGNATURE.length; i++) {
    if (bytes[i] !== PNG_SIGNATURE[i]) return false;
  }
  return true;
}

function validatePngOutput(bytes: Uint8Array, mime: string): void {
  if (mime !== 'image/png' || !hasPngSignature(bytes)) {
    throw new Error('SciEngJS returned an invalid PNG image.');
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const width = view.getUint32(16, false);
  const height = view.getUint32(20, false);
  if (
    bytes.byteLength > MAX_OUTPUT_BYTES ||
    width === 0 ||
    height === 0 ||
    width * height > MAX_PNG_PIXELS
  ) {
    throw new Error('Rendered PNG exceeds workbench size or pixel limits.');
  }
}

function validateSvgOutput(bytes: Uint8Array, mime: string): void {
  if (mime !== 'image/svg+xml') {
    throw new Error('SciEngJS returned an unexpected MIME type for SVG output.');
  }
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_OUTPUT_BYTES) {
    throw new Error('Rendered SVG exceeds the 1 MiB workbench limit.');
  }
  const svg = utf8Decoder.decode(bytes);
  if (!svg.includes('<svg') || !svg.includes('</svg>')) {
    throw new Error('SciEngJS returned malformed SVG output.');
  }
  if (
    /<!(?:DOCTYPE|ENTITY)\b/i.test(svg) ||
    /<\s*(?:script|foreignObject|iframe|object|embed|applet|meta|link|base)\b/i.test(svg) ||
    /<[^!?][^>]*[\s/]on[a-z]+\s*=/i.test(svg) ||
    /(?:javascript|vbscript)\s*:/i.test(svg) ||
    /(?:^|[\s<])(?:xlink:)?(?:href|src|action|formaction|poster)\s*=\s*["']?\s*(?:https?:|\/\/|file:|ftp:|data:)/i.test(
      svg
    ) ||
    /@import\b/i.test(svg) ||
    /url\(\s*["']?\s*(?:https?:|\/\/|file:|ftp:|javascript:|vbscript:|data:)/i.test(svg) ||
    /expression\s*\(/i.test(svg)
  ) {
    throw new Error('Rendered SVG contains disallowed active or external content.');
  }
}

function validateJsonOutput(bytes: Uint8Array, mime: string): void {
  if (mime !== 'application/json') {
    throw new Error('SciEngJS returned an unexpected MIME type for JSON output.');
  }
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_OUTPUT_BYTES) {
    throw new Error('Rendered JSON exceeds the 1 MiB workbench limit.');
  }
  const text = utf8Decoder.decode(bytes);
  JSON.parse(text);
}

function toTransferableBytes(bytes: Uint8Array): { view: Uint8Array; buffer: ArrayBuffer } {
  if (
    bytes.buffer instanceof ArrayBuffer &&
    bytes.byteOffset === 0 &&
    bytes.byteLength === bytes.buffer.byteLength
  ) {
    return { view: bytes, buffer: bytes.buffer };
  }
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return { view: copy, buffer: copy.buffer };
}

function checkTextSource(source: unknown, maxBytes: number, label: string): string {
  if (typeof source !== 'string' || !source.trim()) {
    throw new Error(`Enter a non-empty ${label} source.`);
  }
  if (utf8Encoder.encode(source).byteLength > maxBytes) {
    throw new Error(`${label} source exceeds the ${maxBytes} byte limit.`);
  }
  return source;
}

async function resolveRenderParams(request: SciEngWorkerRequest): Promise<{
  type: InputType;
  source: string | Uint8Array;
  format: SciEngOutputFormat;
  options?: Record<string, unknown>;
  maxSourceBytes: number;
}> {
  const format = request.format;
  if (format !== 'svg' && format !== 'png' && format !== 'json') {
    throw new Error(`Unsupported SciEngJS output format: ${String(format)}`);
  }
  const scale = validateScale(request.scale);

  switch (request.kind) {
    case 'equation': {
      if (format === 'json') {
        throw new Error('Equation rendering supports "svg" and "png" formats only.');
      }
      if (
        typeof request.source !== 'string' ||
        request.source.length > MAX_EQUATION_CHARS ||
        !request.source.trim()
      ) {
        throw new Error('Enter a MathTS expression of up to 2,048 characters to preview.');
      }
      // Parse-only conversion: never evaluate expressions or accept raw HTML/SVG markup.
      const { mathMLDocument, parse } = await loadExpressionParser();
      const mathml = mathMLDocument(parse(request.source));
      return {
        type: 'mathml',
        source: mathml,
        format,
        options: format === 'png' ? { scale } : undefined,
        maxSourceBytes: MAX_TEXT_SOURCE_BYTES,
      };
    }

    case 'mathml': {
      if (format === 'json') {
        throw new Error('MathML rendering supports "svg" and "png" formats only.');
      }
      const source = checkTextSource(request.source, MAX_TEXT_SOURCE_BYTES, 'MathML');
      if (!source.includes('<math')) {
        throw new Error('MathML source must contain a <math> root element.');
      }
      return {
        type: 'mathml',
        source,
        format,
        options: format === 'png' ? { scale } : undefined,
        maxSourceBytes: MAX_TEXT_SOURCE_BYTES,
      };
    }

    case 'graphviz': {
      const source = checkTextSource(request.source, MAX_TEXT_SOURCE_BYTES, 'Graphviz DOT');
      return {
        type: 'dot',
        source,
        format,
        options: format === 'png' ? { scale } : undefined,
        maxSourceBytes: MAX_TEXT_SOURCE_BYTES,
      };
    }

    case 'chemistry': {
      const chemType = (request.inputType ?? 'smiles') as ChemistryInputType;
      if (!CHEMISTRY_TYPES.has(chemType)) {
        throw new Error(`Unsupported chemistry input type: ${String(chemType)}`);
      }
      if (format === 'json' && chemType !== 'sdf') {
        throw new Error(`Chemistry type "${chemType}" supports "svg" and "png" formats only.`);
      }
      const source = checkTextSource(request.source, MAX_TEXT_SOURCE_BYTES, chemType.toUpperCase());
      return {
        type: chemType,
        source,
        format,
        options: format === 'png' ? { scale } : undefined,
        maxSourceBytes: MAX_TEXT_SOURCE_BYTES,
      };
    }

    case 'cad': {
      const cadType = (request.inputType ?? 'cad') as CadInputType;
      if (!TEXT_CAD_TYPES.has(cadType) && !BINARY_CAD_TYPES.has(cadType)) {
        throw new Error(`Unsupported CAD/mesh input type: ${String(cadType)}`);
      }
      if (format === 'png') {
        throw new Error(
          `Offline CAD/mesh rendering for "${cadType}" supports "svg"` +
            (cadType === 'cad' || cadType === 'ply' ? ' and "json"' : '') +
            ' (PNG requires a browser stage).'
        );
      }
      if (format === 'json' && cadType !== 'cad' && cadType !== 'ply') {
        throw new Error(`CAD/mesh type "${cadType}" does not support "json" output.`);
      }
      if (BINARY_CAD_TYPES.has(cadType)) {
        if (!(request.source instanceof Uint8Array) || request.source.byteLength === 0) {
          throw new Error(`CAD/mesh type "${cadType}" requires non-empty Uint8Array bytes.`);
        }
        if (request.source.byteLength > MAX_BINARY_SOURCE_BYTES) {
          throw new Error(
            `Binary ${cadType} source exceeds the ${MAX_BINARY_SOURCE_BYTES} byte limit.`
          );
        }
        return {
          type: cadType,
          source: request.source,
          format,
          maxSourceBytes: MAX_BINARY_SOURCE_BYTES,
        };
      }
      const source = checkTextSource(request.source, MAX_TEXT_SOURCE_BYTES, cadType.toUpperCase());
      return {
        type: cadType,
        source,
        format,
        maxSourceBytes: MAX_TEXT_SOURCE_BYTES,
      };
    }

    default:
      throw new Error(`Unsupported SciEngJS worker request kind: ${String(request.kind)}`);
  }
}

const port = parentPort;
if (!port) throw new Error('Run SciEngJS renderer in a worker.');

port.on('message', async (request: SciEngWorkerRequest) => {
  const id = typeof request?.id === 'number' ? request.id : 0;
  try {
    if (!request || typeof request !== 'object') {
      throw new Error('Invalid SciEngJS worker request.');
    }
    const resolved = await resolveRenderParams(request);
    const result = await render(
      {
        type: resolved.type,
        source: resolved.source,
        format: resolved.format as OutputFormat,
        ...(resolved.options ? { options: resolved.options } : {}),
      },
      baseConfig(resolved.maxSourceBytes)
    );

    if (resolved.format === 'png') {
      validatePngOutput(result.bytes, result.mime);
    } else if (resolved.format === 'svg') {
      validateSvgOutput(result.bytes, result.mime);
    } else {
      validateJsonOutput(result.bytes, result.mime);
    }

    const { view, buffer } = toTransferableBytes(result.bytes);
    const reply: SciEngWorkerReply = {
      id,
      ok: true,
      format: resolved.format,
      mime: result.mime,
      backend: result.backend,
      bytes: view,
      warnings: Array.isArray(result.warnings) ? result.warnings : [],
    };
    port.postMessage(reply, [buffer]);
  } catch (error) {
    const reply: SciEngWorkerReply = {
      id,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
    };
    port.postMessage(reply);
  }
});
