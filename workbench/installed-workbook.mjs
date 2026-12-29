/** Run in a fresh directory containing the packed workbook and its installed dependencies. */
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { capabilitiesInfo, readDocument, Session } from '@danielsimonjr/mathts-workbook';

const dir = mkdtempSync(join(tmpdir(), 'MathTS workbooks '));
const name = 'sample.mdz';
const file = join(dir, name);
const cli = fileURLToPath(
  new URL('./dist/cli.js', import.meta.resolve('@danielsimonjr/mathts-workbook/package.json'))
);
const mtsw = (...args) =>
  execFileSync(process.execPath, [cli, ...args], { cwd: dir, encoding: 'utf8', timeout: 60_000 });
try {
  assert.equal(capabilitiesInfo().formats.default, 'mdz');
  assert.equal(JSON.parse(mtsw('capabilities', '--json')).data.formats.default, 'mdz');
  mtsw('new', 'legacy.mtsw');
  assert.equal(readDocument(join(dir, 'legacy.mtsw')).format, 'mtsw');
  execFileSync(process.execPath, [cli, 'new', 'rollback'], {
    cwd: dir,
    env: { ...process.env, MATHTS_WORKBOOK_DEFAULT_FORMAT: 'mtsw' },
    timeout: 60_000,
  });
  assert.equal(readDocument(join(dir, 'rollback.mtsw')).format, 'mtsw');
  mtsw('new', 'sample');
  const first = readDocument(file);
  assert.equal(first.format, 'mdz');
  assert.equal(JSON.parse(mtsw('describe', name, '--json')).data.sha256, first.sha256);
  assert.match(mtsw('describe', name, '--preview'), /1 \+ 1/);
  const session = new Session();
  session.open(file);
  await assert.rejects(async () => session.run(), /trust/i);
  session.save();
  assert.deepEqual(readFileSync(file), first.bytes);
  mtsw('meta', 'set', name, '--title', 'Δ • Workbook');
  const changed = readDocument(file);
  assert.equal(changed.documentId, first.documentId);
  assert.match(changed.content, /Δ • Workbook/);
  assert.throws(() => session.save(), /changed on disk/i);
  mtsw('run', name, '--trust', '--timeout', '30000', '--write');
  const updated = readDocument(file);
  assert.match(updated.content, /output: 2/);
  mtsw('extract', name, '-o', 'recovered.mtsw');
  assert.deepEqual(readFileSync(join(dir, 'recovered.mtsw')), updated.source);
  console.log('Installed workbook OK', process.platform, process.version);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
