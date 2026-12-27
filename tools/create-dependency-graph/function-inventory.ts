/**
 * Per-function inventory of every user-accessible function (issue #3020, phase 1).
 *
 * These surfaces are what a user can reach:
 *   - `functionsExport`  — the runtime exports of `@danielsimonjr/mathts-functions`
 *                          (`Object.keys` of the built package).
 *   - `expressionScope`  — the names a sandboxed expression resolves, i.e.
 *                          `sandboxedNamespace()` from `functions/src/support/evaluate.ts`.
 *   - `compatAll`        — the keys of `create(all)` from `@danielsimonjr/mathts-compat`.
 *   - `packageRoot`      — the exports of every public entry point that
 *                          docs/api/README.md lists: the `.` entry of each public
 *                          workspace package plus the documented public subpaths
 *                          (`./kernels`, the worker pool). Wave 7 added this surface: the
 *                          three surfaces above cover only the functions package, the
 *                          expression scope and the compat instance, so a name exported
 *                          only from another package's root had no record and could never
 *                          get a reference page.
 *
 * The surfaces are read at RUNTIME (the source of truth: the expression scope is
 * assembled from live values, so a static approximation would drift). Record metadata
 * — source file, kind, canonical name, alias and signatures — comes from the
 * TypeScript checker (`typescript-parser`, the repo's TypeScript 6 alias that still
 * ships the classic Compiler API).
 *
 * Memory-bounded design:
 *   1. Cross-package imports resolve to prebuilt `dist/*.d.ts` (never mapped to all
 *      monorepo `src/` files at once), then resolved `.d.ts` paths are mapped back
 *      to their matching `src/*.ts` file paths for reporting.
 *   2. Each surface layer runs in its own sequential `ts.Program`, extracts only plain
 *      data records, and releases all `Program` / `TypeChecker` / `Symbol` references
 *      before the next layer starts.
 *   3. Signatures are extracted from declaration syntax first (avoiding type-printer
 *      expansion of recursive types such as `MathInstance` / `MathJsChain`), falling
 *      back to `checker.signatureToString` with `TypeFormatFlags.None` (never
 *      `NoTruncation`) and bounded length.
 *
 * Classification:
 *   - `function` — a callable whose surface name is its own declaration name.
 *   - `alias`    — a name that resolves to a declaration with a DIFFERENT name
 *                  (a re-export alias such as `amax` → `max`).
 *   - `helper`   — anything else: a class or constant (a value that supports
 *                  function use without being one), or a name the checker cannot
 *                  tie to a declaration.
 */
import ts from 'typescript-parser';
import { existsSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { pathToFileURL } from 'node:url';
import { resolvePublicEntryPoints } from '../generate-public-api-index.mjs';

/** What a surface name refers to at runtime. */
export type FunctionKind = 'function' | 'class' | 'constant' | 'type-guard';
/** How a record is treated in the reference: a full page (function) or a short entry (alias, helper). */
export type Classification = 'function' | 'alias' | 'helper';
/** The surfaces the inventory had before wave 7; the alias and gap tables cover these. */
export type CoreSurfaceName = 'functionsExport' | 'expressionScope' | 'compatAll';
/**
 * The user-facing surfaces the inventory enumerates. `packageRoot` is true when a public
 * entry point exports the name; the page generator reads it for the categories that no
 * earlier surface reaches.
 */
export type SurfaceName = CoreSurfaceName | 'packageRoot';

/** One public entry point that docs/api/README.md lists, with the names it exports. */
export interface PackageRootEntry {
  /** npm name of the row (`@danielsimonjr/mathts-tensor`). */
  npmName: string;
  /** Documented subpath (`./kernels`), or `null` for the package's `.` entry. */
  subpath: string | null;
  /** Workspace directory of the package (`tensor`, `typed-function`). */
  package: string;
  /** Repo-relative declaration file the checker reads for this entry, or `null`. */
  declarationFile: string | null;
  /** Names the built entry exports. */
  names: string[];
}

/** A record is rendered for every distinct (name, declaration) pair on any surface. */
export interface FunctionRecord {
  /** The name a user sees on the surface. */
  name: string;
  /** Workspace directory of the declaring file (e.g. `functions`, `core`, `typed-function`). */
  package: string;
  /** First source directory under `<package>/src/` (e.g. `signal`, `typed`, `factories`). */
  category: string;
  /** Repo-relative declaring file, or `null` when the checker cannot tie the name to one. */
  sourceFile: string | null;
  kind: FunctionKind;
  /** The declaration name after following re-export aliases. */
  canonicalName: string;
  /** `canonicalName` when it differs from `name`, otherwise `null`. */
  aliasOf: string | null;
  /** Rendered call (or constructor) signatures; empty for constants and unresolved names. */
  signatures: string[];
  surfaces: Record<SurfaceName, boolean>;
  classification: Classification;
}

/** Number of runtime names on each surface. */
export interface SurfaceCounts {
  functionsExport: number;
  expressionScope: number;
  compatAll: number;
  /** Distinct names the built public entry points export. */
  packageRoot: number;
}

/** Record counts for one package and source category. */
export interface CategoryCount {
  package: string;
  category: string;
  total: number;
  byClassification: Record<Classification, number>;
}

/** Aggregate counts across the whole inventory. */
export interface InventorySummary {
  records: number;
  surfaces: SurfaceCounts;
  byClassification: Record<Classification, number>;
  byKind: Record<FunctionKind, number>;
  byPackage: Record<string, number>;
  byPackageAndCategory: CategoryCount[];
}

/** A surface name that re-exports a differently named declaration. */
export interface AliasRow {
  name: string;
  aliasOf: string;
  package: string;
  category: string;
  /**
   * Repo-relative declaring file of the canonical function, or `null` when the checker could
   * not tie the name to one. Two records can carry the same name and `aliasOf` while naming
   * different declarations (a package root and an internal barrel each re-export their own),
   * so a page matches an alias by declaration, not by name alone.
   */
  sourceFile: string | null;
  surfaces: SurfaceName[];
}

/** A name present on some surfaces but missing from an expected one. */
export interface GapRow {
  name: string;
  surfaces: SurfaceName[];
}

/** The complete inventory written to `docs/Architecture/function-inventory.json`. */
export interface FunctionInventory {
  schemaVersion: 1;
  note: string;
  summary: InventorySummary;
  aliases: AliasRow[];
  gaps: {
    /** Names in the expression scope or compat that are not functions-package exports. */
    notFunctionsExports: GapRow[];
    /** Functions-package exports absent from docs/reference/functions.md. */
    missingFromFunctionsReference: string[];
  };
  records: FunctionRecord[];
}

/** At most this many rendered signatures per record, so the committed JSON stays bounded. */
export const MAX_SIGNATURES = 8;

/** Maximum character length of any single rendered signature string. */
export const MAX_SIGNATURE_LENGTH = 240;

const CLASSIFICATIONS: Classification[] = ['function', 'alias', 'helper'];
const KINDS: FunctionKind[] = ['function', 'class', 'constant', 'type-guard'];
const SURFACES: CoreSurfaceName[] = ['functionsExport', 'expressionScope', 'compatAll'];
/** Every surface, in the order records are attached (the package roots last). */
const ALL_SURFACES: SurfaceName[] = [...SURFACES, 'packageRoot'];

/** Key of one public entry point in the per-entry resolution map. */
export function packageRootEntryKey(entry: PackageRootEntry): string {
  return `${entry.package}\u0000${entry.subpath ?? '.'}\u0000${entry.npmName}`;
}

/** Plain-data resolution extracted from a single `ts.Program` (holds no AST/checker refs). */
export interface PlainResolution {
  sourceFile: string;
  package: string;
  category: string;
  kind: FunctionKind;
  canonicalName: string;
  aliasOf: string | null;
  signatures: string[];
}

/**
 * Classify a record from its kind and alias. Pure so the rule is unit-tested.
 * A callable (including a type guard) is a `function`; a differently-named
 * re-export is an `alias`; everything else is a `helper`.
 */
export function classifyRecord(kind: FunctionKind, aliasOf: string | null): Classification {
  if (aliasOf !== null) return 'alias';
  if (kind === 'function' || kind === 'type-guard') return 'function';
  return 'helper';
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Fit a signature into the inventory while retaining complete return types. */
export function normalizeWhitespaceAndBound(text: string): string {
  const compact = text.replace(/\s+/g, ' ').trim();
  if (compact.length <= MAX_SIGNATURE_LENGTH) return compact;
  // Avoid losing a public overload to the longer, shared declaration path.
  // An async declaration likewise needs its complete Promise return type.
  if (/\):\s*Promise</.test(compact) || compact.includes('/dist/declarations/')) {
    const unqualified = compact.replace(/import\([^)]+\)\./g, '');
    if (unqualified.length <= MAX_SIGNATURE_LENGTH) return unqualified;
  }
  return `${compact.slice(0, MAX_SIGNATURE_LENGTH - 3)}...`;
}

