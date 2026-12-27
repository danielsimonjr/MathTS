import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { leanCertificate, readLean } from '../src/api.js';
import { checkLean, extractLean, extractLeanProofs } from '../src/node.js';

it('keeps generation separate from verification', async () => {
  const cert = leanCertificate('factor', 'x^4-1');
  expect(cert.source).toContain('theorem cert0');
  expect(leanCertificate('expand', '(x+1)^2').source).toContain('Rat');
  expect(() => leanCertificate('expand', 'x=5')).toThrow();
  await expect(checkLean({ ...cert, source: 'fake' })).rejects.toThrow(/reconstructed/);
  await expect(extractLean(JSON.parse('{}'))).rejects.toThrow(/consent/);
});
it('renders individual declarations and preserves translation attribution', () => {
  const json = readFileSync(new URL('./fixtures/lean-translation.json', import.meta.url), 'utf8');
  const name = 'LeanTranslation.natSub';
  expect(readLean(json).toText(name).length).toBeGreaterThan(0);
  expect(() => readLean(json).toText('absent')).toThrow();
  expect(() => readLean(json).toTypeScript(name)).toThrow();
  expect(
    readLean(json, { repository: 'MathTS', commit: 'working tree', license: 'MIT' }).toTypeScript(
      name
    )
  ).toContain('function translated0');
});

it('rejects unsafe proof requests before re-elaborating any source', async () => {
  const options = { module: 'Fixture', source: '.', decl: 'OutlineFixture.byCases' };
  await expect(Reflect.apply(extractLeanProofs, undefined, [options])).rejects.toThrow(/consent/);
  const inherited = Object.assign(Object.create({ allowExternalCode: true }), options);
  await expect(extractLeanProofs(inherited)).rejects.toThrow(/consent/);
  const request = { ...options, allowExternalCode: true } as const;
  await expect(extractLeanProofs({ ...request, source: '' })).rejects.toThrow(/source directory/);
  await expect(extractLeanProofs({ ...request, module: '../Fixture' })).rejects.toThrow(/Expected/);
  await expect(extractLeanProofs({ ...request, decl: 'A,B.C,../D' })).rejects.toThrow(/Expected/);
  await expect(extractLeanProofs({ ...request, decl: 'A,A' })).rejects.toThrow(/Duplicate/);
  await expect(extractLeanProofs({ ...request, decl: 'A,B,C,D,E,F,G,H,I' })).rejects.toThrow(
    /eight/
  );
});

it('refuses empty requests and never invokes Lake through PATH when no toolchain is installed', async () => {
  const { checkLeanIdentities } = await import('../src/node.js');
  await expect(checkLeanIdentities([])).rejects.toThrow(/1 to 64/);
  const root = process.env.LEAN_SYSROOT;
  try {
    delete process.env.LEAN_SYSROOT;
    await expect(checkLean(leanCertificate('expand', '(x+1)^2'))).rejects.toThrow(
      /Install leanprover/
    );
  } finally {
    if (root !== undefined) process.env.LEAN_SYSROOT = root;
  }
});
