import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  discoverMdConsumers,
  manifestVitestFiles,
  uncoveredMdConsumers,
} from '../ci/discover-md-consumers.mjs';
import { repoRoot } from './workspaces.mjs';

test('every test file that consumes Markdown at runtime is in docs-only-manifest.json', () => {
  const uncovered = uncoveredMdConsumers();
  if (uncovered.length) {
    const detail = discoverMdConsumers()
      .filter((c) => uncovered.includes(c.file))
      .map((c) => `  - ${c.file} (${c.reasons.join(', ')})`)
      .join('\n');
    assert.fail(
      `Add each file to tools/ci/docs-only-manifest.json (vitest list) or extend discovery exclusions with justification:\n${detail}`
    );
  }
  assert.ok(manifestVitestFiles().size >= 8);
});

test('docs-only manifest entries exist on disk', () => {
  const manifest = JSON.parse(
    readFileSync(join(repoRoot, 'tools/ci/docs-only-manifest.json'), 'utf8')
  );
  for (const file of manifestNodeTestFilesSafe(manifest)) {
    assert.ok(file.endsWith('.test.mjs'), file);
    assert.ok(existsSync(join(repoRoot, file)), `missing manifest nodeTest file: ${file}`);
  }
  for (const file of manifestVitestFiles()) {
    assert.ok(file.endsWith('.test.ts'), file);
    assert.ok(existsSync(join(repoRoot, file)), `missing manifest file: ${file}`);
  }
});

/** Manifest `nodeTest` paths run via `node --test` on docs-only pull requests. */
function manifestNodeTestFilesSafe(manifest) {
  return manifest.nodeTest ?? [];
}