/**
 * Parse the names in the generated export index of docs/reference/functions.md.
 * The index (between the BEGIN/END markers written by
 * tools/generate-functions-reference.mjs) lists every name in backticks, one per
 * line; prose backticks (`@danielsimonjr/mathts-functions`) are not identifiers and
 * are skipped.
 */
export function parseFunctionsReferenceNames(markdown: string): string[] {
  const begin = markdown.indexOf('<!-- BEGIN GENERATED EXPORT INDEX');
  const end = markdown.indexOf('<!-- END GENERATED EXPORT INDEX -->');
  const block = begin === -1 ? markdown : markdown.slice(begin, end === -1 ? undefined : end);
  const names = new Set<string>();
  for (const match of block.matchAll(/`([A-Za-z_$][\w$]*)`/g)) names.add(match[1]);
  return [...names].sort(compareText);
}

/** Gap lists: names a surface exposes but the functions package does not, and doc drift. */
export function computeGapLists(
  surfaces: Record<CoreSurfaceName, string[]>,
  functionsReferenceNames: string[]
): { notFunctionsExports: GapRow[]; missingFromFunctionsReference: string[] } {
  const functionsExports = new Set(surfaces.functionsExport);
  const docNames = new Set(functionsReferenceNames);
  const byName = new Map<string, SurfaceName[]>();
  for (const surface of ['expressionScope', 'compatAll'] as CoreSurfaceName[]) {
    for (const name of surfaces[surface]) {
      if (functionsExports.has(name)) continue;
      const list = byName.get(name) ?? [];
      if (!list.includes(surface)) list.push(surface);
      byName.set(name, list);
    }
  }
  const notFunctionsExports: GapRow[] = [...byName.keys()]
    .sort(compareText)
    .map((name) => ({ name, surfaces: byName.get(name)! }));
  const missingFromFunctionsReference = surfaces.functionsExport
    .filter((name) => !docNames.has(name))
    .sort(compareText);
  return { notFunctionsExports, missingFromFunctionsReference };
}

