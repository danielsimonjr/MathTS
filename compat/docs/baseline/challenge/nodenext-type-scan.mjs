#!/usr/bin/env node
/**
 * Import-type scan of capitalized mathjs 15.3.0 type names against local
 * compat/dist (strict NodeNext, skipLibCheck false).
 */
import { mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const here = dirname(fileURLToPath(import.meta.url));
const repo = join(here, '../../../..');
const mathjsTypes = join(repo, 'node_modules/mathjs/types/index.d.ts');
const src = readFileSync(mathjsTypes, 'utf8');
const names = [
  ...new Set(
    [...src.matchAll(/^export (?:declare )?(?:type|interface|class|enum|namespace) (\w+)/gm)].map(
      (m) => m[1]
    )
  ),
].sort();

const dir = mkdtempSync(join(tmpdir(), 'compat-nodenext-scan-'));
writeFileSync(join(dir, 'package.json'), JSON.stringify({ type: 'module' }));
writeFileSync(
  join(dir, 'tsconfig.json'),
  JSON.stringify(
    {
      compilerOptions: {
        strict: true,
        skipLibCheck: false,
        module: 'NodeNext',
        moduleResolution: 'NodeNext',
        noEmit: true,
        types: [],
        paths: {
          '@danielsimonjr/mathts-compat': [join(repo, 'compat/dist/index.d.ts')],
        },
      },
      files: ['probe.ts'],
    },
    null,
    2
  )
);
writeFileSync(
  join(dir, 'probe.ts'),
  `import type {\n${names.map((n) => `  ${n},`).join('\n')}\n} from '@danielsimonjr/mathts-compat';\n`
);
mkdirSync(join(dir, 'node_modules/@danielsimonjr'), { recursive: true });
symlinkSync(join(repo, 'compat'), join(dir, 'node_modules/@danielsimonjr/mathts-compat'));
for (const pkg of ['core', 'functions', 'matrix', 'expression', 'parallel', 'gpu']) {
  try {
    symlinkSync(join(repo, pkg), join(dir, `node_modules/@danielsimonjr/mathts-${pkg}`));
  } catch {
    /* optional */
  }
}

const tsc = spawnSync(
  join(repo, 'node_modules/typescript/bin/tsc'),
  ['-p', join(dir, 'tsconfig.json'), '--pretty', 'false'],
  { encoding: 'utf8' }
);
const log = `${tsc.stdout ?? ''}\n${tsc.stderr ?? ''}`;
const errors = log.split('\n').filter((line) => /error TS/.test(line));
const codes = {};
for (const line of errors) {
  const code = line.match(/error (TS\d+)/)?.[1] ?? 'other';
  codes[code] = (codes[code] ?? 0) + 1;
}
const missing = [
  ...new Set(
    errors.map((line) => line.match(/has no exported member ['"](\w+)['"]/)?.[1]).filter(Boolean)
  ),
].sort();
const valueNotType = [
  ...new Set(
    errors
      .map((line) => {
        const m = line.match(/'(\w+)' (?:refers to a value|cannot be used as a type)/);
        return m?.[1];
      })
      .filter(Boolean)
  ),
].sort();

const out = {
  capitalizedTypeNames: names.length,
  tscStatus: tsc.status,
  errorLines: errors.length,
  codes,
  missingMemberCount: missing.length,
  missing,
  valueNotType,
  sampleErrors: errors.slice(0, 8),
};
console.log(JSON.stringify(out, null, 2));
rmSync(dir, { recursive: true, force: true });
