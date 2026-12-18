/** Verify the SHA-384 check before compilation on both WASMBackend load paths. */
import { WASMBackend } from '../../src/backends/wasm/WASMBackend.js';
import { stubGlobal, unstubAllGlobals } from '../helpers/stub-global.js';
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import {
  copyFileSync,
  existsSync,
  readFileSync,
  mkdtempSync,
  writeFileSync,
  rmSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { sha384OfBuffer } from '../../src/backends/wasm/integrity.js';

const EMPTY_MODULE = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00]);
// The same module plus a custom section (id 0, size 1, empty name): valid, different bytes.
const TAMPERED_MODULE = new Uint8Array([...EMPTY_MODULE, 0x00, 0x01, 0x00]);

type Counts = {
  compile: number;
  instantiate: number;
  compileStreaming: number;
  instantiateStreaming: number;
};

/** Counts calls on the four WebAssembly entry points and restores them. */
function watchWebAssembly() {
  const wa = WebAssembly as unknown as Record<string, unknown>;
  const names = ['compile', 'instantiate', 'compileStreaming', 'instantiateStreaming'] as const;
  const originals = Object.fromEntries(names.map((n) => [n, wa[n]])) as Record<
    (typeof names)[number],
    (...a: unknown[]) => Promise<unknown>
  >;
  const counts: Counts = {
    compile: 0,
    instantiate: 0,
    compileStreaming: 0,
    instantiateStreaming: 0,
  };
  for (const name of names) {
    wa[name] = async (...args: unknown[]) => {
      counts[name]++;
      if (name === 'compileStreaming') return originals.compile(EMPTY_MODULE);
      if (name === 'instantiateStreaming') {
        const module = (await originals.compile(EMPTY_MODULE)) as WebAssembly.Module;
        const instance = await originals.instantiate(module, args[1]);
        return { module, instance };
      }
      return originals[name](...args);
    };
  }
  return {
    counts,
    restore() {
      for (const name of names) wa[name] = originals[name];
    },
  };
}

interface Fixture {
  dir: string;
  wasm: string;
}

/** Writes `fake.wasm` plus, optionally, a manifest holding the digest of the genuine bytes. */
async function makeFixture(opts: { manifest: boolean; tampered: boolean }): Promise<Fixture> {
  const dir = mkdtempSync(join(tmpdir(), 'mathts-mx-loader-paths-'));
  const wasm = join(dir, 'fake.wasm');
  if (opts.manifest) {
    const expected = await sha384OfBuffer(EMPTY_MODULE);
    writeFileSync(join(dir, 'wasm-manifest.json'), JSON.stringify({ 'fake.wasm': expected }));
  }
  writeFileSync(wasm, opts.tampered ? TAMPERED_MODULE : EMPTY_MODULE);
  return { dir, wasm };
}

// Exercise the load path directly. initialize() catches errors for JS fallback.
function backendLoad() {
  const backend = new WASMBackend() as unknown as { loadAsModule(path: string): Promise<unknown> };
  return backend.loadAsModule.bind(backend);
}

/**
 * Node 22's bundled undici compiles and, a few turns later, instantiates its llhttp
 * WebAssembly module the first time a `Response` is used. The browser cases build
 * `Response` objects in the stubbed `fetch`, so that one-time lazy init would be
 * counted as a loader compile or instantiate. Trigger it once before any counting
 * starts, and wait until its instantiate has run. Node 24+ and Bun do not do this,
 * so nothing is counted there and the wait is skipped.
 */
async function warmUpFetchRuntime(): Promise<void> {
  let compiled = false;
  let instantiated = false;
  const originalCompile = WebAssembly.compile;
  const originalInstantiate = WebAssembly.instantiate;
  WebAssembly.compile = (...args: Parameters<typeof WebAssembly.compile>) => {
    compiled = true;
    return originalCompile(...args);
  };
  WebAssembly.instantiate = (async (...args: Parameters<typeof WebAssembly.instantiate>) => {
    instantiated = true;
    return originalInstantiate(...(args as Parameters<typeof originalInstantiate>));
  }) as typeof WebAssembly.instantiate;
  try {
    await new Response('').arrayBuffer();
    const deadline = Date.now() + 5000;
    while (compiled && !instantiated && Date.now() < deadline) {
      await new Promise((resolve) => setImmediate(resolve));
    }
  } finally {
    WebAssembly.compile = originalCompile;
    WebAssembly.instantiate = originalInstantiate;
  }
}

