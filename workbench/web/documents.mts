import type { Workbook } from '@danielsimonjr/mathts-workbook';
import type { OpenFile, SaveFile, Workbench } from '../contract.mjs';
import type { BrowserExportFormat } from './file-protocol.mjs';
import {
  archiveLimit,
  sourceLimit,
  type FileKind,
  type FileRequest,
  type FileResults,
  type FileValue,
  type BrowserFileSnapshot,
} from './file-protocol.mjs';
import { WorkerChannel } from './worker-channel.mjs';

const formats = {
  html: ['html', 'text/html'],
  lean: ['lean', 'text/plain'],
  ipynb: ['ipynb', 'application/x-ipynb+json'],
  tex: ['tex', 'application/x-latex'],
  'tex-fragment': ['tex', 'application/x-latex'],
  json: ['json', 'application/json'],
  dot: ['dot', 'text/vnd.graphviz'],
  mermaid: ['mmd', 'text/vnd.mermaid'],
} satisfies Record<BrowserExportFormat, [string, string]>;

interface LocalHandle extends FileSystemFileHandle {
  requestPermission?(options: { mode: 'readwrite' }): Promise<PermissionState>;
}

interface Picker {
  showOpenFilePicker?(options: { types: FileType[]; multiple: false }): Promise<LocalHandle[]>;
  showSaveFilePicker?(options: { types: FileType[]; suggestedName: string }): Promise<LocalHandle>;
}
interface FileType {
  description: string;
  accept: Record<string, string[]>;
}
interface LocalFile extends BrowserFileSnapshot {
  name: string;
  handle?: LocalHandle;
}

