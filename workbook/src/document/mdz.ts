/**
 * MathTS workbook distribution profile v1. Only the stored source is editable.
 * Opening, verifying and rendering this profile never evaluate a workbook.
 */
import { createHash, randomUUID } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { isMap, isScalar, parseDocument, visit, type Document } from 'yaml';
import type { Workbook } from '../types.js';
import { validateChartSpecs } from './charts.js';
import { buildDependencyGraph } from './graph.js';
import { parseWorkbookDocument } from './parser.js';
import { assertNoPollution } from './yaml-safe.js';
import {
  MAX_SOURCE_BYTES,
  MAX_ARCHIVE_BYTES,
  readWorkbookZip,
  writeWorkbookZip,
} from './mdz-zip.js';

const PROFILE = 'https://mdz-format.org/profiles/mathts-workbook/v1';
const SOURCE = 'assets/data/workbook.mtsw';
const utf8 = new TextDecoder('utf-8', { fatal: true });

function mapping(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

/** Reject ambiguous YAML before converting scalars, expanding aliases or walking the model. */
export function decodeYaml(text: string) {
  const document = parseDocument(text, {
    schema: 'core',
    merge: false,
    prettyErrors: false,
    // Check duplicates by their JavaScript property names in one pass below.
    uniqueKeys: false,
  });
  const problem = document.errors[0] ?? document.warnings[0];
  if (problem) throw new Error('Invalid workbook YAML: ' + problem.message);
  let nodes = 0;
  visit(document, (_key, node, path) => {
    if (++nodes > 200000 || path.length > 64)
      throw new Error('Workbook YAML exceeds structural limits');
    if (isMap(node)) {
      const keys = new Set<string>();
      for (const pair of node.items) {
        if (!isScalar(pair.key)) throw new Error('Workbook YAML requires scalar keys');
        const key = String(pair.key.value ?? '');
        if (keys.has(key)) throw new Error('Duplicate workbook YAML key: ' + key);
        keys.add(key);
      }
    }
  });
  const value: unknown = document.toJS({ maxAliasCount: 0 });
  assertNoPollution(value);
  return { document, value };
}

/** Keep source tokens and comments for an edit of a validated YAML tree. */
export function readYamlDocument(text: string) {
  return decodeYaml(text).document;
}

/** Parse the closed profile's authoritative bytes and verify its graph and charts. */
export function readSource(source: Buffer): Workbook {
  return readSourceDocument(source).workbook;
}

/** Validate a decoded YAML workbook against the closed MDZ v1 source profile. */
export function validateSourceModel(raw: unknown, parsedWorkbook?: Workbook): Workbook {
  if (!mapping(raw) || !Array.isArray(raw.cells))
    throw new Error('Expected a workbook with a cells list');
  if (
    Object.hasOwn(raw, 'mtsw_version') ||
    (Object.hasOwn(raw, 'version') && raw.version !== '1.0')
  ) {
    throw new Error('Unsupported workbook version. Expected version "1.0" or the v1 default.');
  }
  for (const cell of raw.cells) {
    if (
      mapping(cell) &&
      Array.isArray(cell.depends_on) &&
      cell.depends_on.some((id) => typeof id !== 'string')
    ) {
      throw new Error('Expected depends_on to contain string identifiers');
    }
  }
  let workbook = parsedWorkbook;
  if (!workbook) {
    const parsed = parseWorkbookDocument(raw);
    if (!parsed.workbook) throw new Error(parsed.errors?.[0] ?? 'Invalid workbook');
    workbook = parsed.workbook;
  }
  // A topological order exists iff every dependency precedes its consumer.
  // Avoid materializing every cycle path on dense, untrusted graphs.
  const graph = buildDependencyGraph(workbook.cells);
  const seen = new Set<string>();
  for (const id of graph.executionOrder) {
    if (graph.nodes.get(id)?.dependencies.some((dep) => !seen.has(dep))) {
      throw new Error('Dependency cycle involving ' + id);
    }
    seen.add(id);
  }
  const chartProblem = validateChartSpecs(workbook, (text) => decodeYaml(text).value)[0];
  if (chartProblem) throw new Error(chartProblem);
  return workbook;
}

/** Validate once and retain the original YAML tree for selective copying. */
export function readSourceDocument(source: Buffer) {
  const { document, value: raw } = decodeYaml(utf8.decode(source));
  const workbook = validateSourceModel(raw);
  return { workbook, document };
}

/** Reproducible source-v1 projection. Only validated identifiers occur outside literal fences. */
function sourcePreview(workbook: Workbook): Buffer {
  const parts = [
    '# MathTS workbook',
    'Static source preview. No cells were run to produce this document.',
    'The original YAML is stored in `assets/data/workbook.mtsw`. Cached values are omitted from this preview.',
  ];
  for (const [index, cell] of workbook.cells.entries()) {
    parts.push(`## ${index + 1}. \`${cell.id}\` · ${cell.type}`);
    if (cell.dependsOn?.length) {
      parts.push('Depends on ' + cell.dependsOn.map((id) => '`' + id + '`').join(', '));
    }
    const literal = cell.content
      .replace(/\r\n?/g, '\n')
      .trimEnd()
      // MDZ content-line permits LF, printable ASCII and non-ASCII scalar values.
      .replace(
        /[^\n\x20-\x7e\u0080-\ud7ff\ue000-\u{10ffff}]/gu,
        (ch) => '\\u' + ch.charCodeAt(0).toString(16).padStart(4, '0')
      )
      .replaceAll('`', '\\u0060')
      .replaceAll('::', '\\u003a\\u003a');
    const frozen = literal.length > 0 && (cell.type === 'code' || cell.type === 'test');
    const directive = frozen
      ? `::cell{language="mathts" id="cell-${cell.id}" frozen="true"}\n`
      : '';
    const lang = frozen
      ? 'mathts'
      : cell.type === 'data' || cell.type === 'visualization'
        ? 'yaml'
        : 'text';
    parts.push(directive + '```' + lang + '\n' + literal + '\n```');
  }
  return Buffer.from(parts.join('\n\n') + '\n');
}

function digest(bytes: Buffer): string {
  return 'sha256:' + createHash('sha256').update(bytes).digest('hex');
}

/** Internal MDZ document identity metadata. */
export interface DocumentInfo {
  id: string;
  title: string;
  language?: string;
  created: string;
  modified: string;
}

/** Verified MDZ distribution members returned by verifyDistribution and encodeDistributionDetailed. */
export interface VerifiedDistribution {
  source: Buffer;
  info: DocumentInfo;
  preview: Buffer;
  workbook: Workbook;
  document?: Document;
}

/** Closed shape shared by the writer and reader. Only document metadata can vary. */
function distributionManifest(info: DocumentInfo, source: Buffer, preview: Buffer) {
  return {
    mdz_version: '2.0.0',
    document: { ...info, profile: PROFILE, content_id: digest(preview) },
    content: {
      entry_point: 'document.md',
      encoding: 'UTF-8',
      markdown_variant: 'CommonMark',
      extensions: ['cell'],
    },
    assets: {
      data: [
        {
          path: SOURCE,
          mime_type: 'application/yaml',
          encoding: 'utf-8',
          size_bytes: source.length,
          content_hash: digest(source),
        },
      ],
    },
    extensions: {
      mathts: {
        version: '1.0.0',
        config: { source: SOURCE, source_version: '1.0', preview: 'source-v1' },
      },
    },
    security: {
      permissions: {
        allow_scripts: false,
        allow_kernels: false,
        allow_external_links: false,
        allow_external_images: false,
        allow_external_includes: false,
      },
    },
  };
}

function timestamp(value: unknown): value is string {
  if (typeof value !== 'string' || value.length !== 24) return false;
  const time = Date.parse(value);
  return Number.isFinite(time) && new Date(time).toISOString() === value;
}

/** JSON.parse validates the syntax. Check decoded keys too, since duplicate keys normally win silently. */
function parseManifest(bytes: Buffer): Record<string, unknown> {
  const text = utf8.decode(bytes);
  const manifest: unknown = JSON.parse(text);
  if (!mapping(manifest)) throw new Error('Invalid MDZ manifest');
  const scopes: Set<string>[] = [];
  for (const token of text.matchAll(/([{}])|("(?:[^"\\]|\\.)*")\s*(:)?/g)) {
    if (token[1] === '{') scopes.push(new Set());
    else if (token[1] === '}') scopes.pop();
    else if (token[3]) {
      const keys = scopes[scopes.length - 1];
      const name: string = JSON.parse(token[2]);
      if (keys.has(name)) throw new Error('Duplicate MDZ manifest key: ' + name);
      keys.add(name);
    }
  }
  return manifest;
}

function verifyManifest(bytes: Buffer, source: Buffer, preview: Buffer): DocumentInfo {
  const manifest = parseManifest(bytes);
  if (!mapping(manifest.document) || manifest.document.profile !== PROFILE)
    throw new Error('Expected the MathTS workbook v1 profile');
  const { id, title, language, created, modified } = manifest.document;
  if (
    typeof id !== 'string' ||
    !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id) ||
    typeof title !== 'string' ||
    title.length === 0 ||
    !timestamp(created) ||
    !timestamp(modified)
  ) {
    throw new Error('Invalid MDZ document identity or timestamps');
  }
  // The reference SDK may emit empty inventories for the other standard asset types.
  const assets = manifest.assets;
  if (mapping(assets)) {
    for (const key of ['images', 'video', 'audio', 'models', 'documents', 'fonts', 'other']) {
      if (Array.isArray(assets[key]) && assets[key].length === 0) delete assets[key];
    }
  }
  const info: DocumentInfo = { id, title, created, modified };
  if (language !== undefined) {
    // Match the BCP 47 subset of the MDZ 2.0 manifest schema.
    if (typeof language !== 'string' || !/^[a-zA-Z]{2,3}(-[a-zA-Z0-9]{1,8})*$/.test(language))
      throw new Error('Invalid MDZ document language');
    info.language = language;
  }
  const expected = distributionManifest(info, source, preview);
  if (!isDeepStrictEqual(manifest, expected))
    throw new Error('Invalid MDZ profile fields, permissions, size or SHA-256 digest');
  return info;
}

