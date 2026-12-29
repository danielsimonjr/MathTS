import type { Cell } from '@danielsimonjr/mathts-workbook';
import type {} from './contract.mjs';

type PreviewTask = () => Promise<void>;

/**
 * The window has one preview worker. Finish its current request before starting
 * another, even when a row disappears. A manual preview jumps ahead of rows.
 */
export function createPreviewQueue(render: (source: string) => Promise<string>) {
  const manual = new Set<PreviewTask>();
  const rows = new Set<PreviewTask>();
  let running = false;

  async function drain() {
    if (running) return;
    running = true;
    while (manual.size || rows.size) {
      const queue = manual.size ? manual : rows;
      const job = queue.values().next().value!;
      queue.delete(job);
      await job();
    }
    running = false;
  }

  return function request(source: string, row?: AbortSignal): Promise<string> {
    return new Promise((resolve, reject) => {
      row?.throwIfAborted();
      const cancel = () => {
        rows.delete(job);
        reject(row?.reason);
      };
      async function job() {
        try {
          const url = await render(source);
          if (!row?.aborted) resolve(url);
        } catch (error) {
          if (!row?.aborted) reject(error);
        } finally {
          row?.removeEventListener('abort', cancel);
        }
      }
      if (row) {
        rows.add(job);
        row.addEventListener('abort', cancel, { once: true });
      } else manual.add(job);
      void drain();
    });
  };
}

const requestPreview = createPreviewQueue((source) => window.workbench.preview(source));

/** Request a foreground preview without running the expression. */
export function previewEquation(source: string): Promise<string> {
  return requestPreview(source);
}

// Notes allow a small set of typographic marks. All other input, including
// arbitrary HTML, URLs and image references, remains inert text.
function inlineText(parent: HTMLElement, line: string) {
  let at = 0;
  for (const match of line.matchAll(/\*\*([^*]+)\*\*|`([^`]+)`/g)) {
    const span = parent.ownerDocument.createElement(match[1] ? 'strong' : 'code');
    span.textContent = match[1] ?? match[2];
    parent.append(line.slice(at, match.index), span);
    at = match.index + match[0].length;
  }
  parent.append(line.slice(at));
}

function note(target: HTMLElement, source: string) {
  target.dataset.presentation = 'note';
  // A large pasted note should cost one text node instead of thousands of elements.
  if (source.length > 8192) return;
  const doc = target.ownerDocument;
  const blocks = doc.createDocumentFragment();
  let list: HTMLUListElement | undefined;
  for (const line of source.split(/\r?\n/)) {
    const bullet = /^\s*[-*+]\s+(.+)/.exec(line);
    if (bullet) {
      if (!list) {
        list = doc.createElement('ul');
        blocks.append(list);
      }
      const item = doc.createElement('li');
      inlineText(item, bullet[1]);
      list.append(item);
      continue;
    }
    list = undefined;
    if (!line.trim()) continue;
    const title = /^(#{1,5})\s+(.+)/.exec(line);
    const block = doc.createElement(title ? 'h' + (title[1].length + 1) : 'p');
    inlineText(block, title?.[2] ?? line);
    blocks.append(block);
  }
  target.replaceChildren(blocks);
}

/** Keep statements literal when rendering could hide code or change its meaning. */
export function canTypeset(type: Cell['type'], source: string) {
  if (source.length > 2048 || !source.trim()) return false;
  if (type === 'equation') return true;
  if (type !== 'code' && type !== 'test') return false;
  // MathML maps both assignment and equality to "=" and omits comments.
  return !/[#;"'\r\n]|(?<![<>=!])=(?!=)/.test(source);
}

/**
 * Display a notebook cell or Source preview. The source is available immediately and
 * remains in place for unsupported expressions or a failed PNG decode.
 * Dispose before reusing the element or switching to the source editor.
 */
export function renderCell(target: HTMLElement, cell: Cell, fallback = cell.content): () => void {
  const source = cell.content;
  target.dataset.presentation = 'source';
  target.textContent = cell.type === 'markdown' ? source : fallback;
  if (cell.type === 'markdown') note(target, source);
  if (!canTypeset(cell.type, source)) return () => {};

  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: AbortController | undefined;
  let disposed = false;
  function cancel() {
    clearTimeout(timer);
    pending?.abort();
    pending = undefined;
  }
  function dispose() {
    disposed = true;
    observer.disconnect();
    target.style.removeProperty('height');
    cancel();
  }
  async function display(signal: AbortSignal) {
    try {
      const url = await requestPreview(source, signal);
      if (signal.aborted || !target.isConnected || !url.startsWith('data:image/png;base64,'))
        return;
      const image = target.ownerDocument.createElement('img');
      image.className = 'typeset-equation';
      image.alt = source;
      image.src = url;
      await image.decode();
      if (signal.aborted || !target.isConnected) return;
      // The bridge requests a PNG at scale 2.
      image.width = Math.ceil(image.naturalWidth / 2);
      image.height = Math.ceil(image.naturalHeight / 2);
      target.replaceChildren(image);
      target.style.removeProperty('height');
      target.dataset.presentation = 'math';
    } catch {
      // A partial expression is normal while editing. Keep showing the source.
      if (!signal.aborted) dispose();
    }
  }
  const observer = new IntersectionObserver(
    (entries) => {
      if (disposed) return;
      cancel();
      if (!entries.at(-1)?.isIntersecting) {
        if (target.dataset.presentation === 'math') {
          // Drop offscreen PNGs without moving the scroll position. The worker's
          // bounded cache can supply them again when the user scrolls back.
          target.style.height = target.offsetHeight + 'px';
          target.textContent = fallback;
          target.dataset.presentation = 'source';
        }
        return;
      }
      if (target.dataset.presentation === 'math') return;
      timer = setTimeout(() => {
        if (!target.isConnected) return;
        pending = new AbortController();
        void display(pending.signal);
      }, 140);
    },
    { rootMargin: '240px 0px' }
  );
  observer.observe(target);
  return dispose;
}
