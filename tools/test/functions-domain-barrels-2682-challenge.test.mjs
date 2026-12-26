// Challenge pin for #2682 slice 14 and #2757. Check the actual domain barrels
// independently of the dependency graph. A re-export outside the domain could
// bypass the factory import restriction in rule 5 of functions/ARCHITECTURE.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const factoriesDir = resolve(root, 'functions/src/factories');
const domains = [
  'control',
  'finance',
  'geometry',
  'graph',
  'image',
  'ml',
  'numbertheory',
  'numeric',
  'scalar',
  'signal',
  'special',
  'statistics',
];

// A public domain can also forward names from its owning workspace.
const workspaceOwners = {
  geometry: ['@danielsimonjr/mathts-geometry'],
  scalar: ['@danielsimonjr/mathts-expression'],
  statistics: [
    '@danielsimonjr/mathts-statistics',
    '@danielsimonjr/mathts-statistics/internal/analysis',
  ],
};

function specifiers(file) {
  const src = readFileSync(file, 'utf8');
  const pattern = /^\s*(?:import|export)\s+(?:[^;]*?\bfrom\s*)?['"]([^'"]+)['"]/gm;
  return Array.from(src.matchAll(pattern), (match) => match[1]);
}

function toTs(from, spec) {
  return resolve(dirname(from), spec).replace(/\.js$/, '.ts');
}

const workspaceDomains = { image: 'image/src', signal: 'signal/src/signal' };
for (const domain of domains) {
  const dir = resolve(root, workspaceDomains[domain] ?? `functions/src/${domain}`);
  const barrel = resolve(dir, 'index.ts');

  test(`${domain}/index.ts re-exports only domain modules and their workspace owners`, () => {
    const outside = specifiers(barrel).filter((spec) =>
      spec.startsWith('.')
        ? !toTs(barrel, spec).startsWith(dir + sep)
        : !workspaceOwners[domain]?.includes(spec)
    );
    assert.deepEqual(outside, []);
  });

  test(`no module re-exported by ${domain}/index.ts imports functions/src/factories/ directly`, () => {
    const edges = [];
    const modules = specifiers(barrel)
      .filter((s) => s.startsWith('.'))
      .map((s) => toTs(barrel, s));
    for (const mod of new Set(modules)) {
      for (const s of specifiers(mod)) {
        if (!s.startsWith('.')) continue;
        const target = toTs(mod, s);
        if (target.startsWith(factoriesDir + sep)) {
          edges.push(`${relative(root, mod)} -> ${relative(root, target)}`);
        }
      }
    }
    assert.deepEqual([...new Set(edges)].sort(), []);
  });
}

test('the functions root takes image and signal directly from their owning workspaces', () => {
  const imports = specifiers(resolve(root, 'functions/src/index.ts'));
  assert.deepEqual(imports.filter((spec) => !spec.startsWith('.')).sort(), [
    '@danielsimonjr/mathts-image',
    '@danielsimonjr/mathts-signal/internal/domain',
  ]);
});
