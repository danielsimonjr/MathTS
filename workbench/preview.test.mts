import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { preview } from './preview.mjs';

test('built bundles keep local MathTS workspace builds external on every platform', () => {
  const main = readFileSync(new URL('./main.mjs', import.meta.url), 'utf8');
  const computeWorker = readFileSync(new URL('./worker.mjs', import.meta.url), 'utf8');
  const worker = readFileSync(new URL('./preview-worker.mjs', import.meta.url), 'utf8');
  assert.match(main, /["']@danielsimonjr\/mathts-core["']/);
  assert.match(main, /["']@danielsimonjr\/mathts-expression["']/);
  assert.match(main, /["']@danielsimonjr\/mathts-workbook["']/);
  assert.doesNotMatch(main, /["']@danielsimonjr\/mathts-functions["']/);
  assert.match(computeWorker, /["']@danielsimonjr\/mathts-workbook["']/);
  assert.match(worker, /["']@danielsimonjr\/mathts-expression["']/);
  assert.doesNotMatch(worker, /["']@danielsimonjr\/mathts-functions["']/);
  assert.ok(worker.length < 20_000, `preview-worker.mjs unexpectedly bundled (${worker.length} B)`);

  for (const pkg of [
    '@danielsimonjr/mathts-core',
    '@danielsimonjr/mathts-expression',
    '@danielsimonjr/mathts-functions',
    '@danielsimonjr/mathts-workbook',
  ]) {
    const resolved = fileURLToPath(import.meta.resolve(pkg)).replaceAll('\\', '/');
    assert.ok(
      !resolved.includes('/node_modules/@danielsimonjr/physjs/'),
      `${pkg} unexpectedly resolved to nested physjs copy: ${resolved}`
    );
  }
});

test('preview rejects empty and oversized inputs before creating a worker', async () => {
  await assert.rejects(preview('  '), /expression/);
  await assert.rejects(preview('x'.repeat(2049)), /2,048/);
});

test('preview accepts only MathTS syntax, releases failed jobs, and renders without evaluation', async () => {
  await assert.rejects(preview('<svg onload="alert(1)" />'), /expected/i);
  // Neither the function nor the variable is defined. Only the parsed tree is needed.
  const pending = preview('unknownFunction(n) / sqrt(n + 1)');
  await assert.rejects(preview('1+2'), /Wait/);
  const image = await pending;
  assert.match(image, /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/);
  const bytes = Buffer.from(image.split(',')[1], 'base64');
  assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.ok(bytes.length <= 1024 * 1024);
  assert.ok(bytes.readUInt32BE(16) > 0 && bytes.readUInt32BE(20) > 0);
});

test('preview renders equation assignments and honors AbortSignal without leaving busy stuck', async () => {
  const aborted = new AbortController();
  aborted.abort();
  await assert.rejects(preview('1 + 2', aborted.signal), /cancelled/i);

  const controller = new AbortController();
  const inFlight = preview('c = 1 / sqrt(epsilon_0 * mu_0)', controller.signal);
  controller.abort();
  await assert.rejects(inFlight, /cancelled/i);

  // Subsequent preview succeeds cleanly once cancellation releases the slot.
  const image = await preview('c = 1 / sqrt(epsilon_0 * mu_0)');
  assert.match(image, /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/);
});
