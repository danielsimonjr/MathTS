import type { Workbook } from '@danielsimonjr/mathts-workbook';
import type { SaveFile } from '../contract.mjs';
import type { InMemoryExportFormat } from '../export-io.mjs';

export type BrowserExportFormat = InMemoryExportFormat | 'lean';
export const sourceLimit = 4 * 1024 * 1024;
export const archiveLimit = 32 * 1024 * 1024;
export type FileKind = 'mdz' | 'mtsw';
export interface BrowserFileSnapshot {
  format: FileKind;
  bytes: Uint8Array<ArrayBuffer>;
}

export type FileRequest =
  | { kind: 'open'; input: BrowserFileSnapshot }
  | { kind: 'import'; bytes: Uint8Array<ArrayBuffer> }
  | {
      kind: 'save';
      original?: BrowserFileSnapshot;
      format: FileKind;
      workbook: Workbook;
      cellChanges?: SaveFile['cellChanges'];
    }
  | { kind: 'export'; format: BrowserExportFormat; archive: boolean; workbook: Workbook };

export interface FileResults {
  open: Workbook;
  import: Workbook;
  save: Uint8Array<ArrayBuffer>;
  export: string;
}

export type FileValue = FileResults[keyof FileResults];