/** Render the human-readable inventory report (the caller adds the generated banner). */
export function renderFunctionInventoryMarkdown(inv: FunctionInventory): string {
  const { summary, aliases, gaps } = inv;
  const lines: string[] = [
    '# Function Inventory',
    '',
    'Every name a user can reach, with the declaration the TypeScript checker resolves it to.',
    'Surfaces: `functionsExport` (`@danielsimonjr/mathts-functions`), `expressionScope` (`sandboxedNamespace()`), `compatAll` (`create(all)`) and `packageRoot` (every public entry point docs/api/README.md lists).',
    '',
    'Classification: **function** = a callable whose surface name is its own declaration name; **alias** = a re-export of a differently named declaration (e.g. `amax` → `max`); **helper** = a class, a constant, or a name the checker cannot tie to a declaration.',
    '',
    '## Summary',
    '',
    '| Surface | Names |',
    '| --- | ---: |',
    `| functionsExport | ${summary.surfaces.functionsExport} |`,
    `| expressionScope | ${summary.surfaces.expressionScope} |`,
    `| compatAll | ${summary.surfaces.compatAll} |`,
    `| packageRoot | ${summary.surfaces.packageRoot} |`,
    `| **records** | **${summary.records}** |`,
    '',
    '## Counts by classification',
    '',
    '| Classification | Records |',
    '| --- | ---: |',
    ...CLASSIFICATIONS.map((c) => `| ${c} | ${summary.byClassification[c]} |`),
    '',
    '## Counts by kind',
    '',
    '| Kind | Records |',
    '| --- | ---: |',
    ...KINDS.map((k) => `| ${k} | ${summary.byKind[k]} |`),
    '',
    '## Counts by package and category',
    '',
    '| Package | Category | function | alias | helper | Total |',
    '| --- | --- | ---: | ---: | ---: | ---: |',
    ...summary.byPackageAndCategory.map(
      (row) =>
        `| ${row.package} | ${row.category} | ${row.byClassification.function} | ${row.byClassification.alias} | ${row.byClassification.helper} | ${row.total} |`
    ),
    '',
    '## Alias table',
    '',
  ];

  if (aliases.length === 0) {
    lines.push('_None._');
  } else {
    lines.push(
      '| Name | Alias of | Package | Category | Surfaces |',
      '| --- | --- | --- | --- | --- |',
      ...aliases.map(
        (row) =>
          `| \`${row.name}\` | \`${row.aliasOf}\` | ${row.package} | ${row.category} | ${row.surfaces.join(', ')} |`
      )
    );
  }

  lines.push(
    '',
    '## Gaps',
    '',
    '### Names in the expression scope or compat that are not functions exports',
    ''
  );
  if (gaps.notFunctionsExports.length === 0) {
    lines.push('_None._');
  } else {
    lines.push(
      '| Name | Surfaces |',
      '| --- | --- |',
      ...gaps.notFunctionsExports.map((row) => `| \`${row.name}\` | ${row.surfaces.join(', ')} |`)
    );
  }

  lines.push('', '### Functions exports missing from docs/reference/functions.md', '');
  if (gaps.missingFromFunctionsReference.length === 0) {
    lines.push('_None._');
  } else {
    for (const name of gaps.missingFromFunctionsReference) lines.push(`- \`${name}\``);
  }

  return `${lines.join('\n')}\n`;
}

// ---------------------------------------------------------------------------
// Path helpers
// ---------------------------------------------------------------------------

/** Workspace directory of a repo-relative source file (`packages/x` stays two segments). */
export function packageOfPath(rootDir: string, sourceFile: string): string {
  const rel =
    sourceFile.includes(':') || sourceFile.startsWith('/')
      ? relative(rootDir, sourceFile).replaceAll('\\', '/')
      : sourceFile.replaceAll('\\', '/');
  const parts = rel.split('/');
  return parts[0] === 'packages' ? parts.slice(0, 2).join('/') : parts[0];
}

function categoryOf(packageDir: string, sourceFile: string | null): string {
  if (!sourceFile) return '(unresolved)';
  const prefix = `${packageDir}/src/`;
  const rel = sourceFile.startsWith(prefix) ? sourceFile.slice(prefix.length) : sourceFile;
  const first = rel.split('/')[0];
  return first === rel ? '(root)' : first;
}

/**
 * Map a resolved declaration file path (which may be a prebuilt `<pkg>/dist/*.d.ts`)
 * back to its repo-relative `<pkg>/src/*.ts` source path when that file exists.
 * Returns `null` for paths outside the repository or under `node_modules/`.
 */
export function mapDeclarationPathToSource(rootDir: string, absFileName: string): string | null {
  const rel = relative(rootDir, absFileName).replaceAll('\\', '/');
  if (rel.startsWith('..') || rel.startsWith('node_modules/')) return null;
  // The functions host emits one declaration graph rooted at the monorepo
  // so its CAS subpath and legacy entry point share class identities.
  const hosted = /^functions\/dist\/declarations\/((?:cas|functions)\/src\/.+)\.d\.ts$/.exec(rel);
  if (hosted && existsSync(join(rootDir, hosted[1] + '.ts'))) return hosted[1] + '.ts';
  const distMatch = /^((?:packages\/)?[^/]+)\/dist\/(.+)\.d\.(ts|mts|cts)$/.exec(rel);
  if (distMatch) {
    const [, pkgDir, stem] = distMatch;
    for (const ext of ['.ts', '.tsx', '.mts', '.cts']) {
      const candidate = `${pkgDir}/src/${stem}${ext}`;
      if (existsSync(join(rootDir, candidate))) return candidate;
    }
  }
  return rel;
}

// ---------------------------------------------------------------------------
// Memory-bounded checker extraction (one Program per surface layer)
// ---------------------------------------------------------------------------

/**
 * Compiler options using standard bundler resolution against prebuilt `dist/*.d.ts`
 * (NO workspace-to-`src/` `paths` mapping, so each `ts.Program` stays small).
 */
function baseCompilerOptions(): ts.CompilerOptions {
  return {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    skipLibCheck: true,
    noEmit: true,
    strict: false,
    noImplicitAny: false,
    types: [] as never[],
  };
}

/** Follow an alias chain (`export { max as amax }`, re-export barrels) to the value symbol. */
function resolveAlias(checker: ts.TypeChecker, symbol: ts.Symbol): ts.Symbol | undefined {
  let s = symbol;
  for (let guard = 0; guard < 16 && s.flags & ts.SymbolFlags.Alias; guard++) {
    const next = checker.getAliasedSymbol(s);
    if (!next || next === s) break;
    s = next;
  }
  if (!(s.flags & ts.SymbolFlags.Value)) return undefined;
  return s;
}

function declarationOf(symbol: ts.Symbol): ts.Declaration | undefined {
  return symbol.valueDeclaration ?? symbol.declarations?.[0];
}

/** Names that represent huge/recursive container types where type-printing can explode. */
const SKIP_CHECKER_SIGNATURE_NAMES = new Set([
  'all',
  'chain',
  'create',
  'default',
  'factory_compatBridge',
  'shims',
]);

/** True if a symbol name is safe to expose as a canonical declaration name. */
function isPublicSymbolName(name: string): boolean {
  return name.length > 0 && name !== 'default' && name !== 'unknown' && !name.startsWith('__');
}

/** Is this type node a type predicate (`x is T`) or an assertion (`asserts x`)? */
function isPredicateNode(node: ts.TypeNode | undefined): boolean {
  return !!node && ts.isTypePredicateNode(node);
}

