#!/usr/bin/env node
/**
 * Generate (and CI-check) the public API index: every export a user can import from the
 * public packages, plus the site page that renders the same data.
 *
 *   node tools/generate-public-api-index.mjs            # (re)write docs/api/API.md and docs/reference/exports/
 *   node tools/generate-public-api-index.mjs --check    # fail on stale index or export sources (CI)
 *   node tools/generate-public-api-index.mjs --out=site [--html-only]
 *                                                       # also/only write <out>/API.html (site build)
 *
 * The index covers the public workspace packages in docs/api/README.md and the
 * documented worker-pool subpath of parallel. Each surface's export list is the runtime namespace
 * of its built entry:
 *
 * - a package row imports the `.` entry;
 * - a subpath row imports the subpath entry; when that entry cannot run on the host (the
 *   `./worker` bundle runs only as a worker script), the row falls back to the names its
 *   docs page documents, intersected with the base package's `.` namespace.
 *
 * Excluded from the index, each with a counted reason:
 *
 * - `create*` dependency-injection factories of the factory-injected (mathjs-style)
 *   path. The user-facing constructors named in {@link CREATE_FACTORY_KEEP} are kept;
 * - exports that only an internal surface (`./internal` or similar) exposes — the guard
 *   {@link assertExportableSubpath} refuses to index one;
 * - the ESM `default` re-exports;
 * - `typed<Capital>` namespace aggregates (namespace objects whose members are already
 *   listed as individual exports).
 *
 * The Markdown and HTML indexes link each export to the same reference page.
 * Exports without matching function pages get dedicated local pages. A name's
 * category, kind and first signature come from the committed inventory
 * (docs/Architecture/function-inventory.json) when it holds the name, otherwise from the
 * runtime value.
 *
 * The Markdown output is formatted with the repository Prettier configuration, so the
 * committed file is `format:check`-clean and `--check` is a byte-equal comparison.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { fileURLToPath } from 'node:url';
import { DEFAULT_REF, DEFAULT_REPO_FILE, packageLink, repositoryUrl } from './site-config.mjs';
import {
  exportPagePath,
  exportSourcePath,
  exportSources,
  exportUsage,
  surfaceSlug,
} from './site-export-pages.mjs';
import {
  PLOT_PACKAGE_ROOT_PAGED_CATEGORIES,
  bucketFunctions,
  MAX_DIRECT_FILES,
  simplifyType,
} from './function-pages/generate-function-pages.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '..');

/** Default repository-relative paths, each overridable by the CLI flag of the same stem. */
const DEFAULT_API_DIR = 'docs/api';
const DEFAULT_PAGES_ROOT = 'docs/reference/functions';
const DEFAULT_INVENTORY = 'docs/Architecture/function-inventory.json';

/** The npm package name of a row or manifest, without any subpath. */
function baseNameOf(name) {
  const m = name.match(/^(@[^/]+\/[^/]+)/);
  return m ? m[1] : name;
}

/**
 * `create*` exports that are genuine user-facing constructors or builders, documented as
 * public API, and never receive an injected dependency scope. Key: the workspace directory
 * basename; value: the exported names to keep. Every other name matching /^create[A-Z]/ is
 * a factory-injection factory of the mathjs-style path and is excluded.
 */
export const CREATE_FACTORY_KEEP = {
  core: [
    'create', // the factory-substrate factory runner: create(factories, scope)
    'createFactory', // documented factory-scope creator (factory pattern, repo CLAUDE.md)
    'createIndexError', // plain constructor: (index, min?, max?)
    'createMathTSTyped', // documented typed-function builder (repo CLAUDE.md, core docs)
    'createRangeClass', // documented companion of the `Range` model (docs/api/core.md)
    'createSeededRng', // documented RNG constructor with a usage example (docs/api/core.md)
    'createSeededRngFromState', // the state-rehydrate companion of createSeededRng
    'createTypedFunction', // isolated typed-function builder, the `core` shape of typed's create
  ],
  matrix: [
    // Backend constructors taking options objects, not injected dependency scopes.
    'createBackendManager',
    'createGPUMatrixBackend',
    'createParallelBackend',
    'createSyncManager',
    'createWASMBackend',
  ],
  parallel: [
    // User-facing zero-copy helpers (documented in docs/api/parallel-workerpool.md).
    'createSharedBuffer',
    'createSharedFloat64Array',
  ],
  workbook: ['createExecutor'], // documented convenience constructor (docs/api/workbook.md)
  plot: ['createMesh', 'createSpace'], // documented mesh/space builders (docs/api/plot.md)
  evaluator: ['createEvaluate'], // documented standalone-evaluator builder (docs/api/evaluator.md)
  'typed-function': [
    'create', // isolated dispatcher instance (documented in the package header)
    // Type-system helpers documented as public API (docs/Architecture/API.md).
    'createRobustSubtypeTest',
    'createRobustTypeDef',
    'createRobustTypeTest',
    'createSafeConversion',
    'createSafeConversionDef',
    'createSymbolTypeDef',
    'createSymbolTypeTest',
  ],
  compat: ['create'], // the create(all) constructor of the mathjs compatibility surface
};

/** The pseudo-category of a package's top-level exports that no inventory record claims. */
export const ROOT_CATEGORY = '(root)';

