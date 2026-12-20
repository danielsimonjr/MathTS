#!/usr/bin/env node
/**
 * Renamed-clone guardrail for compat/src (#2844, Phase 4).
 *
 *   bun run check:compat-clones
 *   node tools/test/check-compat-clones.mjs [--root <dir>] [--report]
 *
 * The duplicate-symbol gate (check:duplicates) matches definitions by name, so a copy of native
 * logic that compat gives another name stays invisible to it. That is how the two copies removed
 * in #2844 Phase 1 (compatExpressionView, the compat isExpressionFunction) went unnoticed.
 *
 * This check compares tokens, with every identifier replaced by ID and every literal by LIT, so
 * renaming identifiers or changing literal values does not hide a copy:
 *   - import statements and export lists are skipped, so barrel and re-export files do not match;
 *   - a window of WINDOW tokens counts only when it holds at least MIN_LOGIC_TOKENS tokens that
 *     are not wiring (identifiers, literals, brackets, commas, colons, typeof, arrows), so lists
 *     of names, dependency arrays, object tables of references and type declarations do not match;
 *   - a compat window matches when the same normalized window occurs as a logic window in the
 *     src of any other package.
 * A compat file is flagged when its longest run of matched tokens is at least MIN_RUN, or when
 * its matched tokens total at least MIN_TOTAL. A flagged file fails the check unless
 * compat-clone-allowlist.json records it with a reason; an allowlist entry whose file is no
 * longer flagged fails too, so the list stays tight.
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript-parser';

export const WINDOW = 30;
export const MIN_LOGIC_TOKENS = 3;
export const MIN_RUN = 60;
export const MIN_TOTAL = 130;

const SKIP_DIRS = new Set(['node_modules', 'dist', 'tests', 'embeddedDocs']);
const WIRING = new Set([
  'ID',
  'LIT',
  ',',
  ':',
  '{',
  '}',
  '[',
  ']',
  '(',
  ')',
  '...',
  '.',
  ';',
  '=',
  'typeof',
  '|',
  '?',
  '<',
  '>',
  'readonly',
  '=>',
]);

const here = dirname(fileURLToPath(import.meta.url));

function sourceFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : 1
  )) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) sourceFiles(path, out);
    } else if (
      entry.isFile() &&
      /\.ts$/.test(entry.name) &&
      !/\.(d|generated)\.ts$/.test(entry.name)
    ) {
      out.push(path);
    }
  }
  return out;
}

function isWiringStatement(statement) {
  return (
    ts.isImportDeclaration(statement) ||
    ts.isImportEqualsDeclaration(statement) ||
    ts.isExportDeclaration(statement)
  );
}

/** Normalized tokens of a file outside its import statements and export lists. */
export function normalizedTokens(path, text = readFileSync(path, 'utf8')) {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
  const skipped = [];
  for (const statement of source.statements) {
    if (isWiringStatement(statement)) skipped.push([statement.getStart(source), statement.end]);
  }
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, true, ts.LanguageVariant.Standard, text);
  const tokens = [];
  for (let kind = scanner.scan(); kind !== ts.SyntaxKind.EndOfFileToken; kind = scanner.scan()) {
    const pos = scanner.getTokenPos();
    if (skipped.some(([start, end]) => pos >= start && pos < end)) continue;
    let token;
    if (kind === ts.SyntaxKind.Identifier) token = 'ID';
    else if (
      kind === ts.SyntaxKind.StringLiteral ||
      kind === ts.SyntaxKind.NumericLiteral ||
      kind === ts.SyntaxKind.BigIntLiteral ||
      kind === ts.SyntaxKind.NoSubstitutionTemplateLiteral
    )
      token = 'LIT';
    else token = ts.tokenToString(kind) ?? String(kind);
    tokens.push({ token, line: source.getLineAndCharacterOfPosition(pos).line + 1 });
  }
  return tokens;
}

function isLogicWindow(tokens, start) {
  let logic = 0;
  for (let i = start; i < start + WINDOW; i++) {
    if (!WIRING.has(tokens[i].token) && ++logic >= MIN_LOGIC_TOKENS) return true;
  }
  return false;
}

function windowKey(tokens, start) {
  let key = tokens[start].token;
  for (let i = start + 1; i < start + WINDOW; i++) key += ' ' + tokens[i].token;
  return key;
}

