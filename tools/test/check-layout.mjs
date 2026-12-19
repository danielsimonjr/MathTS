// Tracked directory layout guard (#2757). The Git index is the inventory, including on
// machines with build output.
//
// Duplicate names: a directory name (other than src and tests) at two or more tracked paths
// must appear in the accepted section of layout-allowlist.json with a reason. The baseline
// must stay empty. Two paths of one package that differ only by `src` versus `tests`
// (matrix/src/backends and matrix/tests/backends) are a mirror pair: tests mirror src, so the
// pair needs no entry. A name is a duplicate only when its paths fall into two or more location
// classes (mirror keys). An entry whose paths collapse to one class is stale.
//
// Flat directories: a directory under a src or tests folder with more than 25
// tracked files directly inside it fails the check, unless `flatDirectoryExceptions` in
// layout-allowlist.json names it.
//
//   node tools/test/check-layout.mjs            check; exit 1 on an error
//   node tools/test/check-layout.mjs --report   show the full report; exit 0
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { repoRoot } from './workspaces.mjs';

export const FLAT_DIRECTORY_THRESHOLD = 25;

/** Split a path at its first src or tests segment; null when it has none. */
export function splitArea(path) {
  const segments = path.split('/');
  const index = segments.findIndex((segment) => segment === 'src' || segment === 'tests');
  if (index < 0) return null;
  return {
    prefix: segments.slice(0, index).join('/'),
    area: segments[index],
    rest: segments.slice(index + 1).join('/'),
  };
}

/** Location class of a path: a src path and its tests mirror in one package share it. */
export function mirrorKey(path) {
  const parts = splitArea(path);
  // Git paths never hold NUL, so a split key cannot equal a plain path.
  return parts ? `${parts.prefix}\0${parts.rest}` : path;
}

const classCount = (paths) => new Set(paths.map(mirrorKey)).size;

/** Group the distinct ancestors of tracked files, including top-level directories. */
export function checkLayout(
  files,
  { accepted, baseline, forbiddenPaths, flatDirectoryExceptions }
) {
  const directories = new Set();
  for (const file of files) {
    let path = file;
    while (path.includes('/')) {
      path = path.slice(0, path.lastIndexOf('/'));
      if (directories.has(path)) break;
      directories.add(path);
    }
  }

  const groups = new Map();
  for (const path of [...directories].sort()) {
    const name = path.slice(path.lastIndexOf('/') + 1);
    if (name === 'src' || name === 'tests') continue;
    if (!groups.has(name)) groups.set(name, []);
    groups.get(name).push(path);
  }

  const errors = [];
  for (const [path, status] of Object.entries(forbiddenPaths)) {
    if (status !== 'active' && status !== 'pending')
      errors.push(`Forbidden path ${path}: status must be "active" or "pending"`);
    if (status === 'active' && directories.has(path))
      errors.push(`Forbidden directory: remove ${path}`);
  }

  const entries = new Map();
  for (const name of Object.keys(baseline))
    errors.push(`${name}: baseline must be empty; remove the entry`);
  for (const [name, rule] of Object.entries(accepted)) {
    if (!Array.isArray(rule.paths)) errors.push(`${name}: provide a paths array`);
    const paths = Array.isArray(rule.paths) ? rule.paths : [];
    entries.set(name, { ...rule, section: 'accepted', paths });
    if (!rule.reason?.trim()) errors.push(`${name}: provide a reason`);
    // Paths in one location class are a mirror pair or a single path: no entry is needed.
    // A layer pending removal (native) can have just one path until it becomes forbidden.
    const pendingSingleton = paths.length === 1 && forbiddenPaths[paths[0]] === 'pending';
    if (classCount(paths) < 2 && !pendingSingleton)
      errors.push(`${name}: remove the stale entry from layout-allowlist.json`);
    for (const path of paths) {
      if (!groups.get(name)?.includes(path))
        errors.push(`${name}: remove stale path ${path} from layout-allowlist.json`);
    }
  }

  const duplicates = [];
  const mirrors = [];
  for (const name of [...groups.keys()].sort()) {
    const paths = groups.get(name);
    if (classCount(paths) < 2) {
      if (paths.length > 1) mirrors.push({ name, paths });
      continue;
    }
    const entry = entries.get(name);
    duplicates.push({ name, section: entry?.section ?? 'unlisted', paths });
    if (!entry) {
      errors.push(
        `New duplicate "${name}": ${paths.join(', ')}. Rename or document in layout-allowlist.json.`
      );
    } else {
      const listedKeys = new Set(entry.paths.map(mirrorKey));
      for (const path of paths) {
        // A listed path accepts its own src/tests mirror.
        if (!entry.paths.includes(path) && !listedKeys.has(mirrorKey(path)))
          errors.push(
            `New path ${path} for "${name}". Existing paths: ${entry.paths.join(', ')}. Rename or update layout-allowlist.json.`
          );
      }
    }
  }
  const flat = flatDirectoryReport(files, { exceptions: flatDirectoryExceptions });
  errors.push(...flat.errors);
  for (const row of flat.rows) if (!row.excepted) errors.push(flatError(row, flat.threshold));
  return { duplicates, mirrors, errors, flat };
}

/**
 * Directories under a src or tests folder (that folder included) with more than `threshold`
 * tracked files directly inside, sorted by count descending. An exception
 * `{ path, reason, recursive? }` marks a row EXCEPTED; it covers the directories below its path
 * when `recursive` is true.
 */
