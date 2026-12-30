import type { BackendDiagnostics, WorkbookBackendPreference } from '@danielsimonjr/mathts-workbook';
import type { GraphRenderReply, Workbench } from '../contract.mjs';
import type { EngineRequest, EngineResult } from './engine.mjs';
import { WorkerChannel } from './worker-channel.mjs';

type Engine = WorkerChannel<EngineRequest, EngineResult>;
type Runtime = Pick<
  Workbench,
  | 'run'
  | 'cancel'
  | 'convert'
  | 'configureBackend'
  | 'backendDiagnostics'
  | 'preview'
  | 'renderGraph'
> & {
  releaseSession(token: string): void;
  dispose(): void;
};

// Keep the PNG contract and 2x display scale of the desktop bridge. The SVG
// comes from the math worker and is used only as an image, never as page markup.
async function pngPreview(svg: string): Promise<string> {
  const image = new Image();
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await image.decode();
  const width = image.naturalWidth * 2;
  const height = image.naturalHeight * 2;
  if (!width || !height || width * height > 4_000_000) {
    throw new Error('Equation preview is too large. Try a shorter expression.');
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available for equation previews.');
  context.drawImage(image, 0, 0, width, height);
  const result = canvas.toDataURL('image/png');
  if (
    !result.startsWith('data:image/png;base64,') ||
    result.length > 4 * Math.ceil((1024 * 1024) / 3) + 22
  ) {
    throw new Error('Equation preview is too large. Try a shorter expression.');
  }
  return result;
}

/** Browser host adapter. Each active run owns its worker so cancellation cannot stop another tab. */
export function createBrowserRuntime(): Runtime {
  const base = document.baseURI;
  const engines = Array.from(
    { length: 2 },
    () => new WorkerChannel<EngineRequest, EngineResult>(new URL('./engine.js', base))
  );
  const math = new WorkerChannel<string, string>(new URL('./math.js', base));
  const graph = new WorkerChannel<Parameters<Workbench['renderGraph']>, GraphRenderReply>(
    new URL('./graph.js', base)
  );
  const converter = new WorkerChannel<Parameters<Workbench['convert']>, number>(
    new URL('./converter.js', base)
  );
  const running = new Map<string, Engine>();
  const previews = new Map<string, string>();
  let preferred: WorkbookBackendPreference | undefined;
  let diagnostics: BackendDiagnostics = {
    requested: 'js',
    active: 'js',
    precision: 'f64',
    wasmAvailable: false,
    webgpuAvailable: false,
  };

  function acquire() {
    const slot = engines.find((engine) => !engine.busy);
    if (!slot) throw new Error('Wait for a running calculation to finish.');
    return slot;
  }

  return {
    async run(request) {
      const { id, token, backend, sessionKey } = request;
      if (typeof id !== 'string' || !id || id.length > 128 || running.has(id))
        throw new Error('Invalid or duplicate run ID.');
      const engine = acquire();
      running.set(id, engine);
      try {
        const answer = await engine.request({
          kind: 'run',
          request: {
            ...request,
            backend: backend ?? preferred,
            sessionKey: token ? 'file:' + token : sessionKey && 'draft:' + sessionKey,
          },
        });
        if (!answer || !('cells' in answer)) throw new Error('Invalid calculation reply.');
        if (answer.backend) diagnostics = answer.backend;
        return answer;
      } finally {
        running.delete(id);
      }
    },
    async cancel(id) {
      running.get(id)?.stop('Run cancelled.');
    },
    async configureBackend(backend) {
      const result = await acquire().request({ kind: 'configure', backend });
      if (!result || !('active' in result)) throw new Error('Invalid backend reply.');
      preferred = backend;
      diagnostics = result;
      return result;
    },
    async backendDiagnostics() {
      return { ...diagnostics };
    },
    convert: (...args) => converter.request(args),
    async renderGraph(cells, statuses, format = 'svg') {
      if (format !== 'svg') throw new Error('Browser dependency graphs use SVG.');
      // Avoid cloning source and potentially large output arrays just to draw edges.
      const nodes = cells.map(({ id, type, dependsOn }) => ({ id, type, dependsOn, content: '' }));
      return graph.request([nodes, statuses, format]);
    },
    async preview(source) {
      const previous = previews.get(source);
      if (previous) return previous;
      const result = await pngPreview(await math.request(source));
      if (previews.size >= 32) previews.delete(previews.keys().next().value!);
      previews.set(source, result);
      return result;
    },
    releaseSession(token) {
      for (const engine of engines) {
        if (engine.started) {
          void engine.request({ kind: 'release', key: 'file:' + token }).catch(() => {});
        }
      }
    },
    dispose() {
      for (const worker of [...engines, math, converter, graph]) worker.stop('Workbench closed.');
      previews.clear();
    },
  };
}
