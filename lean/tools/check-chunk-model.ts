/** Differential tests only. Run inside the same isolated toolchain as check-export.ts. */
import { strict as assert } from 'node:assert';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  chunkArray,
  chunkFloat64Array,
  type ChunkOptions,
} from '../../parallel/src/strategies/chunk.js';

const requests: string[] = [];
const results: string[] = [];

function compare(n: number, options: Required<ChunkOptions>) {
  const { minChunkSize, maxChunks, targetChunkSize, balanced } = options;
  // The proof is parametric in this request, including fractional options.
  const wanted = Math.min(
    n,
    targetChunkSize > 0 ? Math.ceil(n / targetChunkSize) : Math.floor(n / minChunkSize)
  );
  // Virtualize only materialization for lengths beyond the array allocation
  // limit. Both real public functions still call the private planChunks.
  const large = n > 300;
  const a = large
    ? new Proxy<number[]>([], {
        get: (_target, key) => (key === 'length' ? n : key === 'slice' ? () => [] : undefined),
      })
    : Array.from({ length: n }, (_, i) => i);
  const b = large
    ? new Proxy(new Float64Array(0), {
        get: (_target, key) =>
          key === 'length' ? n : key === 'subarray' ? () => new Float64Array(0) : undefined,
      })
    : new Float64Array(n);
  for (const [lower, result] of [
    [0, chunkArray(a, options)],
    [Math.ceil(minChunkSize), chunkFloat64Array(b, options)],
  ] as const) {
    requests.push([n, wanted, maxChunks, lower, Number(balanced)].join(' '));
    const edges = [0];
    for (const chunk of result.chunkInfo) {
      assert.equal(chunk.chunkIndex, edges.length - 1);
      assert.equal(chunk.startIndex, edges.at(-1));
      assert.equal(chunk.length, chunk.endIndex - chunk.startIndex);
      edges.push(chunk.endIndex);
    }
    assert.equal(result.numChunks, edges.length - 1);
    assert.equal(edges.at(-1), n);
    results.push(edges.join(' '));
  }
}

let seed = 3039;
function next() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed;
}
const sizes = [0.3, 0.5, 1, 1.5, 2.5, 7, 1000];
for (const n of [
  ...Array.from({ length: 301 }, (_, i) => i),
  ...Array.from({ length: 64 }, () => Number.MAX_SAFE_INTEGER - next()),
  2 ** 32 - 1,
  2 ** 32,
  2 ** 32 + 1,
  Number.MAX_SAFE_INTEGER,
]) {
  for (const balanced of [true, false]) {
    compare(n, {
      minChunkSize: sizes[next() % sizes.length],
      targetChunkSize: next() % 3 ? 0 : 0.5,
      maxChunks: 1 + (next() % 100),
      balanced,
    });
    compare(n, { minChunkSize: 2.5, targetChunkSize: 1, maxChunks: 10, balanced });
  }
}
compare(3, { targetChunkSize: 0.5, minChunkSize: 0.5, maxChunks: 8, balanced: true });

const temp = mkdtempSync(join(tmpdir(), 'chunk-model-'));
try {
  const dir = join(temp, 'MathTS', 'Struct');
  mkdirSync(dir, { recursive: true });
  execFileSync(
    'lean',
    ['-DwarningAsError=true', '-o', join(dir, 'Chunk.olean'), 'MathTS/Struct/Chunk.lean'],
    { cwd: 'lean/lake', timeout: 60000 }
  );
  const output = execFileSync('lean', ['--run', 'lean/tools/ChunkFixtures.lean'], {
    env: { ...process.env, LEAN_PATH: temp },
    input: requests.join('\n') + '\n',
    encoding: 'utf8',
    timeout: 60000,
    maxBuffer: 8 * 1024 * 1024,
  });
  const lines = output.trim().split('\n');
  assert.equal(lines.length, requests.length);
  lines.forEach((line, i) => assert.equal(line, results[i], requests[i]));
  console.log('Matched ' + lines.length + ' Lean and TypeScript chunk plans (seed 3039).');
} finally {
  rmSync(temp, { recursive: true, force: true });
}
