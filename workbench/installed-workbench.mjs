/** Exercise the shipped document worker from the public Node API without Electron. */
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DesktopHost, starter } from '@danielsimonjr/mathts-workbench';
import { readDocument } from '@danielsimonjr/mathts-workbook';

const dir = mkdtempSync(join(tmpdir(), 'MathTS Workbench '));
const path = join(dir, 'Sample.mdz');
const host = new DesktopHost({
  open: async () => path,
  save: async (name, extension) => join(dir, name + '.' + extension),
});
const previous = process.env.MATHTS_WORKBOOK_DEFAULT_FORMAT;
try {
  delete process.env.MATHTS_WORKBOOK_DEFAULT_FORMAT;
  assert.ok(await host.save({ name: 'Sample', workbook: starter(), saveAs: false }));
  const first = readDocument(path);
  assert.equal(first.format, 'mdz');
  process.env.MATHTS_WORKBOOK_DEFAULT_FORMAT = 'mtsw';
  assert.ok(await host.save({ name: 'Fallback', workbook: starter(), saveAs: false }));
  assert.equal(readDocument(join(dir, 'Fallback.mtsw')).format, 'mtsw');
  const opened = await host.open();
  assert.ok(opened);
  opened.workbook.metadata.title = 'Updated by Workbench';
  assert.ok(await host.save({ ...opened, saveAs: false }));
  assert.equal((await host.open())?.workbook.metadata.title, 'Updated by Workbench');
  assert.equal(readDocument(path).documentId, first.documentId);
  console.log('Installed Workbench document worker OK', process.platform, process.version);
} finally {
  if (previous === undefined) delete process.env.MATHTS_WORKBOOK_DEFAULT_FORMAT;
  else process.env.MATHTS_WORKBOOK_DEFAULT_FORMAT = previous;
  host.dispose();
  rmSync(dir, { recursive: true, force: true });
}
