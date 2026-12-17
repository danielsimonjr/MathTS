import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const ROOT = dirname(dirname(dirname(fileURLToPath(import.meta.url))));

function readDependencies(raw: unknown): Record<string, unknown> | undefined {
  if (typeof raw !== 'object' || raw === null || !('dependencies' in raw)) return undefined;
  const deps = raw.dependencies;
  if (typeof deps !== 'object' || deps === null) return undefined;
  return Object.fromEntries(Object.entries(deps));
}

describe('WP4 slice 6: @danielsimonjr/mathts-functions public types have no decimal.js dependency', () => {
  it('functions/types/index.d.ts does not import decimal.js after dropping it from package.json', () => {
    const pkg: unknown = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
    const deps = readDependencies(pkg);
    expect(deps?.['decimal.js']).toBeUndefined();

    const dts = readFileSync(join(ROOT, 'types', 'index.d.ts'), 'utf8');
    expect(dts).not.toMatch(/from\s+['"]decimal\.js['"]/);
  });
});