/** Parse the Packages table of docs/api/README.md into indexable rows. */
export function parseApiReadmeRows(text) {
  const rows = [];
  for (const line of text.split('\n')) {
    const t = line.trim();
    if (!t.startsWith('|') || /^[\s:|-]+$/.test(t)) continue;
    const cells = t
      .replace(/^\||\|$/g, '')
      .split(/(?<!\\)\|/)
      .map((c) => c.trim());
    const nameMatch = cells[0]?.match(/`([^`]+)`/);
    if (!nameMatch) continue;
    const name = nameMatch[1];
    if (!name.startsWith('@')) continue;
    const docMatch = cells[2]?.match(/\]\(([^)]+)\)/);
    const note = cells[0]
      .replace(nameMatch[0], '')
      .replace(/^[\s(]+|[\s)]+$/g, '')
      .trim();
    const row = {
      name,
      note,
      docPage: docMatch ? docMatch[1].replace(/^\.\//, '') : null,
      description: (cells[1] ?? '').trim(),
    };
    if (/^@[^/]+\/[^/]+\/[^/]+$/.test(name)) row.nameIsSubpath = true;
    rows.push(row);
  }
  return rows;
}

/**
 * Resolve a row to its import target. `subpathByNote` is the note→exports-key lookup the
 * caller builds from the manifests (one place, driven by package.json).
 */
export function resolveRowSpecifier(name, note, subpathByNote) {
  const split = name.match(/^(@[^/]+\/[^/]+)\/(.+)$/);
  if (split) {
    return { base: split[1], subpath: assertExportableSubpath(`./${split[2]}`) };
  }
  if (note) {
    const subpath = subpathByNote?.(name, note);
    if (subpath) return { base: name, subpath: assertExportableSubpath(subpath) };
  }
  return { base: baseNameOf(name), subpath: null };
}

/** Refuse to index an internal surface; `./package.json` and other non-code keys too. */
export function assertExportableSubpath(subpath) {
  if (/internal/.test(subpath) || subpath === './package.json') {
    throw new Error(`api index: subpath "${subpath}" is internal and never indexable`);
  }
  return subpath;
}

/**
 * Is this name a `create*` dependency-injection factory on the given package (excluded),
 * or a kept user-facing constructor? `pkgKey` is the workspace directory basename.
 */
export function isCreateFactory(pkgKey, name) {
  if (!/^create[A-Z]/.test(name)) return false;
  if (name === 'create') return false;
  return !CREATE_FACTORY_KEEP[pkgKey]?.includes(name);
}

/** Kind of an export from its runtime value when the inventory has no record for it. */
export function classifyKind(value) {
  if (typeof value === 'function') {
    const proto = value.prototype;
    if (proto && Object.getOwnPropertyNames(proto).filter((k) => k !== 'constructor').length > 0) {
      return 'class';
    }
    return 'function';
  }
  return 'constant';
}

/** An export record's display kind, inventory first, runtime value second. */
function kindOf(record, value) {
  if (record?.classification === 'alias') return 'alias';
  if (record?.kind) return record.kind;
  if (value === undefined) return 'export';
  return classifyKind(value);
}

/**
 * Category, kind and summary for one export. The committed inventory has the category,
 * the kind and the first signature; the runtime value fills in when it does not.
 *
 * @param {string} pkgKey workspace directory basename (carried for callers; the rules
 *   below read only the record)
 * @param {string} name export name
 * @param {unknown} value the runtime value
 * @param {object|null} record the inventory record, or null
 * @returns {{category: string, kind: string, summary: string}}
 */
export function classifyEntry(pkgKey, name, value, record) {
  void name;
  let category = record?.category ?? ROOT_CATEGORY;
  if (record?.package === 'cas' && category === 'domain') {
    // The aggregate API keeps its CAS category. The focused reference groups
    // hundreds of entries by subject rather than one implementation directory.
    category = pkgKey === 'cas' ? (record.sourceFile?.split('/')[3] ?? 'cas') : 'cas';
  }
  const kind = kindOf(record, value);
  const signatures = Array.isArray(record?.signatures) ? record.signatures : [];
  const summary = signatures[0] ? simplifyType(String(signatures[0])) : '';
  return { category, kind, summary };
}

/**
 * Collect the raw indexable names of one built entry namespace, with the exclusion counts.
 * Sorted; deterministic.
 */
export function collectEntry(pkgKey, mod) {
  const names = [];
  const excluded = { createDiFactories: 0, defaults: 0, namespaces: 0 };
  for (const name of Object.keys(mod)) {
    const value = mod[name];
    if (name === 'default') {
      excluded.defaults++;
      continue;
    }
    if (/^typed[A-Z]/.test(name) && value && typeof value === 'object') {
      excluded.namespaces++;
      continue;
    }
    if (isCreateFactory(pkgKey, name) && typeof value === 'function') {
      excluded.createDiFactories++;
      continue;
    }
    names.push({ name, kind: classifyKind(value) });
  }
  names.sort((a, b) => a.name.localeCompare(b.name));
  return { names, excluded };
}

/** The documented export names of a subpath docs page (its `## Exports` section). */
export function docPageFallbackNames(docText) {
  const idx = docText.indexOf('## Exports');
  const section = idx === -1 ? '' : docText.slice(idx);
  const names = new Set();
  for (const line of section.split('\n')) {
    if (line.startsWith('#')) continue;
    for (const m of line.matchAll(/`([A-Za-z_$][\w$]*)`/g)) names.add(m[1]);
  }
  return [...names].sort((a, b) => a.localeCompare(b));
}

/**
 * Page-path prefixes of the wave-7 plot package-root surface, the PLOT_PACKAGE_ROOT_PAGED
 * pairs. These are the only package-root pages this branch adds beyond `main`: the guard
 * below stops their rows' names from claiming existing detail links of other packages, and
 * only theirs. The core package-root pages (`core/types`, `core/typed-function`, ...) and the
 * `gpu/(root)` pages land on `main` with their own verified link behavior, so they stay
 * outside the guard — `main`'s detail links of every row they serve are kept untouched.
 */
const PLOT_PACKAGE_ROOT_PAGE_PREFIXES = [...PLOT_PACKAGE_ROOT_PAGED_CATEGORIES].map(
  (pair) => `${pair}/`
);

/** Does a page path (page-index relative) sit under a plot package-root-paged surface? */
function isPlotPackageRootPage(rel) {
  return PLOT_PACKAGE_ROOT_PAGE_PREFIXES.some((prefix) => rel.startsWith(prefix));
}

/**
 * Markdown link for the export name: its function page, or the package docs page.
 *
 * The key for the row's own package is tried first, then the key for the row's record's
 * package (a row that re-exports another package's function names its record's pages), then
 * the plain name. The plain-name key has a single page across the whole pages root, or —
 * when `nameRecords` indexed a unique functions-export record — the page of that record's
 * package. When a name is paged under more than one package (wave 7 pages `derivative` in
 * both `functions` and `autograd`), the plain-name lookup misses and the row would fall
 * back to the package docs page — it would silently drop a detail link. Two guards then
 * decide: the fallback picks the candidate page of the record that carries the name's
 * canonical functions export (the `functionsExport` surface), which is where an alias or
 * re-export of another package binds, and the multi-page rule prefers the page
 * of the record's own package, then a page outside the plot package-root surfaces. The
 * resolution context is optional so callers without the inventory keep the earlier
 * behavior.
 *
 * @param {string} pkgKey workspace directory basename of the listing section
 * @param {string} category the record's category in the listing section
 * @param {string} name export name
 * @param {Map<string, string>} pageIndex name → page path, from {@link buildPageIndexMap}
 * @param {string} [docPage] relative docs page of the listing package
 * @param {{pagesByName?: Map<string, Set<string>>, canonicalPackage?: string|null, record?: object|null}} [resolution]
 *   `pagesByName` maps a name to every page path that carries it; `canonicalPackage` is
 *   the workspace directory of the name's canonical functions-export record; `record` is
 *   the inventory record of the listing row, for the plot package-root guard and the
 *   own-package preference
 * @returns {string} a `docs/api/API.md`-relative link
 */
export function pageHref(
  pkgKey,
  category,
  name,
  pageIndex,
  docPage,
  resolution = {},
  resolutionAfterRecordPackage = undefined
) {
  // Two calling conventions of one function: `main` takes the resolution context as the
  // sixth argument; the parallel lane took a record-package basename string (or null)
  // there and the context as the seventh. Normalize to one shape.
  let ctx = resolution;
  let recordPackage = null;
  if (resolutionAfterRecordPackage !== undefined) {
    if (typeof resolution === 'string' || resolution === null) {
      recordPackage = resolution;
      ctx = resolutionAfterRecordPackage;
    } else {
      ctx = resolution;
    }
    resolutionAfterRecordPackage = undefined;
  } else if (typeof resolution === 'string' || resolution === null) {
    recordPackage = resolution;
    ctx = {};
  }
  const record = ctx?.record ?? ('package' in (ctx ?? {}) ? ctx : null);
  if (pkgKey === 'cas') {
    const shared = pageIndex.get(`functions|cas|${name}`);
    if (shared) return `../reference/functions/${shared}`;
  }
  const full = pageIndex.get(`${pkgKey}|${category}|${name}`);
  if (full) return `../reference/functions/${full}`;
  // The key of the row's record's package: a row that re-exports another package's
  // function names its record's pages.
  if (recordPackage) {
    const relByRecord = pageIndex.get(`${recordPackage}|${category}|${name}`);
    if (relByRecord) return `../reference/functions/${relByRecord}`;
  }
  const plain = pageIndex.get(name);
  const pages = typeof pageIndex.pages === 'function' ? pageIndex.pages(name) : [];
  // A plot package-root page must not replace a row's existing detail link: when the only
  // page of the name sits under a plot package-root surface and the record names another
  // package, the row keeps its package docs page.
  if (
    plain &&
    isPlotPackageRootPage(plain) &&
    basename(record?.package ?? '') !== plain.split('/')[0]
  ) {
    return docPage ?? '';
  }
  if (plain) return `../reference/functions/${plain}`;
  // The name carries several pages (two packages page functions of the same name), so the
  // plain-name link does not exist. The canonical-record fallback picks the page of the
  // package that carries the name's canonical functions export — where an alias or
  // re-export of another package binds — before it falls back to the package docs page.
  const belongsTo = (path, pkg) =>
    path.startsWith(`${pkg}/`) ||
    path === pkg ||
    (pkg === 'typed-function' && path.startsWith('packages/typed-function/'));
  if (ctx?.pagesByName && ctx.canonicalPackage) {
    const candidates = [...(ctx.pagesByName.get(name) ?? [])].sort();
    for (const candidate of candidates) {
      if (belongsTo(candidate, ctx.canonicalPackage)) {
        return `../reference/functions/${candidate}`;
      }
    }
  }
  // Without a canonical package the multi-page rule decides: prefer the page of the
  // record's own package, then a page outside the plot package-root surfaces, and take
  // the package docs page when that leaves zero or several candidates.
  if (pages.length > 1) {
    const ownPkg = record?.package ? basename(record.package) : null;
    let candidates = ownPkg ? pages.filter((p) => belongsTo(p, ownPkg)) : [];
    if (candidates.length !== 1) {
      candidates = pages.filter((p) => !isPlotPackageRootPage(p));
      if (candidates.length !== 1) candidates = [];
    }
    if (candidates.length === 1) return `../reference/functions/${candidates[0]}`;
  }
  return docPage ?? '';
}

/**
 * A page-index map that also remembers every page of each plain name, so a row whose
 * plain-name link vanished when a second page of the name landed can still find its page.
 */
export class PageIndexMap extends Map {
  #pagesByName = new Map();

  /** Record that `rel` is one of the pages carrying `name` (idempotent). */
  note(name, rel) {
    const list = this.#pagesByName.get(name);
    if (list) {
      if (!list.includes(rel)) list.push(rel);
    } else {
      this.#pagesByName.set(name, [rel]);
    }
  }

  /** Every page path that carries the name, in walk order. */
  pages(name) {
    return this.#pagesByName.get(name) ?? [];
  }
}

/**
 * Build the name→page map from the function-pages category indexes, keyed by
 * `<pkg>|<cat>|<name>`, by the workspace-basename spelling of `<pkg>` and, at the plain-name
 * key, by a page whose name is unique across the whole pages root (an export name with a
 * single page anywhere links it). The map also holds every page of each name so a row whose
 * plain-name link vanished when a second page landed can still find its page.
 *
 * When `nameRecords` holds the inventory's per-name records and a name carries several
 * pages, the plain-name key indexes the page of the one package whose record for that name
 * has the functions-export surface — the page a cross-package re-export row names. When two
 * or more candidates all carry that surface (or none does), the name keeps no plain key and
 * such a row links the package docs page, as before.
 *
 * A page path is `<package>/<category>/index.md`. The typed-function pages retain
 * the published two-segment URL prefix `packages/typed-function`, so the
 * category is read as the second-to-last segment and the package as everything before it.
 *
 * @param {string} pagesRoot absolute path of docs/reference/functions
 * @param {Map<string, object[]> | null} [nameRecords] inventory records by export name
 * @returns {PageIndexMap} keys to page paths relative to `pagesRoot`
 */
export function buildPageIndexMap(pagesRoot, nameRecords = null) {
  const map = new PageIndexMap();
  const counts = new Map(); // plain name → number of pages that carry it
  const candidates = new Map(); // plain name → `{pkg, cat, rel}` of every page
  const walk = (dir, rel) => {
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, ent.name);
      const relChild = rel ? `${rel}/${ent.name}` : ent.name;
      if (ent.isDirectory()) walk(abs, relChild);
      else if (ent.isFile() && ent.name === 'index.md') {
        const parts = relChild.split('/');
        if (parts.length < 3 || parts[parts.length - 1] !== 'index.md') continue;
        const pkg = parts.slice(0, -2).join('/');
        const cat = parts[parts.length - 2];
        for (const line of readFileSync(abs, 'utf8').split('\n')) {
          const m = line.match(/^- \[`([^`]+)`\]\(([^)]+\.md)\)$/);
          if (!m) continue;
          const name = m[1];
          const target = m[2];
          const relFull = `${rel}/${target}`;
          if (!candidates.has(name)) candidates.set(name, []);
          candidates.get(name).push({ pkg, cat, rel: relFull });
          for (const key of new Set([pkg, basename(pkg)])) {
            map.set(`${key}|${cat}|${name}`, relFull);
          }
          map.note(name, `${rel}/${target}`);
          counts.set(name, (counts.get(name) ?? 0) + 1);
        }
      }
    }
  };
  walk(pagesRoot, '');
  for (const [name, count] of counts) {
    if (count === 1) {
      for (const [key, rel] of map) {
        if (key.endsWith(`|${name}`)) map.set(name, rel);
      }
    } else if (nameRecords) {
      // Several packages page this name. Index the page of the one package whose record
      // for the name has the functions-export surface — the canonical page a re-export
      // row of any other package names. A tie keeps no plain key, as before wave 7.
      const records = nameRecords.get(name) ?? [];
      const keyed = candidates.get(name) ?? [];
      const primaries = keyed.filter((cand) => {
        const pkgBasename = basename(cand.pkg);
        return records.some(
          (rec) =>
            (rec.package === cand.pkg || basename(rec.package) === pkgBasename) &&
            rec.surfaces?.functionsExport === true
        );
      });
      const uniquePkgs = new Set(primaries.map((cand) => basename(cand.pkg)));
      if (uniquePkgs.size === 1) {
        const primary = primaries[0];
        map.set(name, primary.rel);
        // Also key the primary page for its own package so a row of that package hits by
        // its key before the plain-name key does.
        for (const key of new Set([primary.pkg, basename(primary.pkg)])) {
          map.set(`${key}|${primary.cat}|${name}`, primary.rel);
        }
      }
    }
  }
  return map;
}

/**
 * Format generated Markdown with the repository Prettier configuration (the pattern the
 * function-pages generator uses, so the result is `format:check`-clean).
 */
async function formatMarkdown(content, path) {
  const prettier = await import('prettier');
  const config = (await prettier.resolveConfig(path)) ?? {};
  return prettier.format(content, { ...config, filepath: path });
}

const norm = (s) => s.replace(/\r\n/g, '\n');
const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

/** Workspace directory basenames keyed by npm package name, read from the manifests. */
function workspaceNameMap(wsDirs) {
  const map = new Map();
  for (const dir of wsDirs) {
    const name = JSON.parse(readFileSync(join(REPO, dir, 'package.json'), 'utf8')).name;
    map.set(name, basename(dir));
  }
  return map;
}

/** Expand the root package.json workspaces globs into directory names. */
function expandWorkspaces(patterns) {
  const dirs = [];
  for (const pattern of patterns) {
    if (pattern.endsWith('/*')) {
      const parent = pattern.slice(0, -2);
      for (const ent of readdirSync(join(REPO, parent), { withFileTypes: true })) {
        if (ent.isDirectory() && existsSync(join(REPO, parent, ent.name, 'package.json'))) {
          dirs.push(`${parent}/${ent.name}`);
        }
      }
    } else if (existsSync(join(REPO, pattern, 'package.json'))) {
      dirs.push(pattern);
    }
  }
  return dirs;
}

/**
 * Resolve every README row to `{ base, subpath, docPage, description }`. The subpath by
 * note comes from the base manifest: a note row documents the base package's single
 * non-"." code subpath whose docs page the row points at. Internal and `./package.json`
 * keys never qualify, and the row's own doc page must match the subpath's docs page.
 */
function resolveRows(rawRows, wsDirs) {
  const rows = [];
  const seen = new Set();
  for (const raw of rawRows) {
    let subpathByNote = null;
    if (raw.note) {
      const baseDir = resolve(REPO, dirForBase(wsDirs, baseNameOf(raw.name)));
      const manifest = JSON.parse(readFileSync(join(baseDir, 'package.json'), 'utf8'));
      const codeKeys = Object.keys(manifest.exports ?? {})
        .filter((k) => k !== '.' && k !== './package.json' && !/internal/i.test(k))
        .sort();
      subpathByNote = (_name, _note) => (codeKeys.length === 1 ? codeKeys[0] : null);
    }
    const { base, subpath } = resolveRowSpecifier(raw.name, raw.note, subpathByNote);
    const id = `${base}${subpath ?? ''}`;
    if (seen.has(id)) {
      throw new Error(`api index: README resolves two rows to the same entry surface (${id})`);
    }
    seen.add(id);
    rows.push({ ...raw, base, subpath });
  }
  return rows;
}

/** The workspace directory of a base npm package name. */
function dirForBase(wsDirs, baseName) {
  for (const dir of wsDirs) {
    if (JSON.parse(readFileSync(join(REPO, dir, 'package.json'), 'utf8')).name === baseName) {
      return dir;
    }
  }
  throw new Error(`api index: no workspace directory for ${baseName}`);
}

/** Load the committed inventory, keyed for the per-export lookup. */
function loadInventory(inventoryPath) {
  const raw = JSON.parse(readFileSync(inventoryPath, 'utf8'));
  const byKey = new Map(); // `<package>|<name>` → record
  const fallback = new Map(); // name → records, for a name another package re-exports
  for (const rec of raw.records) {
    if (!rec.package || rec.package === '(unresolved)') continue;
    // The inventory names a record's package by its workspace directory (`packages/x` for a
    // nested workspace, `x` otherwise); an index row carries the directory basename only.
    // Key both spellings so a nested workspace finds its records.
    for (const key of new Set([rec.package, basename(rec.package)])) {
      const id = `${key}|${rec.name}`;
      if (!byKey.has(id)) byKey.set(id, rec);
    }
    if (!fallback.has(rec.name)) fallback.set(rec.name, []);
    fallback.get(rec.name).push(rec);
  }
  return { byKey, fallback };
}

/**
 * The absolute path of a package row's BUILT entry, read from its manifest `exports`:
 * the `import` key, or `default` when only that exists. The index must read the built
 * namespaces, never the sources — a script run through `bun run` (bunfig `[run]
 * bun = true`) applies the root tsconfig `paths`, which would silently resolve
 * `@danielsimonjr/mathts-core`, `matrix` and `workbook` to `src`, where the
 * `__PKG_VERSION__` define does not exist. The build must have run first.
 *
 * @param {string} base npm package name
 * @param {string|null} subpath exports key (`./worker`), or null for the root entry
 * @param {string[]} wsDirs workspace directories (from root package.json workspaces)
 * @returns {string} absolute file path
 */
function builtEntryFile(base, subpath, wsDirs) {
  const dir = resolve(REPO, dirForBase(wsDirs, base));
  const manifest = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const mapping = manifest.exports?.[subpath ?? '.'];
  if (!mapping) {
    throw new Error(`api index: ${base}${subpath ?? ''} has no exports key to import`);
  }
  const target = typeof mapping === 'string' ? mapping : (mapping.import ?? mapping.default);
  if (!target) throw new Error(`api index: ${base} has no runtime entry to import`);
  const file = resolve(dir, target);
  if (!existsSync(file)) {
    throw new Error(`api index: ${file.split(sep).join('/')} is not built; run \`bun run build\``);
  }
  return file;
}

/** The inventory record that best explains an export of `pkgKey`. */
function pickRecord(records, pkgKey) {
  const samePackage = records.filter((r) => basename(r.package) === pkgKey);
  return (
    samePackage.find((r) => r.surfaces?.functionsExport) ??
    samePackage.find((r) => r.surfaces?.packageRoot) ??
    records.find((r) => r.surfaces?.functionsExport) ??
    null
  );
}

/** Core re-exports the dispatcher's guards, including names also defined by functions. */
export function dispatchRecord(pkgKey, records) {
  if (pkgKey === 'typed-function') {
    // The raw vendor functions have separate declarations for core's typed interface.
    return records.find((record) => record.sourceFile === 'typed-function/src/index.ts');
  }
  if (pkgKey !== 'core') return;
  const source =
    records.find((record) => record.sourceFile === 'core/src/typed.ts') ??
    records.find((record) => record.sourceFile === 'typed-function/src/mathts-typed.ts') ??
    records.find((record) => record.sourceFile === 'typed-function/src/index.ts');
  if (source) return { ...source, category: 'typed-function' };
}

// These focused entry points re-export declarations from the listed workspace.
// For example, linalg.DenseMatrix is matrix's class, even though compat and the
// expression evaluator expose other constructors with the same name.
const declarationPackages = new Map([
  ['numbers', 'core'],
  ['units', 'core'],
  ['linalg', 'matrix'],
  ['parser', 'expression'],
  ['evaluator', 'expression'],
  ['ast', 'expression'],
]);

/** Pick the declaration of the public export, ignoring expression-only aliases. */
export function exportRecord(pkgKey, records, fallback) {
  const dispatch = dispatchRecord(pkgKey, records);
  if (dispatch) return dispatch;
  const roots = records.filter((r) => r.surfaces?.packageRoot);
  const owner = declarationPackages.get(pkgKey) ?? pkgKey;
  return (
    roots.find((r) => basename(r.package) === owner) ??
    (pkgKey === 'functions' ? records.find((r) => r.surfaces?.functionsExport) : undefined) ??
    (roots.length === 1 ? roots[0] : fallback)
  );
}

// These packages implement a separate API even when an identically named
// function has a reference page elsewhere (e.g. an in-place WASM transform,
// a tensor reduction, or a chart that renders a histogram).
const separateApis = new Set([
  'assembly',
  'autograd',
  'compat',
  'parallel',
  'plot',
  'tensor',
  'workbook',
]);
const distinctExports = new Set([
  'compat/all',
  'compat/compile',
  'compat/create',
  'functions/addCell',
  'functions/compile',
  'matrix/random',
  'matrix/transpose',
  'typed-function/create',
  'typed-function/typed',
]);

const functionPrefix = '../reference/functions/';

/** Does this export need its own reference instead of an existing function page? */
function useExportPage(pkgKey, name, href, record) {
  if (!href.startsWith(functionPrefix)) return true;
  const path = href.slice(functionPrefix.length).replace(/^packages\//, '');
  if (path.startsWith(`${pkgKey}/`)) return false;
  return (
    (separateApis.has(pkgKey) && record?.package === pkgKey) ||
    distinctExports.has(`${pkgKey}/${name}`)
  );
}

// AssemblyScript types describe the kernel. The generated JS bindings expose
// numbers and typed arrays to package consumers, including for integer inputs.
let wasmSignatures;
function wasmSignature(name) {
  if (!wasmSignatures) {
    const declarations = readFileSync(join(REPO, 'assembly/build/mathts.d.ts'), 'utf8');
    wasmSignatures = new Map(
      [...declarations.matchAll(/^export declare function (\w+)(.*);$/gm)].map(
        ([, key, signature]) => [key, signature]
      )
    );
  }
  const signature = wasmSignatures.get(name);
  if (!signature) throw new Error(`Missing WebAssembly declaration for ${name}`);
  return name + signature.replace(/__Internref\d+/g, 'WebAssembly reference');
}

/** Keep only display data, never the module's live functions or nested objects. */
export function exportDetail(pkgKey, name, value) {
  if (pkgKey === 'assembly') {
    if (typeof value === 'function') return { usage: wasmSignature(name) };
    if (value instanceof WebAssembly.Global) return { global: true, value: String(value.value) };
  }
  if (typeof value === 'string') return { value: JSON.stringify(value) };
  if (typeof value === 'bigint') return { value: `${value}n` };
  if (typeof value === 'number') return { value: Object.is(value, -0) ? '-0' : String(value) };
  if (typeof value === 'boolean' || value === null) return { value: String(value) };
  if (pkgKey === 'compat' && name.endsWith('Dependencies') && typeof value === 'object') {
    return { keys: Object.keys(value).sort() };
  }
  if (typeof value === 'function' && value.signatures && typeof value.signatures === 'object') {
    const dispatch = Object.keys(value.signatures);
    if (dispatch.length) return { dispatch };
  }
  return {};
}

/**
 * Build the assembled data object both renderers consume. Deterministic: every list is
 * sorted and every fact comes from the built namespaces, the manifests, the committed
 * inventory or the committed function pages.
 */
async function buildData({ rows, npmNameToKey, pageIndex, inventory, mods, ref, repoUrl }) {
  // Every page path that carries a name, keyed by name: a name paged under more than one
  // package has no plain-name index entry, so an alias row of a third package (compat's
  // `derivative`) cannot resolve by itself and needs the canonical package to pick.
  const pagesByName = new Map();
  for (const [key, rel] of pageIndex) {
    const name = key.slice(key.lastIndexOf('|') + 1);
    let rels = pagesByName.get(name);
    if (!rels) pagesByName.set(name, (rels = new Set()));
    rels.add(rel);
  }
  // name → workspace directory of the record carrying the name's canonical functions
  // export; the page under it is the detail page for an alias or re-export elsewhere.
  const canonicalPackage = new Map();
  for (const records of inventory.fallback.values()) {
    const canonical = records.find((r) => r.surfaces?.functionsExport);
    if (canonical) canonicalPackage.set(canonical.name, canonical.package);
  }
  const packages = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const { entry, method, names, excluded } = mods.get(i);
    const pkgKey = npmNameToKey.get(row.base);
    const byCategory = new Map();
    for (const { name } of names) {
      const value = entry[name];
      const direct = inventory.byKey.get(`${pkgKey}|${name}`);
      const candidates = inventory.fallback.get(name) ?? [];
      // An expression-only declaration in functions (such as numeric hessian)
      // must not shadow the public re-export of the CAS overloads.
      const cas =
        pkgKey === 'functions'
          ? candidates.find((r) => r.package === 'cas' && r.surfaces?.functionsExport)
          : undefined;
      const record =
        dispatchRecord(pkgKey, candidates) ?? cas ?? direct ?? pickRecord(candidates, pkgKey);
      const { category, kind, summary } = classifyEntry(pkgKey, name, value, record);
      const href = pageHref(
        pkgKey,
        category,
        name,
        pageIndex,
        row.docPage,
        record ? basename(record.package) : null,
        { pagesByName, canonicalPackage: canonicalPackage.get(name) ?? null, record }
      );
      let declaration = exportRecord(pkgKey, candidates, record);
      // A callable alias can be stored as a constant in the compact inventory.
      if (declaration?.kind === 'constant' && typeof value === 'function') {
        declaration = { ...declaration, kind: 'function' };
      }
      const detail = useExportPage(pkgKey, name, href, declaration)
        ? exportDetail(pkgKey, name, value)
        : undefined;
      // Compatibility wrappers can have different arity, types and indexing
      // rules from the native functions. Read help from the same built entry.
      if (detail && pkgKey === 'compat' && href.startsWith(functionPrefix)) {
        const doc = entry.docs?.[name];
        if (doc?.description) {
          const text = Array.isArray(doc.description) ? doc.description.join(' ') : doc.description;
          detail.description = text.replaceAll('`', '').replace(/\s+/g, ' ').trim();
          detail.calls = (doc.syntax ?? [])
            .map((s) => s.replace(/^x=/, ''))
            .filter((s) => s.startsWith(name + '('));
        }
      }
      if (!byCategory.has(category)) byCategory.set(category, []);
      byCategory.get(category).push({
        name,
        kind,
        summary,
        href,
        record: declaration,
        detail,
      });
    }
    const categories = [...byCategory.entries()]
      .sort(([a], [b]) => {
        if (a === ROOT_CATEGORY) return -1;
        if (b === ROOT_CATEGORY) return 1;
        return a.localeCompare(b);
      })
      .map(([label, list]) => ({ label, names: list }));
    packages.push({
      key: pkgKey,
      npmName: row.base,
      subpath: row.subpath ?? null,
      description: row.description,
      docPage: row.docPage,
      surface: {
        method,
        specifier: method === 'doc-page' ? row.base : row.base + (row.subpath?.slice(1) ?? ''),
      },
      entryCount: categories.reduce((s, c) => s + c.names.length, 0),
      excluded,
      categories,
    });
  }
  const totals = {
    packages: rows.length,
    entries: packages.reduce((s, p) => s + p.entryCount, 0),
    createDiFactories: packages.reduce((s, p) => s + p.excluded.createDiFactories, 0),
    namespaces: packages.reduce((s, p) => s + p.excluded.namespaces, 0),
    defaults: packages.reduce((s, p) => s + p.excluded.defaults, 0),
  };
  return { totals, packages, ref, repoUrl };
}

/** Import every resolved row and collect its raw indexable names. */
async function loadRowMods(rows, npmNameToKey, wsDirs, apiDir) {
  const mods = new Map();
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const mods_i = { entry: null, method: 'import', names: null, excluded: null };
    if (!row.subpath) {
      mods_i.entry = await import(pathToFileURL(builtEntryFile(row.base, null, wsDirs)).href);
    } else {
      // The exports key keeps its own leading '/': strip only its dot.
      try {
        const file = builtEntryFile(row.base, row.subpath, wsDirs);
        const imported = await import(pathToFileURL(file).href);
        if (Object.keys(imported).length === 0 && row.docPage) {
          // Some runtimes load a subpath bundle they cannot run (the worker script)
          // without error but expose nothing: treat that like the import failure below.
          throw new Error('imported without exports');
        }
        mods_i.entry = imported;
      } catch (err) {
        // A subpath bundle the host cannot run (the worker script): the names its docs
        // page documents, intersected with the base package's built `.` namespace.
        if (!row.docPage) {
          throw new Error(
            `api index: cannot import ${row.subpath} of ${row.base} and the row names no docs page for a fallback` +
              ` (${String(err?.message ?? err)})`
          );
        }
        const docText = readFileSync(join(apiDir, row.docPage), 'utf8');
        const base = await import(pathToFileURL(builtEntryFile(row.base, null, wsDirs)).href);
        const baseKeys = new Set(Object.keys(base));
        // The docs page is the authority for the documented subpath surface. Names that
        // run in the base root namespace get their runtime value; the rest (documented
        // subpath-only names) are indexed with the `export` kind and no signature.
        const plain = docPageFallbackNames(docText);
        const missing = plain.filter((n) => !baseKeys.has(n));
        if (missing.length) {
          console.warn(
            `api index: ${missing.length} documented ${row.docPage} name(s) are not on the base package namespace: ${missing.join(', ')}`
          );
        }
        mods_i.names = plain.map((n) => ({ name: n, kind: undefined }));
        mods_i.entry = Object.fromEntries(plain.map((n) => [n, base[n]]));
        mods_i.method = 'doc-page';
        mods_i.excluded = { createDiFactories: 0, defaults: 0, namespaces: 0 };
      }
    }
    if (mods_i.method === 'import') {
      const collected = collectEntry(npmNameToKey.get(row.base), mods_i.entry);
      mods_i.names = collected.names;
      mods_i.excluded = collected.excluded;
    }
    mods.set(i, mods_i);
  }
  return mods;
}

