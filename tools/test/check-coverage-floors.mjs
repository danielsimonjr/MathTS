#!/usr/bin/env node
/**
 * Per-package line-coverage floors from each workspace package's coverage/lcov.info.
 *
 *   bun run test:coverage
 *   node tools/test/check-coverage-floors.mjs
 *   node tools/test/check-coverage-floors.mjs --write
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { repoRoot, workspaceDirs } from './workspaces.mjs';

const FLOORS_PATH = join(repoRoot, 'tools/test/coverage-floors.json');
const writeMode = process.argv.includes('--write');

const NOTE =
  'Line hits / line found from coverage/lcov.info after bun run test:coverage. Integer floor is the measured percent rounded down, minus 1. Bun and vitest numbers are not comparable across packages. A `script` runner (assembly) has a test:coverage script that runs the suite without a coverage reporter, so no lcov is measured: the gate only pins that the script exists and runs in the single Coverage job.';

/**
 * Adds the LF and LH totals of an lcov report.
 * @param {string} lcovText
 * @returns {{ lf: number, lh: number }}
 */
export function parseLcovLineTotals(lcovText) {
  let lf = 0;
  let lh = 0;
  for (const line of lcovText.split(/\r?\n/)) {
    if (line.startsWith('LF:')) lf += Number(line.slice(3));
    else if (line.startsWith('LH:')) lh += Number(line.slice(3));
  }
  return { lf, lh };
}

/**
 * Returns the percentage of lines hit.
 * @param {{ lf: number, lh: number }} totals
 * @returns {number | null} percent, or null when LF is 0
 */
export function linePercentFromTotals({ lf, lh }) {
  if (lf === 0) return null;
  return (100 * lh) / lf;
}

/**
 * Returns the coverage floor for a measured percentage: the integer part minus 1, not less than 0.
 * @param {number} measuredPercent
 */
export function floorFromMeasured(measuredPercent) {
  return Math.max(0, Math.floor(measuredPercent) - 1);
}

/**
 * Reads an lcov file and checks its line coverage against a floor.
 * @param {string} lcovPath
 * @param {number} floor
 * @param {((record: string) => boolean)} [include] select records for a separately measured group
 * @returns {{ ok: boolean, message?: string, measured?: number }}
 */
export function checkLcovAgainstFloor(lcovPath, floor, include) {
  if (!existsSync(lcovPath)) {
    return { ok: false, message: `missing ${lcovPath}` };
  }
  const report = readFileSync(lcovPath, 'utf8');
  const totals = parseLcovLineTotals(
    include ? report.split('end_of_record').filter(include).join('\n') : report
  );
  const measured = linePercentFromTotals(totals);
  if (measured === null) {
    return { ok: false, message: `LF:0 in ${lcovPath} (coverage did not measure lines)` };
  }
  if (measured < floor) {
    return {
      ok: false,
      message: `${lcovPath}: ${measured.toFixed(2)}% < floor ${floor}`,
      measured,
    };
  }
  return { ok: true, measured };
}

/**
 * Keep the original statistics facade and kernel floor intact. Check the moved
 * analysis modules separately against their own Vitest baseline. Every source
 * record belongs to exactly one group, including future analysis modules.
 */