/**
 * Package the original UTF-8 MathTS YAML and a static preview without evaluating cells.
 * Cached output and comments remain in the source. Review them before sharing.
 *
 * @param source - Original workbook bytes, up to 8 MiB.
 * @returns A new unsigned MDZ distribution archive.
 * @throws If the source or preview violates the MathTS v1 distribution profile.
 */
export function packWorkbook(source: Uint8Array): Buffer {
  return encodeDistribution(source);
}

/** Regenerate the derived projection and hashes, returning archive bytes and verified metadata. */
export function encodeDistributionDetailed(
  source: Uint8Array,
  original?: DocumentInfo,
  validated?: { raw: unknown; workbook: Workbook; document?: Document }
): VerifiedDistribution & { bytes: Buffer } {
  if (source.byteLength > MAX_SOURCE_BYTES) throw new Error('Workbook exceeds 8 MiB');
  const bytes = Buffer.from(source);
  let workbook: Workbook;
  let document: Document | undefined;
  if (validated) {
    workbook = validateSourceModel(validated.raw, validated.workbook);
    document = validated.document;
  } else {
    const read = readSourceDocument(bytes);
    workbook = read.workbook;
    document = read.document;
  }
  const preview = sourcePreview(workbook);
  const timestamp = new Date().toISOString();
  const sourceTitle = workbook.metadata.title;
  const title = typeof sourceTitle === 'string' && sourceTitle ? sourceTitle : 'MathTS workbook';
  const info = original
    ? {
        ...original,
        modified: timestamp,
        title,
      }
    : {
        id: randomUUID(),
        title,
        language: 'en', // source-v1 generates English headings and explanatory text.
        created: timestamp,
        modified: timestamp,
      };
  const manifest = distributionManifest(info, bytes, preview);
  const archive = writeWorkbookZip(Buffer.from(JSON.stringify(manifest, null, 2)), preview, bytes);
  return { bytes: archive, source: bytes, info, preview, workbook, document };
}