/**
 * Preserve the original function lookup for the landing generator. Dedicated
 * export sources live in a separate tree and share their published filenames,
 * including suffixes for case collisions and reserved names.
 */
export function markdownHref(entry) {
  return entry.detail ? `../${exportSourcePath(entry)}` : entry.href;
}

/** The AST entry point exposes node factories exclusively. */
export function astFactoryNote(pkg) {
  if (pkg.key !== 'ast' || pkg.entryCount || !pkg.excluded.createDiFactories) return '';
  return `All ${pkg.excluded.createDiFactories} AST exports are factories that take a dependency object and return a node class. This index omits dependency-injection factories.`;
}

/** Use the same declarations and call patterns in the two API indexes. */
function entrySummary(entry) {
  if (!entry.detail) return entry;
  return {
    kind: entry.record ? kindOf(entry.record) : entry.kind,
    summary: exportUsage(entry)[0],
  };
}

/** Render the assembled data as the Markdown API index. */
export function renderMarkdown(data) {
  const { totals, packages, repoUrl, ref } = data;
  const lines = [];
  lines.push('# MathTS public API index');
  lines.push('');
  lines.push('> **Generated** — do not edit by hand. `bun run docs:api-index` regenerates this');
  lines.push('> file and `node tools/generate-public-api-index.mjs --check` fails CI on drift.');
  lines.push('> Every export reachable from the `.` entry point of each public package that');
  lines.push('> [docs/api/README.md](./README.md) lists is here, with the documented worker-pool');
  lines.push('> subpath. Excluded, each with a counted reason: `create*` DI factories of');
  lines.push('> the factory-injected (mathjs-style) path, exports that only an internal surface');
  lines.push('> exposes, the ESM `default` re-exports, and `typed<Capital>` namespace aggregates');
  lines.push('> whose members are listed individually. Each export links to its reference');
  lines.push('> page under `docs/reference/functions` or `docs/reference/exports`.');
  lines.push('');
  lines.push(
    `Totals: **${totals.entries.toLocaleString('en-US')}** entries across ${totals.packages} indexed surfaces. Excluded: ${totals.createDiFactories.toLocaleString('en-US')} \`create*\` DI factories, ${totals.namespaces} namespace aggregates, ${totals.defaults} \`default\` re-exports.`
  );
  lines.push('');
  for (const pkg of packages) {
    const heading = pkg.subpath ? `${pkg.npmName}${pkg.subpath.replace(/^\./, '')}` : pkg.npmName;
    lines.push(`## ${heading}`);
    lines.push('');
    if (pkg.description) {
      lines.push(pkg.description);
      lines.push('');
    }
    const factoryNote = astFactoryNote(pkg);
    if (factoryNote) {
      lines.push(`${factoryNote} [See all AST exports](${pkg.docPage}#exports).`, '');
      continue;
    }
    const methodNote =
      pkg.surface.method === 'doc-page'
        ? `Documented worker surface: the names the row's docs page lists, read against the package namespace. Excluded here: ${pkg.excluded.createDiFactories} \`create*\` DI factories, ${pkg.excluded.namespaces} namespace aggregates, ${pkg.excluded.defaults} \`default\` re-exports.`
        : `Root exports: ${pkg.entryCount.toLocaleString('en-US')}. Excluded here: ${pkg.excluded.createDiFactories} \`create*\` DI factories, ${pkg.excluded.namespaces} namespace aggregates, ${pkg.excluded.defaults} \`default\` re-exports.`;
    lines.push(methodNote);
    lines.push('');
    for (const cat of pkg.categories) {
      lines.push(`### ${cat.label} (${cat.names.length.toLocaleString('en-US')})`);
      lines.push('');
      for (const n of cat.names) {
        const { kind, summary } = entrySummary(n);
        // Keep literal values such as package versions on their own pages.
        const sig = summary && n.detail?.value === undefined ? ` · \`${summary}\`` : '';
        lines.push(`- [\`${n.name}\`](${markdownHref(n)}) · ${kind}${sig}`);
      }
      lines.push('');
    }
  }
  lines.push(
    `Generated from the built packages (repository [${repoUrl}](${repoUrl}), branch ${ref}); regenerate with \`bun run docs:api-index\`.`
  );
  lines.push('');
  // Prettier normalizes the generated text; the lines above already read well unformatted.
  return `${lines.join('\n').replace(/\s+$/, '')}\n`;
}