function packageDirs(root) {
  return readdirSync(root, { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        entry.name !== 'compat' &&
        existsSync(join(root, entry.name, 'src')) &&
        statSync(join(root, entry.name, 'src')).isDirectory()
    )
    .map((entry) => entry.name)
    .sort();
}

/** Logic windows of every non-compat package src, mapped to the first file that has them. */
export function nativeWindows(root) {
  const windows = new Map();
  for (const pkg of packageDirs(root)) {
    for (const file of sourceFiles(join(root, pkg, 'src'))) {
      const tokens = normalizedTokens(file);
      for (let i = 0; i + WINDOW <= tokens.length; i++) {
        if (!isLogicWindow(tokens, i)) continue;
        const key = windowKey(tokens, i);
        if (!windows.has(key)) windows.set(key, relative(root, file));
      }
    }
  }
  return windows;
}

/** Matched runs of one compat file against the native logic windows. */
export function measureFile(root, file, windows) {
  const tokens = normalizedTokens(file);
  const matched = new Array(tokens.length).fill(null);
  for (let i = 0; i + WINDOW <= tokens.length; i++) {
    if (!isLogicWindow(tokens, i)) continue;
    const source = windows.get(windowKey(tokens, i));
    if (source === undefined) continue;
    for (let j = i; j < i + WINDOW; j++) matched[j] ??= source;
  }
  const runs = [];
  let start = -1;
  let total = 0;
  for (let i = 0; i <= tokens.length; i++) {
    if (i < tokens.length && matched[i]) {
      if (start < 0) start = i;
      total++;
    } else if (start >= 0) {
      runs.push({
        tokens: i - start,
        startLine: tokens[start].line,
        endLine: tokens[i - 1].line,
        native: matched[start],
      });
      start = -1;
    }
  }
  runs.sort((a, b) => b.tokens - a.tokens || a.startLine - b.startLine);
  return {
    file: relative(root, file).split('\\').join('/'),
    longest: runs[0]?.tokens ?? 0,
    total,
    runs,
  };
}

export function isFlagged(measure) {
  return measure.longest >= MIN_RUN || measure.total >= MIN_TOTAL;
}

/** Measures every compat/src file, sorted by path. */
export function scanCompat(root) {
  const windows = nativeWindows(root);
  return sourceFiles(join(root, 'compat', 'src'))
    .map((file) => measureFile(root, file, windows))
    .sort((a, b) => (a.file < b.file ? -1 : 1));
}

/** Reads and validates the allowlist: { "files": { "<path>": "<reason>" } }. */
export function readAllowlist(path) {
  const data = JSON.parse(readFileSync(path, 'utf8'));
  const errors = [];
  const files = data && typeof data === 'object' ? data.files : undefined;
  if (!files || typeof files !== 'object' || Array.isArray(files)) {
    return { entries: new Map(), errors: [path + ': expected an object "files"'] };
  }
  const entries = new Map();
  for (const [file, reason] of Object.entries(files)) {
    if (typeof reason !== 'string' || reason.trim().length < 20) {
      errors.push(file + ': the allowlist entry needs a reason of at least 20 characters');
    }
    entries.set(file, reason);
  }
  return { entries, errors };
}

/** Compares the scan with the allowlist and returns the failures. */
export function evaluate(measures, allowlist, root) {
  const errors = [...allowlist.errors];
  const flagged = measures.filter(isFlagged);
  const flaggedNames = new Set(flagged.map((m) => m.file));
  for (const m of flagged) {
    if (allowlist.entries.has(m.file)) continue;
    const run = m.runs[0];
    errors.push(
      m.file +
        ': copied native logic? longest matched run ' +
        m.longest +
        ' tokens (lines ' +
        run.startLine +
        '-' +
        run.endLine +
        ', as in ' +
        run.native +
        '), ' +
        m.total +
        ' matched tokens in all. Delegate to the native package, or record a verified ' +
        'differs-by-design port in tools/test/compat-clone-allowlist.json with its reason.'
    );
  }
  for (const file of allowlist.entries.keys()) {
    if (!existsSync(join(root, file))) errors.push(file + ': allowlisted but the file is missing');
    else if (!flaggedNames.has(file))
      errors.push(file + ': allowlisted but no longer flagged; remove the stale entry');
  }
  return { flagged, errors };
}

function main() {
  const args = process.argv.slice(2);
  const rootArg = args.indexOf('--root');
  const root = rootArg >= 0 ? resolve(args[rootArg + 1]) : resolve(here, '..', '..');
  const started = Date.now();
  const allowlist = readAllowlist(join(here, 'compat-clone-allowlist.json'));
  const measures = scanCompat(root);
  const { flagged, errors } = evaluate(measures, allowlist, root);
  if (args.includes('--report')) {
    for (const m of [...measures].sort((a, b) => b.longest - a.longest || b.total - a.total)) {
      if (m.longest === 0) continue;
      console.log(
        String(m.longest).padStart(5),
        String(m.total).padStart(5),
        isFlagged(m)
          ? allowlist.entries.has(m.file)
            ? 'allowlisted'
            : 'FLAGGED    '
          : '           ',
        m.file,
        m.runs[0] ? m.runs[0].native : ''
      );
    }
  }
  const seconds = ((Date.now() - started) / 1000).toFixed(1);
  if (errors.length) {
    console.error(errors.join('\n'));
    console.error('compat clones: FAIL (' + errors.length + ') in ' + seconds + 's');
    process.exitCode = 1;
  } else {
    console.log(
      'compat clones: OK, ' +
        measures.length +
        ' compat/src files, ' +
        flagged.length +
        ' recorded differs-by-design ports, no unrecorded copy of native logic (' +
        seconds +
        's)'
    );
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
