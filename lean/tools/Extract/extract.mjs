import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { existsSync } from 'node:fs';
const { parseLeanExtraction } = existsSync(new URL('../../src/read/schema.ts', import.meta.url))
  ? await import('../../src/read/schema.ts')
  : await import('../../dist/index.js');

const here = fileURLToPath(new URL('.', import.meta.url));

function namesValid(list) {
  return (
    list.length <= 8192 &&
    list
      .split(',')
      .every((name) => /^[A-Za-z_][A-Za-z_0-9']*(\.[A-Za-z_][A-Za-z_0-9']*)*$/.test(name))
  );
}

/** Compile a standalone Lean source module and inspect its declarations.
 * The caller supplies an already installed toolchain. Compilation and module
 * initialization can run code, so both happen inside the same isolated process tree.
 */
function runIsolated(
  { module, decl, source, inspect = false, dependencies = false, stop = '' },
  root = process.env.LEAN_SYSROOT,
  values = false,
  outline = false
) {
  if (
    typeof module !== 'string' ||
    !/^[A-Za-z][A-Za-z_0-9]*$/.test(module) ||
    !decl ||
    !namesValid(decl) ||
    (stop && (!dependencies || !namesValid(stop)))
  )
    throw new TypeError('Expected --module M --decl M.a,M.b [--dependencies --stop M.b]');
  const pin = readFileSync(join(here, '../../lake/lean-toolchain'), 'utf8');
  if (!/^leanprover\/lean4:v4\.37\.1\r?\n?$/.test(pin) || !root)
    throw new Error('Set LEAN_SYSROOT to the approved Lean 4.37.1 installation');
  const src = resolve(source ?? join(here, 'fixtures'), module + '.lean');
  const stat = lstatSync(src);
  if (!stat.isFile() || stat.size > 2 * 1024 * 1024)
    throw new Error('Expected a regular source file of at most 2 MiB');
  const command = [
    '--unshare-all',
    '--die-with-parent',
    '--new-session',
    '--clearenv',
    '--ro-bind',
    '/usr',
    '/usr',
    '--symlink',
    'usr/bin',
    '/bin',
    '--symlink',
    'usr/lib',
    '/lib',
    '--symlink',
    'usr/lib64',
    '/lib64',
    '--proc',
    '/proc',
    '--dev',
    '/dev',
    '--tmpfs',
    '/tmp',
    '--dir',
    '/tmp/home',
    '--setenv',
    'HOME',
    '/tmp/home',
    '--setenv',
    'PATH',
    '/lean/bin:/usr/bin:/bin',
    '--setenv',
    'LEAN_PATH',
    '/tmp',
    '--ro-bind',
    resolve(root),
    '/lean',
    '--ro-bind',
    join(here, outline ? '../Outline/Main.lean' : 'Main.lean'),
    '/Extract.lean',
    '--ro-bind',
    src,
    '/source/' + module + '.lean',
    '--chdir',
    '/source',
    '--',
    'sh',
    '-ec',
    'case "$(lean --version)" in "Lean (version 4.37.1,"*) ;; *) exit 2 ;; esac\n' +
      'if [ "$6" = "values" ]; then exec lean --run TranslationFixture.lean; fi\n' +
      'if [ "$6" = "outline" ]; then exec lean --run /Extract.lean "$1" "$2"; fi\n' +
      'lean -o "/tmp/$1.olean" "$1.lean" >&2\n' +
      'exec lean --run /Extract.lean "$1" "$2" "$3" "$4" "$5"',
    'extract',
    module,
    decl,
    inspect ? 'inspect' : 'strict',
    dependencies ? 'yes' : 'no',
    stop,
    values ? 'values' : outline ? 'outline' : 'inspect',
  ];
  let output;
  try {
    output = execFileSync('bwrap', command, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 60000,
      maxBuffer: 2 * 1024 * 1024,
    });
  } catch (err) {
    if (String(err.stderr).includes('unapproved axioms'))
      throw new Error('Rejected unapproved axioms');
    throw new Error(
      'Lean extraction failed. Check bubblewrap, the toolchain, module, and declaration names.'
    );
  }
  return output;
}

/**
 * Re-elaboration runs source code inside the same sandbox as the declaration extractor.
 * The returned text is untrusted and must be checked by the outline reader.
 */
export function isolatedOutline({ module, decl, source, allowExternalCode }) {
  if (allowExternalCode !== true || typeof source !== 'string' || !source)
    throw new TypeError('An explicit source directory and consent are required');
  if (typeof decl !== 'string' || decl.length > 8192)
    throw new TypeError('Expected a bounded list of theorems');
  const names = decl.split(',');
  if (names.length > 8) throw new RangeError('Expected at most eight theorems');
  if (new Set(names).size !== names.length) throw new TypeError('Duplicate theorem names');
  return runIsolated({ module, decl, source }, process.env.LEAN_SYSROOT, false, true);
}

/** Obtain example values from the fixed translation fixture inside the same isolated runtime. */
export function translationValues() {
  return JSON.parse(
    runIsolated({ module: 'TranslationFixture', decl: 'main' }, process.env.LEAN_SYSROOT, true)
  );
}

/** Return only validated declarations from the matching pinned compiler. */
export function extract(options, root = process.env.LEAN_SYSROOT) {
  const { inspect = false, decl } = options;
  const output = runIsolated(options, root);
  const result = parseLeanExtraction(output, { inspect });
  if (
    result.leanVersion !== '4.37.1' ||
    decl.split(',').some((name, index) => result.declarations[index]?.name !== name)
  )
    throw new Error('Unexpected Lean producer or missing declaration');
  return result;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { values } = parseArgs({
    options: {
      module: { type: 'string' },
      decl: { type: 'string' },
      source: { type: 'string' },
      out: { type: 'string' },
      inspect: { type: 'boolean' },
      dependencies: { type: 'boolean' },
      stop: { type: 'string' },
    },
  });
  if (!values.out) throw new Error('Expected --out file.json');
  writeFileSync(values.out, JSON.stringify(extract(values), null, 2) + '\n');
}