/** Use the same public declaration and dispatch types as the linked export page. */
function renderHtmlEntry(n) {
  const { kind, summary } = entrySummary(n);
  return `        <div class="entry-row" data-name="${esc(n.name.toLowerCase())}"><a href="${esc(
    n.htmlHref
  )}" class="entry-name"><code>${esc(n.name)}</code></a><span class="kind kind-${esc(
    kind
  )}">${esc(kind)}</span>${summary ? `<span class="sig">${esc(summary)}</span>` : ''}</div>`;
}

/** Render the assembled data as API.html with the shared site theme. */
export function renderHtml(data, { themeCss }) {
  const { totals, packages, repoUrl, ref } = data;
  const githubApi = `${repoUrl}/blob/${ref}/docs/api/API.md`;
  const sections = packages
    .map((pkg) => {
      const heading = pkg.subpath ? `${pkg.npmName}${pkg.subpath.replace(/^\./, '')}` : pkg.npmName;
      const sectionId = `pkg-${heading.replace(/[^A-Za-z0-9]/g, '-')}`;
      const home = packageLink(pkg.key, pkg.npmName, `${repoUrl}/blob/${ref}`);
      const factoryNote = astFactoryNote(pkg);
      const guide = `${repoUrl}/blob/${ref}/docs/api/${pkg.docPage ?? ''}${factoryNote ? '#exports' : ''}`;
      const catBlocks = pkg.categories
        .map(
          (
            cat
          ) => `      <h3>${esc(cat.label)} <span class="cat-count">${cat.names.length}</span></h3>
      <div class="cat-rows">
${cat.names.map(renderHtmlEntry).join('\n')}
      </div>`
        )
        .join('\n\n');
      return `  <section class="pkg" id="${sectionId}">
    <h2>${esc(heading)} <span class="pkg-count">${pkg.entryCount}</span></h2>
    ${factoryNote || pkg.description ? `<p class="pkg-desc">${esc(factoryNote || pkg.description)}</p>` : ''}
    <p class="pkg-meta"><a href="functions/${surfaceSlug(pkg)}.html">${pkg.entryCount ? 'Browse descriptions' : 'About this package'}</a> · <a href="${esc(home.href)}">${home.label}</a> · <a href="${esc(guide)}">${factoryNote ? 'See all AST exports' : 'docs page'}</a> · ${
      pkg.surface.method === 'doc-page' ? 'documented worker surface' : 'runtime root namespace'
    } · excluded: ${pkg.excluded.createDiFactories} create* DI, ${pkg.excluded.namespaces} namespace aggregates, ${pkg.excluded.defaults} default</p>
${catBlocks
  .split('\n')
  .map((l) => (l === '' ? '' : '  ' + l))
  .join('\n')}
  </section>`;
    })
    .join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>MathTS API</title>
<meta name="description" content="The public API of MathTS: every export the public packages put at their root entry, grouped by package and category.">
<style>
${themeCss}
.container { max-width: 1200px; margin: 0 auto; padding: 2rem; }
header { padding-bottom: 1rem; margin-bottom: 1.5rem; }
h1 { font-size: 1.9rem; font-weight: 600; }
h1 span { color: var(--accent); }
.subtitle { color: var(--text2); margin-top: 0.5rem; }
.nav { font-size: 0.9rem; margin-top: 0.5rem; }
.pkg { background: var(--surface); border: 1px solid var(--border); border-radius: 0.8em; padding: 1.25rem 1.5rem; margin-bottom: 1.25rem; }
.pkg h2 { font-size: 1.25rem; font-weight: 600; }
.pkg-count { background: var(--surface-active); color: var(--text-strong); font-size: 0.75rem; padding: 0.15rem 0.5rem; border-radius: 12px; font-weight: 700; }
.pkg-desc { color: var(--text2); margin-top: 0.4rem; }
.pkg-meta { color: var(--text2); font-size: 0.82rem; margin-top: 0.25rem; }
.pkg h3 { font-size: 1rem; margin: 1rem 0 0.4rem; }
.cat-count { color: var(--text2); font-size: 0.75rem; font-weight: 400; }
.cat-rows { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: 0.35rem 1rem; }
.entry-row { font-size: 0.88rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.entry-row .kind { color: var(--text2); font-size: 0.72rem; margin-left: 0.4rem; text-transform: uppercase; letter-spacing: 0.04em; }
.entry-row .kind-class { color: var(--purple); }
.entry-row .kind-function { color: var(--green); }
.entry-row .kind-alias { color: var(--text2); font-style: italic; }
.entry-row .sig { color: var(--text2); font-family: Menlo, Monaco, Consolas, 'Courier New', monospace; margin-left: 0.4rem; font-size: 0.76rem; }
</style>
</head>
<body>
<div class="container">
<header>
  <h1><span>MathTS</span> Public API</h1>
  <p class="subtitle">${totals.entries.toLocaleString('en-US')} entries across ${totals.packages} indexed surfaces. Excluded: ${totals.createDiFactories.toLocaleString('en-US')} <code>create*</code> DI factories, ${totals.namespaces} namespace aggregates, ${totals.defaults} <code>default</code> re-exports. The maintainer copy is the <a href="${esc(
    githubApi
  )}">generated API.md</a> in the repository.</p>
  <p class="nav"><a href="index.html">Function reference</a></p>