/** Format a function-like AST declaration header without invoking the type printer. */
function formatFunctionLikeAst(
  node:
    | ts.FunctionDeclaration
    | ts.MethodDeclaration
    | ts.MethodSignature
    | ts.ArrowFunction
    | ts.FunctionExpression
    | ts.CallSignatureDeclaration
    | ts.ConstructorDeclaration,
  sourceFile: ts.SourceFile,
  prefix = ''
): string {
  const typeParams =
    node.typeParameters && node.typeParameters.length > 0
      ? `<${node.typeParameters.map((tp) => tp.getText(sourceFile)).join(', ')}>`
      : '';
  const params = node.parameters.map((p) => p.getText(sourceFile)).join(', ');
  const ret =
    !ts.isConstructorDeclaration(node) && node.type ? `: ${node.type.getText(sourceFile)}` : '';
  return normalizeWhitespaceAndBound(`${prefix}${typeParams}(${params})${ret}`);
}

/** Extract callable/constructor signatures from declaration AST nodes (zero type expansion). */
function astSignaturesOf(symbol: ts.Symbol, kind: FunctionKind): string[] {
  const out: string[] = [];
  const declarations = symbol.declarations ?? [];
  for (const decl of declarations) {
    if (out.length >= MAX_SIGNATURES) break;
    const sf = decl.getSourceFile();
    if (kind === 'class') {
      if (ts.isClassDeclaration(decl) || ts.isClassExpression(decl)) {
        for (const member of decl.members) {
          if (out.length >= MAX_SIGNATURES) break;
          if (ts.isConstructorDeclaration(member)) {
            out.push(formatFunctionLikeAst(member, sf, 'new '));
          }
        }
      }
      continue;
    }
    if (
      ts.isFunctionDeclaration(decl) ||
      ts.isMethodDeclaration(decl) ||
      ts.isMethodSignature(decl)
    ) {
      out.push(formatFunctionLikeAst(decl, sf));
    } else if (ts.isArrowFunction(decl) || ts.isFunctionExpression(decl)) {
      out.push(formatFunctionLikeAst(decl, sf));
    } else if (ts.isVariableDeclaration(decl)) {
      if (
        decl.initializer &&
        (ts.isArrowFunction(decl.initializer) || ts.isFunctionExpression(decl.initializer))
      ) {
        out.push(formatFunctionLikeAst(decl.initializer, sf));
      } else if (decl.type && ts.isFunctionTypeNode(decl.type)) {
        out.push(normalizeWhitespaceAndBound(decl.type.getText(sf)));
      }
    }
  }
  return out;
}

/** Determine the kind of a symbol/declaration without triggering heavy type expansion. */
function kindOfDeclaration(
  checker: ts.TypeChecker,
  symbol: ts.Symbol,
  declaration: ts.Declaration,
  surfaceName: string
): FunctionKind {
  const declarations = symbol.declarations ?? [declaration];
  for (const decl of declarations) {
    if (
      ts.isFunctionDeclaration(decl) ||
      ts.isMethodDeclaration(decl) ||
      ts.isMethodSignature(decl)
    ) {
      if (isPredicateNode(decl.type)) return 'type-guard';
    } else if (ts.isArrowFunction(decl) || ts.isFunctionExpression(decl)) {
      if (isPredicateNode(decl.type)) return 'type-guard';
    } else if (ts.isVariableDeclaration(decl)) {
      if (
        decl.initializer &&
        (ts.isArrowFunction(decl.initializer) || ts.isFunctionExpression(decl.initializer)) &&
        isPredicateNode(decl.initializer.type)
      ) {
        return 'type-guard';
      }
      if (decl.type && ts.isFunctionTypeNode(decl.type) && isPredicateNode(decl.type.type)) {
        return 'type-guard';
      }
    }
  }
  if (
    ts.isFunctionDeclaration(declaration) ||
    ts.isMethodDeclaration(declaration) ||
    ts.isMethodSignature(declaration) ||
    ts.isArrowFunction(declaration) ||
    ts.isFunctionExpression(declaration) ||
    ts.isConstructorDeclaration(declaration)
  ) {
    return 'function';
  }
  if (ts.isClassDeclaration(declaration) || ts.isClassExpression(declaration)) return 'class';
  if (ts.isVariableDeclaration(declaration)) {
    if (
      declaration.initializer &&
      (ts.isArrowFunction(declaration.initializer) ||
        ts.isFunctionExpression(declaration.initializer))
    ) {
      return 'function';
    }
    if (declaration.type && ts.isFunctionTypeNode(declaration.type)) {
      return 'function';
    }
  }
  if (ts.isEnumDeclaration(declaration)) return 'constant';
  if (SKIP_CHECKER_SIGNATURE_NAMES.has(surfaceName)) return 'constant';
  // Fall back to checker only when syntax alone cannot decide (e.g. typed-function const).
  const type = checker.getTypeOfSymbol(symbol);
  if (type) {
    if (checker.getSignaturesOfType(type, ts.SignatureKind.Call).length > 0) return 'function';
    if (checker.getSignaturesOfType(type, ts.SignatureKind.Construct).length > 0) return 'class';
  }
  return 'constant';
}

/**
 * Render signatures of a symbol: AST headers first (fast, zero recursive expansion),
 * falling back to `checker.signatureToString` with `TypeFormatFlags.None` and a hard cap.
 */
function signaturesOf(
  checker: ts.TypeChecker,
  symbol: ts.Symbol,
  declaration: ts.Declaration,
  kind: FunctionKind,
  surfaceName: string
): string[] {
  if (kind === 'constant') return [];
  const fromAst = astSignaturesOf(symbol, kind);
  if (fromAst.length > 0) return fromAst;
  if (SKIP_CHECKER_SIGNATURE_NAMES.has(surfaceName)) return [];
  const type = checker.getTypeOfSymbol(symbol);
  if (!type) return [];
  const signatureKind = kind === 'class' ? ts.SignatureKind.Construct : ts.SignatureKind.Call;
  const signatures = checker.getSignaturesOfType(type, signatureKind);
  if (signatures.length === 0) return [];
  return signatures.slice(0, MAX_SIGNATURES).map((signature) => {
    const text = checker.signatureToString(signature, declaration, ts.TypeFormatFlags.None);
    const rendered = signatureKind === ts.SignatureKind.Construct ? `new ${text}` : text;
    return normalizeWhitespaceAndBound(rendered);
  });
}

