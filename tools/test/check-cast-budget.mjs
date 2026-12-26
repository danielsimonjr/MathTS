// Run with --write after removing casts. A refresh cannot raise an existing limit.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript-parser';
import { repoRoot, workspaceDirs } from './workspaces.mjs';

const excluded =
  /(^|\/)(node_modules|dist|build|coverage|docs|site|patches|assembly|typed-function\/vendor|packages\/workerpool)(\/|$)/;

export function classify(path) {
  if (excluded.test(path) || !/\.[cm]?tsx?$/.test(path) || /\.(d|generated)\.[cm]?tsx?$/.test(path))
    return null;
  return /(^|\/)(__tests__|tests?|specs?)\/|\.(test|spec)\./.test(path) ? 'tests' : 'source';
}

export function countCasts(path, text) {
  const file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest);
  // TypeScript records only real suppression directives, including block comments.
  let count = file.commentDirectives?.length ?? 0;
  function visit(node) {
    if (ts.isAsExpression(node) || ts.isTypeAssertionExpression(node)) {
      const inner = ts.skipParentheses(node.expression);
      if (
        ts.skipTypeParentheses(node.type).kind === ts.SyntaxKind.AnyKeyword ||
        ((ts.isAsExpression(inner) || ts.isTypeAssertionExpression(inner)) &&
          ts.skipTypeParentheses(inner.type).kind === ts.SyntaxKind.UnknownKeyword)
      )
        count++;
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return count;
}

function scan() {
  const dirs = workspaceDirs()
    .filter((dir) => !excluded.test(dir))
    .sort();
  const totals = Object.fromEntries([...dirs, 'root'].map((dir) => [dir, { source: 0, tests: 0 }]));
  function walk(prefix) {
    for (const entry of readdirSync(join(repoRoot, prefix), { withFileTypes: true })) {
      const path = prefix + entry.name;
      if (entry.name.startsWith('.') || excluded.test(path)) continue;
      if (entry.isDirectory()) walk(path + '/');
      else if (entry.isFile()) {
        const area = classify(path);
        if (!area) continue;
        const pkg = dirs.find((dir) => path.startsWith(dir + '/')) ?? 'root';
        const text = readFileSync(join(repoRoot, path), 'utf8');
        if (/\b(any|unknown)\b|@ts-/.test(text)) totals[pkg][area] += countCasts(path, text);
      }
    }
  }
  walk('');
  return totals;
}

export function checkBudget(totals, budget) {
  const errors = [];
  for (const [pkg, counts] of Object.entries(totals)) {
    for (const area of ['source', 'tests']) {
      const limit = Object.hasOwn(budget, pkg) ? budget[pkg]?.[area] : 0;
      if (!Number.isSafeInteger(limit) || limit < 0 || counts[area] > limit)
        errors.push(
          pkg + '.' + area + ' count ' + counts[area] + ' exceeds or has invalid budget ' + limit
        );
    }
  }
  return errors;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const path = new URL('./cast-budget.json', import.meta.url);
  const write = process.argv.includes('--write');
  const totals = scan();
  const budget = write && !existsSync(path) ? totals : JSON.parse(readFileSync(path, 'utf8'));
  const errors = checkBudget(totals, budget);
  for (const [pkg, { source, tests }] of Object.entries(totals))
    console.log(pkg, 'source=' + source, 'tests=' + tests);
  if (errors.length) {
    console.error(errors.join('\n'));
    process.exitCode = 1;
  } else if (write) writeFileSync(path, JSON.stringify(totals, null, 2) + '\n');
}