describe('WasmModuleLoader load paths keep the integrity check first (P6-10)', () => {
  beforeAll(warmUpFetchRuntime);

  const realFetch = globalThis.fetch;
  let watch: ReturnType<typeof watchWebAssembly>;
  let fetched: string[];
  let fixture: Fixture | null;

  beforeEach(() => {
    watch = watchWebAssembly();
    fetched = [];
    fixture = null;
  });

  afterEach(() => {
    watch.restore();
    globalThis.fetch = realFetch;
    unstubAllGlobals();
    vi.restoreAllMocks();
    if (fixture) rmSync(fixture.dir, { recursive: true, force: true });
  });

  function stubFetch(bytes: Uint8Array): void {
    stubGlobal('process', { ...process, versions: { ...process.versions, node: undefined } });
    globalThis.fetch = (async (input: unknown) => {
      if (String(input).endsWith('wasm-manifest.json')) {
        const manifest = join(fixture!.dir, 'wasm-manifest.json');
        return existsSync(manifest)
          ? new Response(readFileSync(manifest))
          : new Response(null, { status: 404 });
      }
      fetched.push(String(input));
      return new Response(new Uint8Array(bytes));
    }) as typeof fetch;
  }

  const asWasmPath = fileURLToPath(new URL('../../../assembly/build/mathts.wasm', import.meta.url));
  const asAvailable = existsSync(asWasmPath);

  it('load() rejects a tampered buffer when a manifest is present', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'mathts-mx-loader-tamper-'));
    try {
      const wasm = join(dir, 'fake.wasm');
      const bytes = new Uint8Array([0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00]);
      writeFileSync(wasm, bytes);
      const expected = await sha384OfBuffer(bytes);
      writeFileSync(join(dir, 'wasm-manifest.json'), JSON.stringify({ 'fake.wasm': expected }));
      const tampered = new Uint8Array(bytes);
      tampered[3] ^= 0xff;
      writeFileSync(wasm, tampered);
      expect(await sha384OfBuffer(tampered)).not.toBe(expected);
      const load = backendLoad();
      await expect(load(wasm)).rejects.toThrow(/WASM integrity check failed/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it.skipIf(!asAvailable)('load() soft-warns when no manifest is beside the wasm', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'mathts-mx-loader-noman-'));
    try {
      const wasm = join(dir, 'mathts.wasm');
      copyFileSync(asWasmPath, wasm);
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const load = backendLoad();
      await expect(load(wasm)).resolves.toBeDefined();
      expect(warn.mock.calls.some((c) => String(c[0]).includes('[wasm-integrity]'))).toBe(true);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  describe('Node load()', () => {
    it('rejects a tampered but well-formed binary before compiling or instantiating it', async () => {
      fixture = await makeFixture({ manifest: true, tampered: true });
      const load = backendLoad();
      await expect(load(fixture.wasm)).rejects.toThrow(/WASM integrity check failed/);
      expect(watch.counts).toEqual({
        compile: 0,
        instantiate: 0,
        compileStreaming: 0,
        instantiateStreaming: 0,
      });
    });

    it('compiles and instantiates the genuine binary once each', async () => {
      fixture = await makeFixture({ manifest: true, tampered: false });
      const load = backendLoad();
      await expect(load(fixture.wasm)).resolves.toBeDefined();
      expect(watch.counts).toEqual({
        compile: 1,
        instantiate: 1,
        compileStreaming: 0,
        instantiateStreaming: 0,
      });
    });
  });

  describe('browser load()', () => {
    it('rejects a tampered binary before compile or instantiate, and never streams', async () => {
      fixture = await makeFixture({ manifest: true, tampered: true });
      stubFetch(TAMPERED_MODULE);
      const load = backendLoad();
      await expect(load(fixture.wasm)).rejects.toThrow(/WASM integrity check failed/);
      expect(watch.counts).toEqual({
        compile: 0,
        instantiate: 0,
        compileStreaming: 0,
        instantiateStreaming: 0,
      });
      expect(fetched).toEqual([fixture.wasm]);
    });

    it('with a manifest and the genuine binary: fetch, verify, compile, instantiate, no streaming', async () => {
      fixture = await makeFixture({ manifest: true, tampered: false });
      stubFetch(EMPTY_MODULE);
      const load = backendLoad();
      await expect(load(fixture.wasm)).resolves.toBeDefined();
      expect(watch.counts).toEqual({
        compile: 1,
        instantiate: 1,
        compileStreaming: 0,
        instantiateStreaming: 0,
      });
      expect(fetched).toEqual([fixture.wasm]);
    });

    it('streams (instantiateStreaming) only when there is no manifest', async () => {
      fixture = await makeFixture({ manifest: false, tampered: false });
      stubFetch(EMPTY_MODULE);
      const load = backendLoad();
      await expect(load(fixture.wasm)).resolves.toBeDefined();
      expect(watch.counts).toEqual({
        compile: 0,
        instantiate: 0,
        compileStreaming: 0,
        instantiateStreaming: 1,
      });
      expect(fetched).toEqual([fixture.wasm]);
    });

    it('a rejected tamper does not poison the next load of a genuine binary', async () => {
      fixture = await makeFixture({ manifest: true, tampered: true });
      stubFetch(TAMPERED_MODULE);
      const load = backendLoad();
      await expect(load(fixture.wasm)).rejects.toThrow(/WASM integrity check failed/);
      writeFileSync(fixture.wasm, EMPTY_MODULE);
      stubFetch(EMPTY_MODULE);
      await expect(load(fixture.wasm)).resolves.toBeDefined();
    });
  });
});
