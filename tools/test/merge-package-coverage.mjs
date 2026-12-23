#!/usr/bin/env node
/**
 * Merges the package coverage that CI measured on several runners (`coverage-packages` job).
 *
 * Each part holds `packages-coverage.log` and the `<package>/coverage/lcov.info` files that it
 * wrote. The script writes each report to its place in the checkout and merges the reports of a
 * package that several parts ran in shards. It joins the logs, in the order of the arguments,
 * for `check-skip-budget.mjs`. A part that is missing or has no log or report is an error, so a
 * lost shard cannot pass as a smaller suite.
 *
 * Usage: node tools/test/merge-package-coverage.mjs <out-log> <part-dir>...
 */
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { mergeLcov } from '../../compat/scripts/test-runner/lcov-merge.mjs';

const LOG = 'packages-coverage.log';

/**
 * Lists the coverage reports of one part.
 * @param {string} dir the directory of the part
 * @returns {string[]} their paths, relative to the part
 */
function reportsOf(dir) {
  return readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name === 'lcov.info')
    .map((entry) => relative(dir, join(entry.parentPath, entry.name)))
    .sort();
}

const [outLog, ...parts] = process.argv.slice(2);
if (!outLog || parts.length === 0) {
  throw new Error('usage: merge-package-coverage.mjs <out-log> <part-dir>...');
}
/** @type {Map<string, string[]>} report path -> the report of each part that has it */
const reports = new Map();
const logs = [];
for (const part of parts) {
  const log = join(part, LOG);
  if (!existsSync(log)) throw new Error(`merge-package-coverage: missing ${log}`);
  logs.push(readFileSync(log, 'utf8'));
  const paths = reportsOf(part);
  if (paths.length === 0) throw new Error(`merge-package-coverage: no lcov.info in ${part}`);
  for (const path of paths) {
    reports.set(path, [...(reports.get(path) ?? []), readFileSync(join(part, path), 'utf8')]);
  }
}
for (const [path, texts] of reports) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, texts.length === 1 ? texts[0] : mergeLcov(texts));
  console.log(`merge-package-coverage: ${path} from ${texts.length} part(s)`);
}
writeFileSync(outLog, logs.map((log) => (log.endsWith('\n') ? log : `${log}\n`)).join(''));