function statisticsGroups() {
  const native = readFileSync(join(repoRoot, 'statistics/src/native.ts'), 'utf8');
  const kernels = new Set(['index', 'internal', 'native', 'partition-select-core']);
  for (const match of native.matchAll(/from ['"]\.\/(.+?)\.js['"]/g)) kernels.add(match[1]);
  const isKernel = (record) => {
    const source = record.replaceAll('\\', '/').match(/^SF:(?:.*\/)?src\/(.+)\.ts\r?$/m);
    return source !== null && kernels.has(source[1]);
  };
  return { kernel: isKernel, analysis: (record) => !isKernel(record) };
}

/** Classifies a `test:coverage` script by what it measures: `vitest`, `bun`, or `script`. */
export function runnerForScript(script) {
  // `--coverage` is what every measured runner passes (bun test --coverage, vitest run
  // --coverage). A script without it runs the suite but measures nothing (assembly's node
  // test scripts): class `script` — the gate pins its presence, not an lcov percentage.
  if (script.includes('vitest')) return 'vitest';
  return script.includes('--coverage') ? 'bun' : 'script';
}

/** Packages with a test:coverage script, keyed by workspace directory. */
export function packagesWithCoverageScript() {
  /** @type {Record<string, { runner: 'bun' | 'vitest', lcovRel: string, include?: (record: string) => boolean }>} */
  const out = {};
  for (const dir of workspaceDirs()) {
    const pkgPath = join(repoRoot, dir, 'package.json');
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));
    const script = pkg.scripts?.['test:coverage'];
    if (!script) continue;
    const lcovRel = join(dir, 'coverage/lcov.info');
    if (dir === 'statistics') {
      const groups = statisticsGroups();
      out[dir] = { runner: 'bun', lcovRel, include: groups.kernel };
      out['statistics-analysis'] = { runner: 'vitest', lcovRel, include: groups.analysis };
    } else {
      out[dir] = { runner: runnerForScript(script), lcovRel };
    }
  }
  return out;
}

/**
 * Returns the floor key of a workspace folder: its last path segment.
 * @param {string} dir workspace directory relative to repo root
 */
export function packageFloorKey(dir) {
  return dir.includes('/') ? dir.split('/').pop() : dir;
}

/**
 * Measures the line coverage of each package and returns the floors and the measured percentages.
 * @returns {{ note: string, packages: Record<string, { runner: string, floor: number }>, measured: Record<string, number> }}
 */
export function measureFloors() {
  const packages = packagesWithCoverageScript();
  /** @type {Record<string, { runner: string, floor: number }>} */
  const entries = {};
  /** @type {Record<string, number>} */
  const measured = {};
  for (const [dir, meta] of Object.entries(packages)) {
    const key = packageFloorKey(dir);
    if (meta.runner === 'script') {
      // No coverage reporter: nothing to measure. The entry exists so the floors file pins
      // that the package still takes part in the single Coverage run.
      entries[key] = { runner: meta.runner };
      continue;
    }
    const lcovPath = join(repoRoot, meta.lcovRel);
    const check = checkLcovAgainstFloor(lcovPath, 0, meta.include);
    const pct = check.measured;
    if (pct === undefined) {
      throw new Error(check.message ?? `no measurement for ${dir}`);
    }
    entries[key] = {
      runner: meta.runner,
      floor: floorFromMeasured(pct),
    };
    measured[key] = Math.round(pct * 100) / 100;
  }
  return { note: NOTE, packages: entries, measured };
}

const isMain =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

function main() {
  if (writeMode) {
    const { note, packages, measured } = measureFloors();
    writeFileSync(FLOORS_PATH, `${JSON.stringify({ note, packages }, null, 2)}\n`);
    console.log(`Wrote ${FLOORS_PATH}`);
    for (const [name, row] of Object.entries(packages)) {
      console.log(`  ${name}: ${measured[name]}% → floor ${row.floor} (${row.runner})`);
    }
    return;
  }

  const floors = JSON.parse(readFileSync(FLOORS_PATH, 'utf8'));
  const live = packagesWithCoverageScript();
  let failed = false;

  for (const dir of Object.keys(live)) {
    const key = packageFloorKey(dir);
    if (!floors.packages?.[key]) {
      console.error(`FAIL: ${key} has test:coverage but no entry in coverage-floors.json`);
      failed = true;
    }
  }

  for (const [name, row] of Object.entries(floors.packages ?? {})) {
    const dir = Object.keys(live).find((d) => packageFloorKey(d) === name);
    if (!dir) {
      console.error(`FAIL: coverage-floors.json lists ${name} but no package has test:coverage`);
      failed = true;
      continue;
    }
    if (row.runner === 'script') {
      // The script runs the suite without a coverage reporter: nothing to measure beyond
      // its presence, which the `live` lookup above just proved.
      continue;
    }
    const lcovPath = join(repoRoot, live[dir].lcovRel);
    const result = checkLcovAgainstFloor(lcovPath, row.floor, live[dir].include);
    if (!result.ok) {
      console.error(`FAIL: ${name}: ${result.message}`);
      failed = true;
    }
  }

  if (failed) {
    console.error(
      'Run bun run test:coverage, then node tools/test/check-coverage-floors.mjs --write'
    );
    process.exit(1);
  }
  console.log('OK: per-package coverage meets committed floors.');
}

if (isMain) main();
