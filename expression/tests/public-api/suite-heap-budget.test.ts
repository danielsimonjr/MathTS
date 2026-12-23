/**
 * Regression guard for #878.
 *
 * CI run 43182254185 (Test 22.x) killed `@danielsimonjr/mathts-expression#test`
 * with exit 137. The bun crash record is a SIGSEGV in
 * `JSWebAssemblyInstance::finalizeCreation` (null module, address 0x8) while
 * the test runner loaded the next isolated file. The same record prints
 * `Peak: 0.37 GB` on a 16.76 GB machine, so this was not the OOM killer.
 *
 * Cause: `functions/src/factories/matrix-bridge.ts` used to call
 * `backendManager.initialize()` at import, which compiles and instantiates
 * `mathts-as.wasm` in every isolate that loads the factory graph. That
 * instantiate races Bun 1.4.2's test runner. The call is gone; multiply and
 * transpose stay on the JS backend until a caller initializes explicitly.
 *
 * Bootstrap also imports `expression-eval-barrel` rather than `typed/index`,
 * so `enableGpu` / `gpuMatmul` are not copied onto the math namespace.
 *
 * Measured on Node 22 / Bun 1.4.2 (this VM, after the side effect was removed
 * the heap test below re-checks the budget):
 * - importing `typed/index` vs the eval barrel differed by ~5 MiB RSS
 * - expression `bun test --isolate` peak RSS of the suite was ~362 MiB
 */
import { describe, it, expect } from 'vitest';
import { execFileSync } from 'node:child_process';

/**
 * Retained heap after bootstrap and 64 parses, read in a child process after a forced collection.
 * With 6,300 exports in the functions package, Node 22 retains 178 MiB and Bun retains 122 MiB.
 * A reading in the test process itself also counts the module copies of vitest (388 MiB for the
 * same graph) and the garbage of the loader.
 */
const BOOTSTRAP_HEAP_BUDGET_MIB = 256;

describe('expression suite heap budget (#878)', () => {
  it('bootstrap graph stays under the documented heap budget', () => {
    // Measure the evaluator users import. The source coverage bootstrap
    // also transforms the full TypeScript factory graph inside this test's
    // timeout, even though that compilation is absent from the shipped entry.
    const script = `
      const collect = () => (globalThis.Bun ? Bun.gc(true) : gc());
      collect();
      const before = process.memoryUsage().heapUsed;
      import('@danielsimonjr/mathts-functions/evaluate').then(({ parse, evaluate }) => {
        for (const name of ['enableGpu', 'gpuMatmul']) {
          let message = '';
          try { evaluate(name); } catch (error) { message = String(error); }
          if (!message.includes('Undefined symbol')) throw new Error(name + ' is in the scope');
        }
        for (let i = 0; i < 64; i++) {
          evaluate(i + ' + ' + (i + 1));
          parse('sin(' + i + ')');
        }
        collect();
        console.log((process.memoryUsage().heapUsed - before) / 2 ** 20);
      });
    `;
    const flags = 'Bun' in globalThis ? [] : ['--expose-gc'];
    const mebibytes = Number(
      execFileSync(process.execPath, [...flags, '-e', script], {
        cwd: import.meta.dirname,
        encoding: 'utf8',
      })
    );
    expect(mebibytes).toBeGreaterThan(20);
    expect(mebibytes).toBeLessThan(BOOTSTRAP_HEAP_BUDGET_MIB);
  });

  it('importing the functions bundle does not instantiate WASM', () => {
    const entry = new URL('../../../functions/dist/index.js', import.meta.url);
    const script = `
      let hits = 0;
      const compile = WebAssembly.compile.bind(WebAssembly);
      const instantiate = WebAssembly.instantiate.bind(WebAssembly);
      WebAssembly.compile = async (...args) => { hits++; return compile(...args); };
      WebAssembly.instantiate = async (...args) => { hits++; return instantiate(...args); };
      await import(${JSON.stringify(entry.href)});
      await new Promise((resolve) => setTimeout(resolve, 300));
      if (hits !== 0) {
        console.error('wasm instantiations: ' + hits);
        process.exit(1);
      }
    `;
    execFileSync(process.execPath, ['-e', script], { encoding: 'utf8' });
  });
});