export function flatDirectoryReport(
  files,
  { threshold = FLAT_DIRECTORY_THRESHOLD, exceptions = [] } = {}
) {
  const counts = new Map();
  for (const file of files) {
    const slash = file.lastIndexOf('/');
    if (slash < 0 || !splitArea(file.slice(0, slash))) continue;
    const directory = file.slice(0, slash);
    counts.set(directory, (counts.get(directory) ?? 0) + 1);
  }

  const errors = [];
  if (!Array.isArray(exceptions)) errors.push('flatDirectoryExceptions: must be an array');
  const valid = [];
  for (const exception of Array.isArray(exceptions) ? exceptions : []) {
    if (typeof exception?.path !== 'string' || !exception.path) {
      errors.push(`flatDirectoryExceptions: an entry has no path`);
    } else if (typeof exception.reason !== 'string' || !exception.reason.trim()) {
      errors.push(`flatDirectoryExceptions: ${exception.path}: provide a reason`);
    } else if ('recursive' in exception && typeof exception.recursive !== 'boolean') {
      errors.push(`flatDirectoryExceptions: ${exception.path}: recursive must be true or false`);
    } else valid.push(exception);
  }
  const covers = (exception, path) =>
    path === exception.path ||
    (exception.recursive === true && path.startsWith(`${exception.path}/`));

  const rows = [];
  for (const [path, count] of counts) {
    if (count <= threshold) continue;
    const { prefix, area } = splitArea(path);
    const reason = valid.find((exception) => covers(exception, path))?.reason ?? null;
    rows.push({ path, area, package: prefix, count, excepted: reason !== null, reason });
  }
  rows.sort((a, b) => b.count - a.count || (a.path < b.path ? -1 : 1));

  for (const exception of valid) {
    if (![...counts.keys()].some((path) => covers(exception, path)))
      errors.push(`flatDirectoryExceptions: ${exception.path}: stale, no tracked files`);
    else if (!rows.some((row) => covers(exception, row.path)))
      errors.push(
        `flatDirectoryExceptions: ${exception.path}: stale, not over ${threshold} direct files`
      );
  }
  return { threshold, rows, errors };
}

/** Render the flat-directory report as stable, tab-separated lines. */
export function formatFlatReport({ threshold, rows, errors }) {
  const label = (prefix) => prefix || '(root)';
  const lines = [
    `Flat directories: more than ${threshold} tracked files directly inside a src or tests directory`,
    'Package\tsrc\ttests',
  ];
  const packages = new Map();
  for (const row of rows) {
    const tally = packages.get(row.package) ?? { src: 0, tests: 0 };
    tally[row.area] += 1;
    packages.set(row.package, tally);
  }
  for (const name of [...packages.keys()].sort())
    lines.push([label(name), packages.get(name).src, packages.get(name).tests].join('\t'));
  lines.push('Classification\tFiles\tArea\tPackage\tPath\tReason');
  for (const row of rows)
    lines.push(
      [row.excepted ? 'EXCEPTED' : 'ERROR', row.count, row.area, label(row.package), row.path]
        .concat(row.reason ?? [])
        .join('\t')
    );
  const excepted = rows.filter((row) => row.excepted).length;
  lines.push(
    `Flat directories: ${rows.length} over ${threshold} (${rows.length - excepted} unexcepted, ${excepted} excepted)`
  );
  for (const error of errors) lines.push(`ERROR ${error}`);
  return lines;
}

const flatError = (row, threshold) => `${row.path} has ${row.count} direct files (> ${threshold})`;

const ANNOTATION_CAP = 10;

/** GitHub annotations: one per ERROR row up to the cap, then one summary line. */
export function flatReportAnnotations({ threshold, rows, errors }) {
  // Workflow-command data escaping: a path or reason must not end the command.
  const escape = (text) =>
    String(text).replaceAll('%', '%25').replaceAll('\r', '%0D').replaceAll('\n', '%0A');
  const flagged = rows.filter((row) => !row.excepted);
  const annotations = flagged
    .slice(0, ANNOTATION_CAP)
    .map((row) => `::error title=Flat directory::${escape(flatError(row, threshold))}`);
  if (flagged.length > ANNOTATION_CAP)
    annotations.push(
      `::error title=Flat directories::${flagged.length} directories over ${threshold} direct files; ${flagged.length - ANNOTATION_CAP} more in the log of check-layout`
    );
  for (const error of errors) annotations.push(`::error title=Layout allowlist::${escape(error)}`);
  return annotations;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = execFileSync('git', ['ls-files', '-z'], {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  }).split('\0');
  const rules = JSON.parse(
    readFileSync(new URL('./layout-allowlist.json', import.meta.url), 'utf8')
  );
  const { duplicates, mirrors, errors, flat } = checkLayout(files, rules);
  const report = process.argv.includes('--report');
  console.log(`Layout: ${duplicates.length} duplicate directory names (excluding src and tests)`);
  console.log(`Layout: ${mirrors.length} src/tests mirror pairs accepted automatically`);
  if (report) {
    console.log('Classification\tName\tPaths');
    for (const { section, name, paths } of duplicates)
      console.log([section, name, paths.join(', ')].join('\t'));
    console.log('Mirror\tName\tPaths');
    for (const { name, paths } of mirrors)
      console.log(['mirror', name, paths.join(', ')].join('\t'));
  }
  for (const line of formatFlatReport(flat)) console.log(line);
  if (process.env.GITHUB_ACTIONS)
    for (const annotation of flatReportAnnotations(flat)) console.log(annotation);
  console.log(`Layout: ${errors.length} errors`);
  for (const error of errors) console.error(error);
  if (!report && errors.length) process.exitCode = 1;
}
