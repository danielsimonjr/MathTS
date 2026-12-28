import type { Workbook, CellResult, DocumentFile } from '@danielsimonjr/mathts-workbook';

export interface OpenFile {
  token: string;
  name: string;
  workbook: Workbook;
}

export interface SaveFile {
  token?: string;
  name: string;
  workbook: Workbook;
  saveAs: boolean;
  format?: DocumentFile['format'];
  /** Explicit cell renames. A null source denotes a new cell reusing a deleted ID. */
  cellChanges?: { from: string | null; to: string }[];
}

export type Result = Omit<CellResult, 'output'> & { output?: string; value?: unknown };
export interface Run {
  id: string;
  token?: string;
  workbook: Workbook;
  only?: string;
}

/** The only operations the sandboxed window can request. */
export interface Workbench {
  preview(source: string): Promise<string>;
  open(): Promise<OpenFile | null>;
  save(file: SaveFile): Promise<{ token: string; name: string } | null>;
  exportHtml(workbook: Workbook, token?: string): Promise<boolean>;
  run(request: Run): Promise<{ ok: boolean; cells: Result[] }>;
  cancel(id: string): Promise<void>;
  release(token: string): Promise<void>;
  dirty(count: number): void;
  convert(value: number, from: string, to: string): Promise<number>;
}

declare global {
  interface Window {
    workbench: Workbench;
  }
}