function basename(name: string) {
  const cleaned = name
    .replace(/\.(mdz|mtsw|json|ya?ml)$/i, '')
    .replace(/[\p{Cc}\p{Cf}<>:"/\\|?*]/gu, '_')
    .trim()
    .slice(0, 120);
  return !cleaned || /^[. _]+$/.test(cleaned) ? 'Workbook' : cleaned;
}

/** Hand a generated copy to the browser without claiming it was written to disk. */
export function download(name: string, data: Blob) {
  const link = document.createElement('a');
  const url = URL.createObjectURL(data);
  try {
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}

function fileInput(extensions: string[]): Promise<File | undefined> {
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = extensions.join(',');
    input.onchange = () => resolve(input.files?.[0]);
    input.oncancel = () => resolve(undefined);
    input.click();
  });
}

const types = (extensions: string[]): FileType[] => [
  { description: 'MathTS workbook', accept: { 'application/octet-stream': extensions } },
];

async function chooseFile(picker: Picker, structured: boolean) {
  const extensions = structured ? ['.json', '.yaml', '.yml', '.mtsw'] : ['.mdz', '.mtsw'];
  let handle: LocalHandle | undefined;
  if (picker.showOpenFilePicker) {
    [handle] = await picker.showOpenFilePicker({ types: types(extensions), multiple: false });
    if (!handle) return;
  }
  const file = handle ? await handle.getFile() : await fileInput(extensions);
  if (!file) return;
  const suffix = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
  if (!extensions.includes(suffix))
    throw new Error('Expected a ' + extensions.join(' or ') + ' file.');
  const format = suffix === '.mdz' ? 'mdz' : 'mtsw';
  if (file.size > (format === 'mdz' ? archiveLimit : sourceLimit)) {
    throw new Error(format === 'mdz' ? 'Archive exceeds 32 MiB.' : 'Workbook exceeds 4 MiB.');
  }
  return { handle, file, format } as const;
}

function sameBytes(left: Uint8Array, right: Uint8Array): boolean {
  return left.length === right.length && left.every((byte, i) => byte === right[i]);
}

/** Keep picker handles and originals in this page only. Workers receive a byte snapshot. */
export function createBrowserDocuments() {
  const picker: Picker = window.top === window ? (window as Window & Picker) : {};
  const opened = new Map<string, LocalFile>();
  const worker = new WorkerChannel<FileRequest, FileValue>(new URL('./files.js', document.baseURI));
  function request<Q extends FileRequest>(input: Q) {
    return worker.request(input) as Promise<FileResults[Q['kind']]>;
  }
  function documentFor(token?: string): LocalFile | undefined {
    if (!token) return;
    const entry = opened.get(token);
    if (!entry) throw new Error('This document is no longer open.');
    return entry;
  }
  function isArchive(token?: string) {
    return documentFor(token)?.format === 'mdz';
  }
  async function checkAvailable(handle: LocalHandle) {
    for (const entry of opened.values()) {
      if (entry.handle && (await entry.handle.isSameEntry(handle))) {
        throw new Error('That file is already open. Choose a different file.');
      }
    }
  }

  let pending = false;
  async function operation<T>(task: () => Promise<T>): Promise<T | null> {
    if (pending) throw new Error('Wait for the current file operation to finish.');
    pending = true;
    try {
      return await task();
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return null;
      throw error;
    } finally {
      pending = false;
    }
  }

  function open(structured: boolean): Promise<OpenFile | null> {
    return operation(async () => {
      const selection = await chooseFile(picker, structured);
      if (!selection) return null;
      const { handle, file, format } = selection;
      if (handle && !structured) await checkAvailable(handle);
      const bytes = new Uint8Array(await file.arrayBuffer());
      if (structured) {
        const workbook = await request({ kind: 'import', bytes });
        return { name: basename(file.name).replace(/\.(mdz|mtsw)$/i, ''), token: '', workbook };
      }
      const workbook = await request({ kind: 'open', input: { format, bytes } });
      const token = crypto.randomUUID();
      opened.set(token, { handle, bytes, format, name: file.name });
      return { name: file.name, token, workbook };
    });
  }

  function save(file: SaveFile) {
    return operation(async () => {
      const current = documentFor(file.token);
      const v2 = ['2', '2.0'].includes(file.workbook.version);
      const format: FileKind = file.format ?? current?.format ?? (v2 ? 'mtsw' : 'mdz');
      if (format === 'mdz' && v2) throw new Error('Save version 2 workbooks as YAML (.mtsw).');
      const replace = !file.saveAs && current?.format === format;
      const name = replace ? current.name : basename(file.name) + '.' + format;
      // The picker and permission request must run inside the original user activation.
      const handle = replace
        ? current.handle
        : await picker.showSaveFilePicker?.({
            types: types(['.' + format]),
            suggestedName: name,
          });
      if (handle && !replace) {
        if (!handle.name.toLowerCase().endsWith('.' + format))
          throw new Error('Choose a .' + format + ' filename.');
        await checkAvailable(handle);
      }
      if (
        handle?.requestPermission &&
        (await handle.requestPermission({ mode: 'readwrite' })) !== 'granted'
      ) {
        throw new Error('File permission denied. Use Save As to choose a new destination.');
      }
      const original = current && { format: current.format, bytes: current.bytes };
      const bytes = await request({
        kind: 'save',
        original,
        format,
        workbook: file.workbook,
        cellChanges: file.cellChanges,
      });
      documentFor(file.token);
      if (handle) {
        const options = { keepExistingData: false, mode: 'exclusive' };
        const stream = await handle.createWritable(options);
        try {
          // Recheck the original after opening the temporary write stream and before committing.
          const prior = await handle.getFile();
          if (replace) {
            if (
              prior.size !== current.bytes.length ||
              !sameBytes(current.bytes, new Uint8Array(await prior.arrayBuffer()))
            ) {
              throw new Error('The file changed outside Workbench. Save As to keep both versions.');
            }
          } else if (prior.size) throw new Error('Choose a new destination for Save As.');
          await stream.write(bytes);
          documentFor(file.token);
          await stream.close();
        } catch (error) {
          await stream.abort().catch(() => {});
          throw error;
        }
      } else download(name, new Blob([bytes], { type: 'application/octet-stream' }));

      documentFor(file.token);
      const token = replace && file.token ? file.token : crypto.randomUUID();
      if (file.token) opened.delete(file.token);
      const savedName = handle?.name ?? name;
      opened.set(token, { handle, name: savedName, bytes, format });
      return { token, name: savedName, downloaded: !handle };
    });
  }

  function report(workbook: Workbook, format: BrowserExportFormat, token?: string) {
    return request({ kind: 'export', workbook, format, archive: isArchive(token) });
  }

  const exportFormat: Workbench['exportFormat'] = async (workbook, format, token) => {
    if (!Object.hasOwn(formats, format))
      throw new Error('This format requires the desktop Workbench.');
    const key = format as BrowserExportFormat;
    const [extension, type] = formats[key];
    const name = basename(documentFor(token)?.name ?? workbook.metadata.title ?? 'Workbook');
    download(name + '.' + extension, new Blob([await report(workbook, key, token)], { type }));
    return true;
  };

  return {
    open: () => open(false),
    importStructured: () => open(true),
    release: async (token: string) => {
      opened.delete(token);
    },
    save,
    exportFormat,
    exportHtml: (workbook: Workbook, token?: string) => exportFormat(workbook, 'html', token),
    isArchive,
    report,
  };
}