/** Convert a resolved TypeScript symbol into a plain, AST-free record fragment. */
function toPlainResolution(
  rootDir: string,
  checker: ts.TypeChecker,
  surfaceName: string,
  symbol: ts.Symbol
): PlainResolution | undefined {
  const declaration = declarationOf(symbol);
  if (!declaration) return undefined;
  const absFile = declaration.getSourceFile().fileName;
  const sourceFile = mapDeclarationPathToSource(rootDir, absFile);
  if (!sourceFile) return undefined;
  const packageDir = packageOfPath(rootDir, sourceFile);
  const category = categoryOf(packageDir, sourceFile);
  const kind = kindOfDeclaration(checker, symbol, declaration, surfaceName);
  const canonicalName = isPublicSymbolName(symbol.name) ? symbol.name : surfaceName;
  const aliasOf = canonicalName !== surfaceName ? canonicalName : null;
  const signatures = signaturesOf(checker, symbol, declaration, kind, surfaceName);
  return {
    sourceFile,
    package: packageDir,
    category,
    kind,
    canonicalName,
    aliasOf,
    signatures,
  };
}

/** Build `name → resolved symbol` for every value export of a module. */
function exportMap(
  program: ts.Program,
  checker: ts.TypeChecker,
  fileName: string
): Map<string, ts.Symbol> {
  const map = new Map<string, ts.Symbol>();
  const sourceFile = program.getSourceFile(fileName);
  if (!sourceFile) return map;
  const moduleSymbol =
    checker.getSymbolAtLocation(sourceFile) ??
    // A module's symbol is an internal SourceFile field the public API does not type.
    (Reflect.get(sourceFile, 'symbol') as ts.Symbol | undefined);
  if (!moduleSymbol) return map;
  for (const symbol of checker.getExportsOfModule(moduleSymbol)) {
    if (symbol.name === 'default') continue;
    const resolved = resolveAlias(checker, symbol);
    if (resolved) map.set(symbol.name, resolved);
  }
  return map;
}

function propertySymbol(
  checker: ts.TypeChecker,
  prop: ts.ObjectLiteralElementLike
): ts.Symbol | undefined {
  if (!prop.name) return undefined;
  if (ts.isShorthandPropertyAssignment(prop)) {
    return checker.getShorthandAssignmentValueSymbol(prop);
  }
  if (ts.isPropertyAssignment(prop)) return checker.getSymbolAtLocation(prop.initializer);
  return undefined;
}

