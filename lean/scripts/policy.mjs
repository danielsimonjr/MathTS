import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join, posix } from 'node:path';

const forbidden =
  /#\s*exit|\bdebug\.|\b(?:sorry|native_decide|axiom|implemented_by|csimp|unsafe|warn\.sorry|addDecl|run_cmd|run_meta|run_tac|elab|macro|syntax|notation|initialize)\b/u;

/** Validate the module path and reject disallowed Lean source constructs. */
export function moduleName(path, text) {
  if (!/^MathTS(?:\/[a-zA-Z][a-zA-Z0-9_]*)+\.lean$/.test(path))
    throw new Error('Outside MathTS.+ glob: ' + path);
  const token = text.match(forbidden);
  if (token) throw new Error(path + ': prohibited ' + token[0]);
  return path.slice(0, -5).replaceAll('/', '.');
}

/** Collect checked module names in deterministic order without following symlinks. */
export function sources(root, dir = '') {
  const names = [];
  for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
    const path = posix.join(dir, entry.name);
    if (entry.isSymbolicLink()) throw new Error('Symlink: ' + path);
    if (entry.isDirectory()) {
      if (path !== '.lake') names.push(...sources(root, path));
    } else if (path.endsWith('.lean'))
      names.push(moduleName(path, readFileSync(join(root, path), 'utf8')));
  }
  return names.sort();
}

/** Hash the audited types and sort the resulting module and theorem records. */
export function statements(lines) {
  return lines
    .trim()
    .split('\n')
    .map((line) => {
      const [module, name, type] = JSON.parse(line);
      return [module, name, createHash('sha256').update(type).digest('hex')];
    })
    .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b), 'en'));
}

/** Require an exact match with the nonempty, reviewed theorem inventory. */
export function checkInventory(actual, expected) {
  if (!expected.length || JSON.stringify(actual) !== JSON.stringify(expected))
    throw new Error('Theorem inventory mismatch: ' + JSON.stringify(actual));
}
