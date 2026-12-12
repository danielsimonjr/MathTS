// #2757. The Git index is the inventory, including on machines with build output.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { repoRoot } from './workspaces.mjs';

/** Group the distinct ancestors of tracked files, including top-level directories. */
export function checkLayout(files, { accepted, baseline, forbiddenPaths }) {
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
    if (status === 'active' && directories.has(path))
      errors.push(`Forbidden directory: remove ${path}`);
  }

  const entries = new Map();
  for (const [section, rules] of Object.entries({ accepted, baseline })) {
    for (const [name, rule] of Object.entries(rules)) {
      if (entries.has(name)) errors.push(`${name}: remove the duplicate allowlist entry`);
      entries.set(name, { section, ...rule });
      if (section === 'accepted' && !rule.reason?.trim()) errors.push(`${name}: provide a reason`);
      if (section === 'baseline' && (!rule.resolution?.trim() || !rule.targetPR))
        errors.push(`${name}: provide a resolution and target PR`);
      // A layer pending removal (native) can have just one path until it becomes forbidden.
      if (rule.paths.length < 2 && forbiddenPaths[rule.paths[0]] !== 'pending')
        errors.push(`${name}: remove the stale entry from layout-allowlist.json`);
      for (const path of rule.paths) {
        if (!groups.get(name)?.includes(path))
          errors.push(`${name}: remove stale path ${path} from layout-allowlist.json`);
      }
    }
  }

  const duplicates = [];
  for (const name of [...groups.keys()].sort()) {
    const paths = groups.get(name);
    if (paths.length < 2) continue;
    const entry = entries.get(name);
    duplicates.push({ name, section: entry?.section ?? 'unlisted', paths });
    if (!entry) {
      errors.push(
        `New duplicate "${name}": ${paths.join(', ')}. Rename or document in layout-allowlist.json.`
      );
    } else {
      for (const path of paths) {
        if (!entry.paths.includes(path))
          errors.push(
            `New path ${path} for "${name}". Existing paths: ${entry.paths.join(', ')}. Rename or update layout-allowlist.json.`
          );
      }
    }
  }
  return { duplicates, errors };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = execFileSync('git', ['ls-files', '-z'], {
    cwd: repoRoot,
    encoding: 'utf8',
    maxBuffer: 16 * 1024 * 1024,
  });
  const rules = JSON.parse(
    readFileSync(new URL('./layout-allowlist.json', import.meta.url), 'utf8')
  );
  const { duplicates, errors } = checkLayout(files.split('\0'), rules);
  const report = process.argv.includes('--report');
  console.log(`Layout: ${duplicates.length} duplicate directory names (excluding src and tests)`);
  if (report) {
    console.log('Classification\tName\tPaths');
    for (const { section, name, paths } of duplicates)
      console.log([section, name, paths.join(', ')].join('\t'));
  }
  for (const error of errors) console.error(error);
  if (!report && errors.length) process.exitCode = 1;
}