/** Regenerate the derived projection and hashes, preserving the identity of an existing document. */
export function encodeDistribution(source: Uint8Array, original?: DocumentInfo): Buffer {
  return encodeDistributionDetailed(source, original).bytes;
}

/**
 * Recover byte-identical YAML from an MDZ workbook after checking its ZIP envelope,
 * profile, digests, source semantics and preview. Integrity checks do not authenticate the author.
 *
 * @param archive - An MDZ MathTS workbook v1 package, up to 32 MiB.
 * @returns The original workbook bytes, including any UTF-8 BOM and line endings.
 * @throws If the archive, source or derived preview is invalid.
 */
export function extractWorkbook(archive: Uint8Array): Buffer {
  return verifyDistribution(archive).source;
}

/** Only return an archive identity after verification of all three members. */
export function verifyDistribution(archive: Uint8Array): VerifiedDistribution {
  if (archive.byteLength > MAX_ARCHIVE_BYTES) throw new Error('Archive exceeds 32 MiB');
  const { manifest, source, preview } = readWorkbookZip(Buffer.from(archive));
  const info = verifyManifest(manifest, source, preview);
  const { workbook, document } = readSourceDocument(source);
  if (!preview.equals(sourcePreview(workbook)))
    throw new Error('MDZ preview disagrees with the workbook source');
  return { source, info, preview, workbook, document };
}
