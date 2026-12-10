#!/usr/bin/env node
/**
 * Reproducible declaration-surface audit for #2484 (Refs #2484, Refs #1855).
 *
 * Compares all capitalized exported names in pinned `node_modules/mathjs/types/index.d.ts`
 * against `compat/dist/index.d.ts` under TypeScript strict NodeNext (`skipLibCheck: false`).
 *
 * Usage (after `bun run build`):
 *   node compat/docs/baseline/audit-declarations-2484.mjs
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const repoRoot = resolve(import.meta.dirname, '../../..');
const mathjsDts = join(repoRoot, 'node_modules/mathjs/types/index.d.ts');
const compatDts = join(repoRoot, 'compat/dist/index.d.ts');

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

try {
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

  const eM2C = lineErrors(out2, 'm2c.ts');
  const eC2M = lineErrors(out2, 'c2m.ts');

  let mutual = 0;
  let m2cOnly = 0;
  let c2mOnly = 0;
  let neither = 0;
  for (let i = 0; i < presentAsType.length; i++) {
    const okM2C = !eM2C.has(i);
    const okC2M = !eC2M.has(i);
    if (okM2C && okC2M) mutual++;
    else if (okM2C) m2cOnly++;
    else if (okC2M) c2mOnly++;
    else neither++;
  }

  const countsByTransition = {};
  for (const r of rows) {
    const key = `${r.mathjs} -> ${r.compat}`;
    countsByTransition[key] = (countsByTransition[key] || 0) + 1;
  }

  console.log(
    JSON.stringify(
      {
        totalCapitalizedMathjsExports: names.length,
        countsByTransition,
        presentAsTypeCount: presentAsType.length,
        presentAsTypeNames: presentAsType.map((r) => r.name),
        valueOnlyInCompat: rows.filter((r) => r.compat === 'value-only').map((r) => r.name),
        absentInCompat: rows.filter((r) => r.compat === 'absent').map((r) => r.name),
        assignabilityZeroArg: {
          mutual,
          m2cOnly,
          c2mOnly,
          neither,
          nonMutual: m2cOnly + c2mOnly + neither,
        },
      },
      null,
      2
    )
  );
} finally {
  rmSync(workDir, { recursive: true, force: true });
}