/** Collect `name → symbol` for the properties of a named object-literal const. */
function objectLiteralMap(
  program: ts.Program,
  checker: ts.TypeChecker,
  fileName: string,
  constName: string
): Map<string, ts.Symbol> {
  const map = new Map<string, ts.Symbol>();
  const sourceFile = program.getSourceFile(fileName);
  if (!sourceFile) return map;
  const visit = (node: ts.Node): void => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === constName &&
      node.initializer &&
      ts.isObjectLiteralExpression(node.initializer)
    ) {
      for (const prop of node.initializer.properties) {
        const name =
          prop.name && ts.isIdentifier(prop.name) ? prop.name.text : prop.name?.getText();
        if (!name) continue;
        const symbol = propertySymbol(checker, prop);
        const resolved = symbol ? resolveAlias(checker, symbol) : undefined;
        if (resolved) map.set(name, resolved);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return map;
}

/** Collect `name → symbol` for the named import specifiers of a file. */
function importMap(
  program: ts.Program,
  checker: ts.TypeChecker,
  fileName: string
): Map<string, ts.Symbol> {
  const map = new Map<string, ts.Symbol>();
  const sourceFile = program.getSourceFile(fileName);
  if (!sourceFile) return map;
  const visit = (node: ts.Node): void => {
    if (
      ts.isImportDeclaration(node) &&
      node.importClause?.namedBindings &&
      ts.isNamedImports(node.importClause.namedBindings)
    ) {
      for (const element of node.importClause.namedBindings.elements) {
        const symbol = checker.getSymbolAtLocation(element.name);
        const resolved = symbol ? resolveAlias(checker, symbol) : undefined;
        if (resolved) map.set(element.name.text, resolved);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(sourceFile);
  return map;
}

/**
 * Create a single isolated `ts.Program`, extract plain resolutions for any needed
 * names in the requested surfaces, and let the `Program` / `TypeChecker` go out of
 * scope immediately when this function returns.
 */
function resolveLayer(
  rootDir: string,
  entryRel: string,
  extractMaps: (
    program: ts.Program,
    checker: ts.TypeChecker,
    absEntry: string
  ) => Array<Map<string, ts.Symbol>>,
  targets: Array<{ surface: SurfaceName; names: string[]; out: Map<string, PlainResolution> }>
): void {
  const needsAny = targets.some((t) => t.names.some((name) => !t.out.has(name)));
  if (!needsAny) return;
  const absEntry = join(rootDir, entryRel);
  if (!existsSync(absEntry)) return;

  const program = ts.createProgram({
    rootNames: [absEntry],
    options: baseCompilerOptions(),
  });
  const checker = program.getTypeChecker();
  const maps = extractMaps(program, checker, absEntry);

  for (const target of targets) {
    for (const name of target.names) {
      if (target.out.has(name)) continue;
      for (const map of maps) {
        const symbol = map.get(name);
        if (!symbol) continue;
        const plain = toPlainResolution(rootDir, checker, name, symbol);
        if (plain) {
          target.out.set(name, plain);
          break;
        }
      }
    }
  }
}

/**
 * Resolve every name on every surface by walking small, sequential `ts.Program`s
 * in surface-priority order. Only plain-data maps survive between layers.
 */
function resolveAllSurfaces(
  rootDir: string,
  surfaces: Record<SurfaceName, string[]>
): Record<SurfaceName, Map<string, PlainResolution>> {
  const resolved: Record<SurfaceName, Map<string, PlainResolution>> = {
    functionsExport: new Map(),
    expressionScope: new Map(),
    compatAll: new Map(),
  };

  // Expression scope layers (specific bindings first).
  resolveLayer(
    rootDir,
    'functions/src/support/evaluate.ts',
    (program, checker, entry) => [
      importMap(program, checker, entry),
      objectLiteralMap(program, checker, entry, 'evaluateConstantsAndOverrides'),
    ],
    [{ surface: 'expressionScope', names: surfaces.expressionScope, out: resolved.expressionScope }]
  );

  resolveLayer(
    rootDir,
    'arithmetic/src/factory-scope/scope.ts',
    (program, checker, entry) => [objectLiteralMap(program, checker, entry, 'factoryScope')],
    [{ surface: 'expressionScope', names: surfaces.expressionScope, out: resolved.expressionScope }]
  );

  resolveLayer(
    rootDir,
    'functions/src/factories/index.ts',
    (program, checker, entry) => [exportMap(program, checker, entry)],
    [{ surface: 'expressionScope', names: surfaces.expressionScope, out: resolved.expressionScope }]
  );

  resolveLayer(
    rootDir,
    'functions/src/typed/expression-eval-barrel.ts',
    (program, checker, entry) => [exportMap(program, checker, entry)],
    [{ surface: 'expressionScope', names: surfaces.expressionScope, out: resolved.expressionScope }]
  );

  resolveLayer(
    rootDir,
    'functions/src/factories/transform-registry.ts',
    (program, checker, entry) => [exportMap(program, checker, entry)],
    [{ surface: 'expressionScope', names: surfaces.expressionScope, out: resolved.expressionScope }]
  );

  // Compat layers (instance symbols before top-level compat exports).
  resolveLayer(
    rootDir,
    'compat/src/instance/instance-symbols.ts',
    (program, checker, entry) => [objectLiteralMap(program, checker, entry, 'instanceSymbols')],
    [{ surface: 'compatAll', names: surfaces.compatAll, out: resolved.compatAll }]
  );

  resolveLayer(
    rootDir,
    'compat/src/index.ts',
    (program, checker, entry) => [exportMap(program, checker, entry)],
    [{ surface: 'compatAll', names: surfaces.compatAll, out: resolved.compatAll }]
  );

  // Functions barrel: primary source for `functionsExport`, and fallback for both other surfaces.
  resolveLayer(
    rootDir,
    'functions/src/index.ts',
    (program, checker, entry) => [exportMap(program, checker, entry)],
    [
      {
        surface: 'functionsExport',
        names: surfaces.functionsExport,
        out: resolved.functionsExport,
      },
      {
        surface: 'expressionScope',
        names: surfaces.expressionScope,
        out: resolved.expressionScope,
      },
      { surface: 'compatAll', names: surfaces.compatAll, out: resolved.compatAll },
    ]
  );

  return resolved;
}

/**
 * Resolve the exports of every public entry point, one `ts.Program` per entry, reading the
 * entry's own declaration file. A package root re-exports across package boundaries, so
 * each program is rooted at that entry alone; the maps stay keyed per entry because one
 * name can name a different declaration in two packages.
 */
function resolvePackageRoots(
  rootDir: string,
  entries: PackageRootEntry[]
): Map<string, Map<string, PlainResolution>> {
  const out = new Map<string, Map<string, PlainResolution>>();
  for (const entry of entries) {
    if (!entry.declarationFile) continue;
    const byName = new Map<string, PlainResolution>();
    resolveLayer(
      rootDir,
      entry.declarationFile,
      (program, checker, absEntry) => [exportMap(program, checker, absEntry)],
      [{ surface: 'packageRoot', names: entry.names, out: byName }]
    );
    out.set(packageRootEntryKey(entry), byName);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Assembly
// ---------------------------------------------------------------------------

/** The runtime names collected from each surface before records are assembled. */
export interface SurfaceSets {
  functionsExport: string[];
  expressionScope: string[];
  compatAll: string[];
  /** One item per public entry point that docs/api/README.md lists. */
  packageRoot: PackageRootEntry[];
  /** `typeof` of each runtime value, for names the checker cannot resolve. */
  runtimeTypes: Map<string, string>;
  source: string;
}

/** The fields this module reads from one row of tools/generate-public-api-index.mjs. */
interface ResolvedPublicEntryPoint {
  npmName: string;
  base: string;
  subpath: string | null;
  packageDir: string;
  entryFile: string | null;
  method: string;
  names: string[];
  values: Record<string, unknown>;
}

/** A repo-relative spelling of a path that may be absolute. */
function relativeTo(rootDir: string, file: string): string {
  return relative(rootDir, file).replaceAll('\\', '/');
}

/**
 * The source file of one public entry point: the source counterpart of the built entry
 * (`dist/index.js` → `src/index.ts`, `dist/native.js` → `src/native.ts`), or the package's
 * `src/index.ts`. Returns `null` when neither exists.
 */
function sourceEntryFile(
  rootDir: string,
  packageDir: string,
  builtEntry: string | null
): string | null {
  const dir = packageDir.replaceAll('\\', '/');
  const candidates: string[] = [];
  const stem = builtEntry
    ? builtEntry
        .replace(/^.*\/(?:dist|build)\//, '')
        .replace(/\.[cm]?js$/, '')
        .replace(/\.d\.[cm]?ts$/, '')
    : '';
  if (stem) candidates.push(`${dir}/src/${stem}.ts`);
  candidates.push(`${dir}/src/index.ts`);
  for (const candidate of candidates) {
    if (existsSync(join(rootDir, candidate))) return candidate;
  }
  return null;
}

/** The repo-relative `.d.ts` of a package's `.` entry, read from its manifest exports map. */
function rootDeclarationFile(rootDir: string, packageDir: string): string {
  const manifestPath = join(rootDir, packageDir, 'package.json');
  if (!existsSync(manifestPath)) return '';
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
    exports?: Record<string, string | Record<string, string>>;
  };
  const mapping = manifest.exports?.['.'];
  const target = typeof mapping === 'string' ? mapping : (mapping?.import ?? mapping?.default);
  if (!target) return '';
  return `${packageDir.replaceAll('\\', '/')}/${target.replace(/^\.\//, '').replace(/\.js$/, '.d.ts')}`;
}

/**
 * The declaration file an entry point's names are read from.
 *
 * A built declaration under a `dist/` directory is read directly: the checker resolves every
 * symbol into that tree, and `mapDeclarationPathToSource` reports the matching `src/*.ts`
 * file. Any other build layout (the wasm package emits one bundled `build/mathts.d.ts`) maps
 * nothing back, so such an entry is read from its source entry instead — otherwise every
 * record of that package would name a build artifact as its source file.
 *
 * An entry whose built module the host cannot run (the worker-pool script, a row indexed
 * from its docs page against the base package namespace) is read from the base package's
 * source entry, which is the namespace its names came from.
 */
function declarationFileFor(rootDir: string, point: ResolvedPublicEntryPoint): string | null {
  const importable = point.method === 'import' && point.entryFile ? point.entryFile : null;
  const builtDts = importable ? relativeTo(rootDir, importable).replace(/\.js$/, '.d.ts') : '';
  const builtDtsUsable = /\/dist\//.test(builtDts) && existsSync(join(rootDir, builtDts));
  if (builtDtsUsable) return builtDts;

  const source = sourceEntryFile(
    rootDir,
    point.packageDir,
    importable ? relativeTo(rootDir, importable) : null
  );
  if (source) return source;

  const rootDts = rootDeclarationFile(rootDir, point.packageDir);
  if (rootDts && !rootDts.startsWith('..') && existsSync(join(rootDir, rootDts))) return rootDts;
  return null;
}

/**
 * Read the public entry points that docs/api/README.md lists, with the declaration file the
 * checker reads for each. The names are the built module's own exports, so the inventory and
 * docs/api/API.md cannot disagree about what a package root exposes.
 */
async function loadPackageRootEntries(rootDir: string): Promise<{
  entries: PackageRootEntry[];
  runtimeTypes: Map<string, string>;
}> {
  const points = (await resolvePublicEntryPoints()) as ResolvedPublicEntryPoint[];
  const runtimeTypes = new Map<string, string>();
  const entries = points.map((point) => {
    for (const name of point.names) {
      if (!runtimeTypes.has(name)) runtimeTypes.set(name, typeof point.values[name]);
    }
    return {
      npmName: point.npmName,
      subpath: point.subpath,
      package: point.packageDir.replaceAll('\\', '/'),
      declarationFile: declarationFileFor(rootDir, point),
      names: point.names,
    };
  });
  return { entries, runtimeTypes };
}

/**
 * Read the three original surfaces from the built packages and the source evaluator, and
 * the package-root surface from the public entry points docs/api/README.md lists.
 * Runtime, not static: `sandboxedNamespace()` merges live layers and filters by
 * value (async guards, denied functions, unit names), which no source read can
 * reproduce faithfully.
 */
export async function loadSurfaceNames(rootDir: string): Promise<SurfaceSets> {
  const built = [
    'functions/dist/index.js',
    'compat/dist/index.js',
    'functions/src/support/evaluate.ts',
  ];
  for (const rel of built) {
    if (!existsSync(join(rootDir, rel))) {
      throw new Error(
        `function inventory: ${rel} is missing. The inventory reads the runtime ` +
          'surfaces from the built packages; run `bun run build` first.'
      );
    }
  }
  // The built bundles read a build-time `__PKG_VERSION__` global; supply a placeholder.
  if (typeof Reflect.get(globalThis, '__PKG_VERSION__') !== 'string') {
    Reflect.set(globalThis, '__PKG_VERSION__', '0.0.0-source');
  }
  const functionsModule = (await import('@danielsimonjr/mathts-functions')) as Record<
    string,
    unknown
  >;
  const compatModule = (await import('@danielsimonjr/mathts-compat')) as {
    create: (all: unknown) => Record<string, unknown>;
    all: unknown;
  };
  const instance = compatModule.create(compatModule.all);
  const evaluateUrl = pathToFileURL(join(rootDir, 'functions/src/support/evaluate.ts')).href;
  const evaluateModule = (await import(evaluateUrl)) as {
    sandboxedNamespace: () => Record<string, unknown>;
  };
  const scope = evaluateModule.sandboxedNamespace();

  const runtimeTypes = new Map<string, string>();
  for (const [container, keys] of [
    [functionsModule, Object.keys(functionsModule)],
    [instance, Object.keys(instance)],
    [scope, Object.keys(scope)],
  ] as Array<[Record<string, unknown>, string[]]>) {
    for (const key of keys) {
      if (!runtimeTypes.has(key)) runtimeTypes.set(key, typeof container[key]);
    }
  }
  const packageRoots = await loadPackageRootEntries(rootDir);
  for (const [key, value] of packageRoots.runtimeTypes) {
    if (!runtimeTypes.has(key)) runtimeTypes.set(key, value);
  }
  return {
    functionsExport: Object.keys(functionsModule),
    expressionScope: Object.keys(scope),
    compatAll: Object.keys(instance),
    packageRoot: packageRoots.entries,
    runtimeTypes,
    source: 'runtime',
  };
}

/**
 * Assemble records from runtime surfaces and plain-data checker resolutions.
 *
 * `packageRootResolved` holds one name-keyed map per public entry point (keyed by
 * {@link packageRootEntryKey}): the same name exported by two packages resolves to two different
 * declarations, so a single surface-wide map would attribute both to the first package.
 */
export function assembleInventoryRecords(
  surfaces: SurfaceSets,
  resolved: Record<CoreSurfaceName, Map<string, PlainResolution>>,
  packageRootResolved: Map<string, Map<string, PlainResolution>> = new Map()
): FunctionRecord[] {
  // Keyed by (name, sourceFile, canonicalName): one declaration exported under two names
  // (`max` and `amax`) is two records, while the same name on several surfaces pointing
  // to the same declaration is one.
  const byKey = new Map<string, FunctionRecord>();
  const unresolved = new Map<string, FunctionRecord>();
  const resolvedNames = new Set<string>();

  const attach = (name: string, surface: SurfaceName, plain: PlainResolution | undefined): void => {
    if (!plain) {
      const existing = unresolved.get(name);
      if (existing) {
        existing.surfaces[surface] = true;
        return;
      }
      if (resolvedNames.has(name)) return;
      const kind: FunctionKind =
        surfaces.runtimeTypes.get(name) === 'function' ? 'function' : 'constant';
      const entry: FunctionRecord = {
        name,
        package: '(unresolved)',
        category: '(unresolved)',
        sourceFile: null,
        kind,
        canonicalName: name,
        aliasOf: null,
        signatures: [],
        surfaces: {
          functionsExport: false,
          expressionScope: false,
          compatAll: false,
          packageRoot: false,
        },
        classification: classifyRecord(kind, null),
      };
      entry.surfaces[surface] = true;
      unresolved.set(name, entry);
      return;
    }

    resolvedNames.add(name);
    const key = `${name}\u0000${plain.sourceFile}\u0000${plain.canonicalName}`;
    let record = byKey.get(key);
    if (!record) {
      record = {
        name,
        package: plain.package,
        category: plain.category,
        sourceFile: plain.sourceFile,
        kind: plain.kind,
        canonicalName: plain.canonicalName,
        aliasOf: plain.aliasOf,
        signatures: plain.signatures,
        surfaces: {
          functionsExport: false,
          expressionScope: false,
          compatAll: false,
          packageRoot: false,
        },
        classification: classifyRecord(plain.kind, plain.aliasOf),
      };
      byKey.set(key, record);
    }
    record.surfaces[surface] = true;
  };

  for (const surface of SURFACES) {
    for (const name of surfaces[surface]) {
      attach(name, surface, resolved[surface].get(name));
    }
  }
  for (const entry of surfaces.packageRoot) {
    const byName = packageRootResolved.get(packageRootEntryKey(entry));
    for (const name of entry.names) {
      attach(name, 'packageRoot', byName?.get(name));
    }
  }

  const records: FunctionRecord[] = [...byKey.values(), ...unresolved.values()];
  records.sort((a, b) => compareText(a.name, b.name) || compareText(a.package, b.package));
  return records;
}

/** Summarise the records for the report. */
export function summarizeInventory(
  surfaces: SurfaceCounts,
  records: FunctionRecord[]
): InventorySummary {
  const byClassification: Record<Classification, number> = { function: 0, alias: 0, helper: 0 };
  const byKind: Record<FunctionKind, number> = {
    function: 0,
    class: 0,
    constant: 0,
    'type-guard': 0,
  };
  const byPackage: Record<string, number> = {};
  const categoryMap = new Map<string, CategoryCount>();
  for (const record of records) {
    byClassification[record.classification]++;
    byKind[record.kind]++;
    byPackage[record.package] = (byPackage[record.package] ?? 0) + 1;
    const key = `${record.package}\u0000${record.category}`;
    let row = categoryMap.get(key);
    if (!row) {
      row = {
        package: record.package,
        category: record.category,
        total: 0,
        byClassification: { function: 0, alias: 0, helper: 0 },
      };
      categoryMap.set(key, row);
    }
    row.total++;
    row.byClassification[record.classification]++;
  }
  const byPackageAndCategory = [...categoryMap.values()].sort(
    (a, b) => compareText(a.package, b.package) || compareText(a.category, b.category)
  );
  return {
    records: records.length,
    surfaces,
    byClassification,
    byKind,
    byPackage: Object.fromEntries(Object.entries(byPackage).sort(([a], [b]) => compareText(a, b))),
    byPackageAndCategory,
  };
}

/** Build the full inventory: runtime surfaces + memory-bounded checker records + gaps. */
export async function buildFunctionInventory(rootDir: string): Promise<FunctionInventory> {
  const surfaces = await loadSurfaceNames(rootDir);
  const surfaceNames: Record<SurfaceName, string[]> = {
    functionsExport: surfaces.functionsExport,
    expressionScope: surfaces.expressionScope,
    compatAll: surfaces.compatAll,
  };
  const resolved = resolveAllSurfaces(rootDir, surfaceNames);
  const packageRootResolved = resolvePackageRoots(rootDir, surfaces.packageRoot);
  const records = assembleInventoryRecords(surfaces, resolved, packageRootResolved);

  const referencePath = join(rootDir, 'docs/reference/functions.md');
  const referenceNames = existsSync(referencePath)
    ? parseFunctionsReferenceNames(readFileSync(referencePath, 'utf8'))
    : [];
  const gaps = computeGapLists(surfaceNames, referenceNames);

  const aliases: AliasRow[] = records
    .filter((record) => record.aliasOf !== null)
    .map((record) => ({
      name: record.name,
      aliasOf: record.aliasOf!,
      package: record.package,
      category: record.category,
      sourceFile: record.sourceFile,
      surfaces: ALL_SURFACES.filter((s) => record.surfaces[s]),
    }))
    .sort((a, b) => compareText(a.name, b.name) || compareText(a.aliasOf, b.aliasOf));

  const packageRootNames = new Set<string>();
  for (const entry of surfaces.packageRoot) {
    for (const name of entry.names) packageRootNames.add(name);
  }

  return {
    schemaVersion: 1,
    note:
      'One record per (name, sourceFile, canonicalName) on any user surface. signatures holds ' +
      `at most ${MAX_SIGNATURES} rendered call/constructor signatures (each capped at ` +
      `${MAX_SIGNATURE_LENGTH} chars); a constant has none. sourceFile is null when the ` +
      'checker cannot tie a name to a declaration (the kind then comes from runtime typeof). ' +
      'surfaces.packageRoot is true when a public entry point that docs/api/README.md lists ' +
      'exports the name. Classification: function = a callable whose surface name is its own ' +
      'declaration name; alias = a re-export of a differently named declaration; helper = a ' +
      'class, constant or unresolved name.',
    summary: summarizeInventory(
      {
        functionsExport: surfaces.functionsExport.length,
        expressionScope: surfaces.expressionScope.length,
        compatAll: surfaces.compatAll.length,
        packageRoot: packageRootNames.size,
      },
      records
    ),
    aliases,
    gaps,
    records,
  };
}
