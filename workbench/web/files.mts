import { serve } from './worker-channel.mjs';
import type { Workbook } from '@danielsimonjr/mathts-workbook';
import { Buffer } from 'buffer';
import { markAdded, recordRename } from '../../workbook/src/document/cell-history.js';
import {
  decodeYaml,
  encodeDistribution,
  verifyDistribution,
  type DocumentInfo,
} from '../../workbook/src/document/mdz.js';
import {
  CELL_TYPE_KEYS,
  isV2Version,
  parseWorkbookDocument,
  serializeWorkbook,
  validateWorkbookObject,
} from '../../workbook/src/document/parser.js';
import { updateSourceDetailed } from '../../workbook/src/document/update-source.js';
import {
  archiveLimit,
  sourceLimit,
  type FileRequest,
  type BrowserFileSnapshot,
} from './file-protocol.mjs';
import { checkedModel, checkedBrowserSnapshot } from './validation.mjs';

function checkSize(bytes: Uint8Array) {
  if (bytes.byteLength > sourceLimit) throw new Error('Workbook exceeds 4 MiB.');
}

function parse(bytes: Uint8Array, structured: boolean): Workbook {
  checkSize(bytes);
  if (
    bytes.length >= 4 &&
    [0x04034b50, 0x06054b50, 0x08074b50].includes(
      new DataView(bytes.buffer, bytes.byteOffset, 4).getUint32(0, true)
    )
  ) {
    throw new Error('Open workbook archives as .mdz files.');
  }
  const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  const { value } = decodeYaml(text);
  if (
    structured &&
    value &&
    typeof value === 'object' &&
    'cells' in value &&
    Array.isArray(value.cells)
  ) {
    const cells = value.cells;
    if (
      cells.some(
        (cell) =>
          cell &&
          typeof cell === 'object' &&
          'type' in cell &&
          !CELL_TYPE_KEYS.some((key) => Object.hasOwn(cell, key))
      )
    ) {
      return checkedModel(
        validateWorkbookObject({
          ...value,
          cells: cells.map((cell) => {
            if (
              !cell ||
              typeof cell !== 'object' ||
              !('type' in cell) ||
              typeof cell.content !== 'string'
            ) {
              throw new Error('Structured imports require a type and source text for every cell.');
            }
            return { ...cell, dependsOn: cell.dependsOn ?? cell.depends_on };
          }),
        })
      );
    }
  }
  return checkedModel(parseWorkbookDocument(value));
}

interface Original {
  source: Buffer;
  workbook: Workbook;
  info?: DocumentInfo;
}

function read({ format, bytes }: BrowserFileSnapshot): Original {
  if (format === 'mdz') {
    if (bytes.byteLength > archiveLimit) throw new Error('Archive exceeds 32 MiB.');
    const { source, info, workbook } = verifyDistribution(bytes);
    checkSize(source);
    return { source, info, workbook };
  }
  return { workbook: parse(bytes, false), source: Buffer.from(bytes) };
}

type Save = Extract<FileRequest, { kind: 'save' }>;

// Re-establish source-row identities after structured cloning. Never infer a rename from equal text.
function restoreChanges(before: Workbook, next: Workbook, changes: Save['cellChanges'] = []) {
  const previous = new Map(before.cells.map((cell) => [cell.id, cell]));
  const targets = new Map(next.cells.map((cell, index) => [cell.id, index]));
  const used = new Set<string>();
  const assigned = new Set<string>();
  for (const { from, to } of changes) {
    const row = previous.get(from ?? to);
    const index = targets.get(to);
    if (
      !row ||
      index === undefined ||
      used.has(row.id) ||
      assigned.has(to) ||
      (from !== null && (targets.has(from) || previous.has(to)))
    ) {
      throw new Error('Ambiguous cell changes. Save each rename separately.');
    }
    used.add(row.id);
    assigned.add(to);
    if (from === null) markAdded(next.cells[index]);
    else {
      const cell = { ...next.cells[index], id: from };
      recordRename(cell, to);
      cell.id = to;
      next.cells[index] = cell;
    }
  }
}

function save(request: Save) {
  const workbook = checkedBrowserSnapshot(request.workbook);
  const archive = request.format === 'mdz';
  if (archive && isV2Version(workbook.version)) {
    throw new Error('MDZ supports version 1.0. Save a YAML (.mtsw) copy instead.');
  }
  const prior = request.original && read(request.original);
  let source: Buffer;
  if (prior) {
    restoreChanges(prior.workbook, workbook, request.cellChanges);
    const updated = updateSourceDetailed(prior.source, workbook, prior, { allowUpgrade: !archive });
    if (updated.unchanged && request.original?.format === request.format)
      return request.original.bytes;
    source = updated.source;
  } else {
    source = Buffer.from(serializeWorkbook(workbook));
    parse(source, false);
  }
  checkSize(source);
  return new Uint8Array(archive ? encodeDistribution(source, prior?.info) : source);
}

async function processFile(request: FileRequest) {
  switch (request.kind) {
    case 'open':
      return read(request.input).workbook;
    case 'import':
      return parse(request.bytes, true);
    case 'save':
      return save(request);
    case 'export': {
      const { report } = await import('./file-reports.mjs');
      return report(checkedBrowserSnapshot(request.workbook), request.format, request.archive);
    }
    default:
      throw new Error('Unknown document operation.');
  }
}

serve(async (request: FileRequest) => {
  const value = await processFile(request);
  return { value, transfer: value instanceof Uint8Array ? [value.buffer] : undefined };
});
