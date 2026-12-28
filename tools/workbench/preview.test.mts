import assert from 'node:assert/strict';
import test from 'node:test';
import { preview } from './preview.mjs';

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