</header>
<input type="text" class="search-box" id="search" placeholder="Search exports... (e.g. DenseMatrix, fft, quartiles)" oninput="filterRows()">
${sections}
<footer>
  <p>Generated from the built packages · <a href="${esc(repoUrl)}">GitHub</a></p>
</footer>
</div>
<script>
function filterRows() {
  const q = document.getElementById('search').value.toLowerCase();
  document.querySelectorAll('.pkg').forEach((pkg) => {
    let visible = 0;
    pkg.querySelectorAll('.entry-row').forEach((row) => {
      const show = !q || row.dataset.name.includes(q) || row.textContent.toLowerCase().includes(q);
      row.style.display = show ? '' : 'none';
      if (show) visible++;
    });
    pkg.style.display = (visible || !q) ? '' : 'none';
  });
}
</script>
</body>
</html>
`;
}

/**
 * Resolve every public entry point docs/api/README.md lists, with the built names it
 * exports. The API index and the function inventory both read the public surface through
 * this one function, so a name the index prints and a name the inventory records come from
 * the same read of the built packages and cannot drift.
 *
 * @param {{apiDir?: string}} [options] `apiDir` (repository-relative, default `docs/api`)
 *   holds the `README.md` package map
 * @returns {Promise<Array<{npmName: string, base: string, subpath: string|null,
 *   docPage: string|null, description: string, note: string, packageKey: string,
 *   packageDir: string, entryFile: string|null, method: string, names: string[],
 *   values: Record<string, unknown>, excluded: object}>>} one item per documented row
 */
export async function resolvePublicEntryPoints(options = {}) {
  const apiDir = resolve(REPO, options.apiDir ?? DEFAULT_API_DIR);
  const wsDirs = expandWorkspaces(
    JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')).workspaces
  );
  const npmNameToKey = workspaceNameMap(wsDirs);
  const rawRows = parseApiReadmeRows(readFileSync(join(apiDir, 'README.md'), 'utf8'));
  const rows = resolveRows(rawRows, wsDirs);
  const mods = await loadRowMods(rows, npmNameToKey, wsDirs, apiDir);

  return rows.map((row, index) => {
    const mod = mods.get(index);
    let entryFile = null;
    try {
      entryFile = builtEntryFile(row.base, row.subpath, wsDirs);
    } catch {
      // A row whose entry is missing or unimportable is already handled by the fallback
      // above; it simply has no built entry to name.
    }
    return {
      npmName: row.name,
      base: row.base,
      subpath: row.subpath ?? null,
      docPage: row.docPage,
      description: row.description,
      note: row.note,
      packageKey: npmNameToKey.get(row.base),
      packageDir: dirForBase(wsDirs, row.base),
      entryFile,
      method: mod.method,
      names: mod.names.map((entry) => entry.name),
      values: mod.entry,
      excluded: mod.excluded,
    };
  });
}

/**
 * Assemble the data object from the repository files and the built packages. Exported for
 * `tools/generate-landing-site.mjs`, which renders the site's landing and package pages
 * from the same data as this index, so the site carries no second export-list source.
 *
 * @param {Record<string, string|boolean>} flags parsed CLI flags (`api-dir`, `pages-root`,
 *   `inventory`, `repo-package`, `ref`)
 * @returns {Promise<object>} `{ totals, packages, ref, repoUrl }`
 */
export async function assembleData(flags) {
  const pagesRoot = resolve(REPO, flags['pages-root'] ?? DEFAULT_PAGES_ROOT);
  const inventoryPath = resolve(REPO, flags.inventory ?? DEFAULT_INVENTORY);
  const repoPackage = resolve(REPO, flags['repo-package'] ?? DEFAULT_REPO_FILE);
  const ref = String(flags.ref ?? DEFAULT_REF);
  const repoUrl = repositoryUrl(repoPackage);

  const wsDirs = expandWorkspaces(
    JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')).workspaces
  );
  const npmNameToKey = workspaceNameMap(wsDirs);

  const entries = await resolvePublicEntryPoints({
    apiDir: flags['api-dir'] ?? DEFAULT_API_DIR,
  });
  const rows = entries.map((entry) => ({
    name: entry.npmName,
    note: entry.note,
    docPage: entry.docPage,
    description: entry.description,
    base: entry.base,
    subpath: entry.subpath,
  }));
  const mods = new Map(
    entries.map((entry, index) => [
      index,
      {
        entry: entry.values,
        method: entry.method,
        names: entry.names.map((name) => ({ name })),
        excluded: entry.excluded,
      },
    ])
  );

  const inventory = loadInventory(inventoryPath);
  const pageIndex = buildPageIndexMap(pagesRoot, inventory.fallback);
  const data = await buildData({ rows, npmNameToKey, pageIndex, inventory, mods, ref, repoUrl });

  // Resolve the public path once for both indexes. Keep the function-page
  // lookup in n.href separate from generated exports for the landing generator.
  for (const pkg of data.packages) {
    for (const cat of pkg.categories) {
      for (const n of cat.names) {
        n.htmlHref = n.detail
          ? exportPagePath(pkg, n.name)
          : n.href.replace(/^\.\.\//, '').replace(/\.md$/, '.html');
      }
    }
    // Keep the same 25-file limit as category pages, without changing public URLs.
    const extras = pkg.categories.flatMap((cat) => cat.names).filter((entry) => entry.detail);
    if (extras.length > MAX_DIRECT_FILES) {
      const byFile = new Map(extras.map((entry) => [basename(entry.htmlHref), entry]));
      for (const bucket of bucketFunctions([...byFile.keys()], MAX_DIRECT_FILES)) {
        for (const file of bucket.names) byFile.get(file).sourceBucket = bucket.dir;
      }
    }
  }
  return data;
}

/**
 * The API index owns the package-specific sources. Check every file and detect
 * obsolete exports without removing user files or touching the category tree.
 */
export async function syncExportSources(data, docsRoot, check) {
  const root = join(docsRoot, 'reference', 'exports');
  const expected = new Map();
  const problems = [];
  for (const { path, content } of exportSources(data)) {
    const file = join(docsRoot, path);
    const folded = file.toLowerCase();
    if (expected.has(folded)) throw new Error('Duplicate export page: ' + path);
    expected.set(folded, file);
    const wanted = norm(await formatMarkdown(content, file));
    if (existsSync(file) && norm(readFileSync(file, 'utf8')) === wanted) continue;
    if (check) problems.push(`missing or stale: ${path}`);
    else {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, wanted);
    }
  }
  if (existsSync(root)) {
    for (const file of readdirSync(root, { recursive: true })) {
      const absolute = join(root, file);
      if (file.endsWith('.md') && expected.get(absolute.toLowerCase()) !== absolute) {
        problems.push(`orphan: ${file}`);
      }
    }
  }
  if (problems.length) {
    throw new Error(
      `Export sources need attention. Run bun run docs:api-index and review obsolete files.\n${problems.join('\n')}`
    );
  }
  return expected.size;
}

async function runMain() {
  const flags = parseFlags(process.argv.slice(2));
  const check = flags.check === true;
  const htmlOnly = flags['html-only'] === true;
  const outDir = typeof flags.out === 'string' ? resolve(REPO, flags.out) : null;
  if (check && !htmlOnly && outDir) {
    throw new Error('--check with --out: check mode verifies the committed file only');
  }
  const apiDirName = String(flags['api-dir'] ?? DEFAULT_API_DIR);
  const mdPath = resolve(REPO, apiDirName, 'API.md');

  if (!htmlOnly) {
    const data = await assembleData(flags);
    const md = await formatMarkdown(renderMarkdown(data), mdPath);
    const count = await syncExportSources(data, resolve(dirname(mdPath), '..'), check);
    console.log(`api index: ${count} export descriptions ${check ? 'verified' : 'generated'}`);
    if (check) {
      const committed = existsSync(mdPath) ? norm(readFileSync(mdPath, 'utf8')) : '';
      if (committed !== norm(md)) {
        console.error('docs/api/API.md is STALE. Run `bun run docs:api-index`.');
        process.exit(1);
      }
      console.log(
        `docs/api/API.md is up to date (${data.totals.entries.toLocaleString('en-US')} entries across ${data.totals.packages} indexed surfaces).`
      );
    } else {
      writeFileSync(mdPath, norm(md));
      console.log(
        `api index: ${data.totals.entries.toLocaleString('en-US')} entries across ${data.totals.packages} indexed surfaces → ${mdPath}`
      );
    }
  }
  if (outDir) {
    if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });
    const data = await assembleData(flags);
    const themeMod = await import('./site-theme.mjs');
    const html = renderHtml(data, { themeCss: themeMod.THEME_CSS });
    writeFileSync(join(outDir, 'API.html'), html);
    console.log(`api index: wrote ${join(outDir, 'API.html').split('\\').join('/')}`);
  }
}

/** Parse `--flag`, `--flag=value` and bare arguments. */
export function parseFlags(argv) {
  return Object.fromEntries(
    argv.map((a) => {
      const m = a.match(/^--([^=]+)(?:=(.*))?$/);
      return m ? [m[1], m[2] ?? true] : [a, true];
    })
  );
}

const isMain =
  process.argv[1] && resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1]);
if (isMain) {
  runMain()
    .then(() => {
      // One-shot CLI: exit explicitly, whatever pending handles the runtime holds (a
      // Windows Bun run of this script otherwise stays alive after the work is done).
      process.exit(0);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
