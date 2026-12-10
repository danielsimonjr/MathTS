#!/usr/bin/env node
/**
 * Reproducible declaration-surface audit for #2484 (Refs #2484, Refs #1855).
 *
 * Compares all 95 capitalized type/interface/re-export declarations in pinned
 * `node_modules/mathjs/types/index.d.ts` (94 `export interface`/`export type`
 * declarations plus `export { Fraction }`; excludes the 46 capitalized value-only
 * names in `export const { ... }` blocks) against `compat/dist/index.d.ts` under
 * TypeScript strict NodeNext (`skipLibCheck: false`).
 *
 * Usage (after `bun run build`):
 *   node compat/docs/baseline/audit-declarations-2484.mjs
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const repoRoot = resolve(import.meta.dirname, '../../..');
const mathjsDts = join(repoRoot, 'node_modules/mathjs/types/index.d.ts');
const compatDts = join(repoRoot, 'compat/dist/index.d.ts');

if (!existsSync(mathjsDts)) {
  console.error(`Missing ${mathjsDts}. Run "bun install" first.`);
  process.exit(1);
}
if (!existsSync(compatDts)) {
  console.error(`Missing ${compatDts}. Run "bun run build" first.`);
  process.exit(1);
}

const text = readFileSync(mathjsDts, 'utf8');
const nameSet = new Set();
for (const m of text.matchAll(
  /^export\s+(?:declare\s+)?(?:interface|type|class|const|let|var|function|namespace)\s+([A-Z][A-Za-z0-9_]*)\b/gm
)) {
  nameSet.add(m[1]);
}
for (const m of text.matchAll(/^export\s*\{([^}]+)\}/gm)) {
  for (const part of m[1].split(',')) {
    const n = part
      .trim()
      .split(/\s+as\s+/)
      .pop()
      .trim();
    if (/^[A-Z][A-Za-z0-9_]*$/.test(n)) nameSet.add(n);
  }
}
const names = [...nameSet].sort();

const workDir = join(tmpdir(), `mathts-audit-2484-${process.pid}`);
rmSync(workDir, { recursive: true, force: true });
mkdirSync(workDir, { recursive: true });
symlinkSync(join(repoRoot, 'node_modules'), join(workDir, 'node_modules'));

const NL = String.fromCharCode(10);

function runTsc(files) {
  for (const [k, v] of Object.entries(files)) writeFileSync(join(workDir, k), v);
  writeFileSync(
    join(workDir, 'tsconfig.json'),
    JSON.stringify(
      {
        compilerOptions: {
          strict: true,
          skipLibCheck: false,
          noEmit: true,
          target: 'ES2022',
          lib: ['ESNext', 'DOM'],
          module: 'NodeNext',
          moduleResolution: 'NodeNext',
          paths: { '@danielsimonjr/mathts-compat': [compatDts] },
        },
        files: Object.keys(files),
      },
      null,
      2
    )
  );
  const res = spawnSync('bunx', ['tsc', '-p', join(workDir, 'tsconfig.json')], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  if (res.error) throw res.error;
  return (res.stdout || '') + (res.stderr || '');
}

function lineErrors(output, file) {
  const map = new Map();
  const re = new RegExp(`${file}\\((\\d+),\\d+\\): error (TS\\d+):`);
  for (const line of output.split(NL)) {
    const m = line.match(re);
    if (!m) continue;
    const idx = Number(m[1]) - 1;
    const set = map.get(idx) ?? new Set();
    set.add(m[2]);
    map.set(idx, set);
  }
  return map;
}

function externalDtsErrors(output, probeFiles) {
  const errors = [];
  for (const line of output.split(NL)) {
    if (!/: error TS\d+:/.test(line)) continue;
    const isProbe = probeFiles.some((f) => line.includes(`${f}(`));
    if (!isProbe) errors.push(line.trim());
  }
  return errors;
}

try {
  const probe1Files = ['tm.ts', 'vm.ts', 'tc.ts', 'vc.ts'];
  const out1 = runTsc({
    'tm.ts':
      names
        .map(
          (n, i) =>
            `import type { ${n} as _TM_${i} } from "mathjs"; export type _UM_${i} = _TM_${i};`
        )
        .join(NL) + NL,
    'vm.ts':
      names
        .map(
          (n, i) => `import { ${n} as _VM_${i} } from "mathjs"; export const _vM_${i} = _VM_${i};`
        )
        .join(NL) + NL,
    'tc.ts':
      names
        .map(
          (n, i) =>
            `import type { ${n} as _TC_${i} } from "@danielsimonjr/mathts-compat"; export type _UC_${i} = _TC_${i};`
        )
        .join(NL) + NL,
    'vc.ts':
      names
        .map(
          (n, i) =>
            `import { ${n} as _VC_${i} } from "@danielsimonjr/mathts-compat"; export const _vC_${i} = _VC_${i};`
        )
        .join(NL) + NL,
  });

  const dtsErrors1 = externalDtsErrors(out1, probe1Files);

  const eTM = lineErrors(out1, 'tm.ts');
  const eVM = lineErrors(out1, 'vm.ts');
  const eTC = lineErrors(out1, 'tc.ts');
  const eVC = lineErrors(out1, 'vc.ts');

  // TS2314 ("Generic type requires N type argument(s)") proves the symbol IS a type.
  // TS2749 ("refers to a value, but is being used as a type") proves it is NOT a type.
  // TS2305 / TS2614 / TS2724 prove it is absent.
  const isTypeOk = (errSet) => {
    if (!errSet) return true;
    for (const code of errSet) {
      if (code !== 'TS2314') return false;
    }
    return true;
  };
  const isValOk = (errSet) => !errSet;
  const kindOf = (t, v) =>
    !t && !v ? 'absent' : t && v ? 'value+type' : t ? 'type-only' : 'value-only';

  const rows = names.map((n, i) => ({
    name: n,
    mathjs: kindOf(isTypeOk(eTM.get(i)), isValOk(eVM.get(i))),
    compat: kindOf(isTypeOk(eTC.get(i)), isValOk(eVC.get(i))),
  }));

  const presentAsType = rows.filter((r) => r.compat === 'type-only' || r.compat === 'value+type');
  const probe2Files = ['m2c.ts', 'c2m.ts'];
  const out2 = runTsc({
    'm2c.ts':
      presentAsType
        .map(
          (r, i) =>
            `import type { ${r.name} as M${i} } from "mathjs"; import type { ${r.name} as C${i} } from "@danielsimonjr/mathts-compat"; declare const _m${i}: M${i}; export const _c${i}: C${i} = _m${i};`
        )
        .join(NL) + NL,
    'c2m.ts':
      presentAsType
        .map(
          (r, i) =>
            `import type { ${r.name} as M${i} } from "mathjs"; import type { ${r.name} as C${i} } from "@danielsimonjr/mathts-compat"; declare const _c${i}: C${i}; export const _m${i}: M${i} = _c${i};`
        )
        .join(NL) + NL,
  });

  const dtsErrors2 = externalDtsErrors(out2, probe2Files);
  const dtsErrors = [...new Set([...dtsErrors1, ...dtsErrors2])];

  const eM2C = lineErrors(out2, 'm2c.ts');
  const eC2M = lineErrors(out2, 'c2m.ts');

  const mutual = [];
  const m2cOnly = [];
  const c2mOnly = [];
  const neither = [];
  const genericArity = [];

  for (let i = 0; i < presentAsType.length; i++) {
    const name = presentAsType[i].name;
    const m2cCodes = eM2C.get(i);
    const c2mCodes = eC2M.get(i);
    if (m2cCodes?.has('TS2314') || c2mCodes?.has('TS2314')) {
      genericArity.push(name);
      continue;
    }
    const okM2C = !m2cCodes;
    const okC2M = !c2mCodes;
    if (okM2C && okC2M) mutual.push(name);
    else if (okM2C) m2cOnly.push(name);
    else if (okC2M) c2mOnly.push(name);
    else neither.push(name);
  }

  const countsByTransition = {};
  for (const r of rows) {
    const key = `${r.mathjs} -> ${r.compat}`;
    countsByTransition[key] = (countsByTransition[key] || 0) + 1;
  }

  console.log(
    JSON.stringify(
      {
        totalCapitalizedTypeDeclarations: names.length,
        skipLibCheckDtsErrors: dtsErrors,
        countsByTransition,
        presentAsTypeCount: presentAsType.length,
        presentAsTypeNames: presentAsType.map((r) => r.name),
        valueOnlyInCompat: rows.filter((r) => r.compat === 'value-only').map((r) => r.name),
        absentInCompat: rows.filter((r) => r.compat === 'absent').map((r) => r.name),
        assignabilityZeroArg: {
          mutual: { count: mutual.length, names: mutual },
          m2cOnly: { count: m2cOnly.length, names: m2cOnly },
          c2mOnly: { count: c2mOnly.length, names: c2mOnly },
          neither: { count: neither.length, names: neither },
          genericArity: { count: genericArity.length, names: genericArity },
          structuralNonMutualCount: m2cOnly.length + c2mOnly.length + neither.length,
          nonMutualIncludingGenericArityCount:
            m2cOnly.length + c2mOnly.length + neither.length + genericArity.length,
        },
      },
      null,
      2
    )
  );

  if (dtsErrors.length > 0) {
    process.exitCode = 1;
  }
} finally {
  rmSync(workDir, { recursive: true, force: true });
}
