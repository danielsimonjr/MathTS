import type { Workbench } from '../contract.mjs';
import {
  exportSceneGltf,
  exportSceneGlb,
  exportSceneSvg,
  exportSceneUsda,
} from '../scene-export.mjs';
import { createBrowserRuntime } from './runtime.mjs';
import { createBrowserDocuments, download } from './documents.mjs';
import { installBrowserTools } from './install.mjs';

const runtime = createBrowserRuntime();
const files = createBrowserDocuments();
const warnBeforeLeaving = (event: BeforeUnloadEvent) => {
  event.preventDefault();
  event.returnValue = true;
};

function filename(title = 'Workbook') {
  return (
    title
      .replace(/[^\p{Letter}\p{Number} ._-]/gu, '_')
      .trim()
      .slice(0, 96) || 'Workbook'
  );
}

// Print only the same static, escaped document as HTML export. No scripts, navigation or forms.
async function printReport(html: string) {
  document.querySelector('iframe.print-report')?.remove();
  const frame = document.createElement('iframe');
  frame.title = 'Workbook print preview';
  frame.className = 'print-report';
  frame.setAttribute('sandbox', 'allow-same-origin allow-modals');
  frame.srcdoc = html;
  await new Promise<void>((resolve, reject) => {
    frame.onload = () => resolve();
    frame.onerror = () => reject(new Error('Unable to prepare print preview.'));
    document.body.append(frame);
  });
  const preview = frame.contentWindow;
  if (!preview) throw new Error('Print preview unavailable.');
  preview.addEventListener('afterprint', () => frame.remove(), { once: true });
  preview.print();
  return true;
}

const bridge: Workbench = {
  browser: true,
  ...runtime,
  open: files.open,
  save: files.save,
  importStructured: files.importStructured,
  exportHtml: files.exportHtml,
  async exportFormat(workbook, format, token, statuses) {
    if (format === 'pdf') return printReport(await files.report(workbook, 'html', token));
    if (format !== 'graph-svg') return files.exportFormat(workbook, format, token, statuses);
    const graph = await runtime.renderGraph(workbook.cells, statuses, 'svg');
    download(
      filename(workbook.metadata.title ?? 'Workbook') + '-graph.svg',
      new Blob([graph.data], { type: graph.mime })
    );
    return true;
  },
  async exportScene(spec, format, title) {
    const output =
      format === 'glb'
        ? new Blob([Uint8Array.from(exportSceneGlb(spec))], { type: 'model/gltf-binary' })
        : format === 'gltf'
          ? new Blob([exportSceneGltf(spec)], { type: 'model/gltf+json' })
          : format === 'usda'
            ? new Blob([exportSceneUsda(spec)], { type: 'text/plain' })
            : new Blob([exportSceneSvg(spec)], { type: 'image/svg+xml' });
    download(filename(title) + '.' + format, output);
    return true;
  },
  async renderDiagram() {
    throw new Error('Use the desktop app to render standalone scientific diagrams.');
  },
  async run(request) {
    if (
      files.isArchive(request.token) &&
      !window.confirm('Run this MDZ workbook once? Only run workbooks from sources you trust.')
    )
      throw new Error('Run cancelled.');
    return runtime.run(request);
  },
  async release(token) {
    runtime.releaseSession(token);
    await files.release(token);
  },
  dirty(count) {
    if (count) window.addEventListener('beforeunload', warnBeforeLeaving);
    else window.removeEventListener('beforeunload', warnBeforeLeaving);
  },
};

// The desktop loads its preload bridge first. Browsers bind the same UI to local workers.
window.workbench = bridge;
await import('../renderer.mjs');
installBrowserTools();
window.addEventListener('pagehide', (event) => {
  if (!event.persisted) runtime.dispose();
});
