import { simplifyType } from './function-pages/generate-function-pages.mjs';
import { inventoryPairPath } from './reference-paths.mjs';

/**
 * Group public spellings without discarding the actual exports. Runtime values
 * are used only during assembly and never become part of the site data.
 */
function sameBinding(a, b) {
  if (!Object.is(a.value, b.value)) return false;
  const sameName = a.entry.name === b.entry.name;
  const alias =
    a.entry.record?.aliasOf === b.entry.name || b.entry.record?.aliasOf === a.entry.name;
  if (typeof a.value === 'function' || (a.value !== null && typeof a.value === 'object')) {
    return (
      sameName ||
      (a.pkg === b.pkg && (alias || a.entry.name.toLowerCase() === b.entry.name.toLowerCase()))
    );
  }
  // Equal scalars alone say nothing about the source of the declaration.
  const source = a.entry.record?.sourceFile;
  return (
    !!source && source === b.entry.record?.sourceFile && (sameName || (alias && a.pkg === b.pkg))
  );
}

function preference({ entry, pkg }) {
  // Prefer a category page, its home package, and the original spelling.
  const owner = entry.detail ? entry.record?.package : entry.htmlHref.split('/')[2];
  return (
    (entry.detail ? 0 : 16) +
    (owner === pkg.key ? 8 : 0) +
    (entry.record?.aliasOf ? 0 : 4) +
    (/^[a-z]/.test(entry.name) ? 2 : 0) +
    (/[A-Z]/.test(entry.name.slice(1)) ? 1 : 0)
  );
}

function attach(primary, member, relation) {
  const { entry, pkg } = member;
  const target = primary.entry;
  if (entry.htmlHref !== target.htmlHref) {
    entry.previousHtmlHref = entry.htmlHref;
    entry.previousHref = entry.href;
  }
  entry.htmlHref = target.htmlHref;
  if (!target.detail) entry.href = target.href;
  entry.canonical = {
    name: target.name,
    specifier: primary.pkg.surface.specifier,
    relation,
    detail: !!target.detail,
  };
  // Store just the import metadata: pointing back to pkg.categories would create a cycle.
  const { key, npmName, subpath, docPage, surface } = pkg;
  (target.relatedExports ??= []).push({
    entry,
    pkg: { key, npmName, subpath, docPage, surface },
    relation,
  });
}

/** Share standalone references across verified reexports, aliases and singletons. */
export function groupReferencePages(packages, namespaces) {
  const byValue = new Map();
  const classes = new Map();
  for (const [i, pkg] of packages.entries()) {
    for (const cat of pkg.categories) {
      for (const entry of cat.names) {
        const value = namespaces[i][entry.name];
        const row = { entry, pkg, value };
        if (!byValue.has(value)) byValue.set(value, []);
        byValue.get(value).push(row);
        if (entry.detail && entry.record?.kind === 'class' && typeof value === 'function') {
          classes.set(pkg.surface.specifier + '/' + entry.name.toLowerCase(), row);
        }
      }
    }
  }

  for (const rows of byValue.values()) {
    // A reexport can also have a package-local alias. Join through the
    // intervening spelling even if the other package has no alias of its own.
    const remaining = new Set(rows);
    while (remaining.size) {
      const members = [remaining.values().next().value];
      remaining.delete(members[0]);
      for (const current of members) {
        for (const row of remaining) {
          if (!sameBinding(current, row)) continue;
          members.push(row);
          remaining.delete(row);
        }
      }
      members.sort((a, b) => preference(b) - preference(a));
      for (const member of members) member.primary = members[0];
      members[0].members = members;
    }
  }

  for (const rows of byValue.values()) {
    for (const first of rows) {
      if (!first.members) continue;
      // Only the class's own instance qualifies. Similar names on a factory,
      // subclass or unrelated object must never merge those references.
      let owner;
      if (first.entry.detail && first.value !== null && typeof first.value === 'object') {
        for (const { entry, pkg } of first.members) {
          const candidate = classes.get(pkg.surface.specifier + '/' + entry.name.toLowerCase());
          if (candidate && Object.getPrototypeOf(first.value) === candidate.value.prototype) {
            owner = candidate.primary;
            break;
          }
        }
      }
      const primary = owner ?? first;
      for (const member of first.members) {
        if (member === primary) continue;
        const relation = owner
          ? member.pkg === owner.pkg
            ? 'instance'
            : 'reexport'
          : member.entry.name === first.entry.name
            ? 'reexport'
            : 'alias';
        attach(primary, member, relation);
      }
    }
  }
}

/** Former authored page URLs to redirect. A live page must never become a redirect. */
export function categoryAliases(packages) {
  const aliases = new Map();
  const active = new Set();
  for (const pkg of packages) {
    for (const { names } of pkg.categories) {
      for (const entry of names) {
        active.add(entry.htmlHref);
        if (entry.detail || !entry.previousHtmlHref) continue;
        const prior = aliases.get(entry.previousHtmlHref);
        if (prior && prior !== entry.htmlHref)
          throw new Error('Conflicting category alias: ' + entry.previousHtmlHref);
        aliases.set(entry.previousHtmlHref, entry.htmlHref);
      }
    }
  }
  for (const old of aliases.keys()) {
    if (active.has(old)) aliases.delete(old);
  }
  return aliases;
}

function categoryRank({ entry, pkg }) {
  const pair = inventoryPairPath(entry.htmlHref.split('/').slice(2, 4).join('/'));
  const record = entry.record;
  const ownsDeclaration = record && pair === record.package + '/' + record.category;
  return (
    (ownsDeclaration ? 4 : 0) +
    (pair.startsWith(pkg.key + '/') ? 2 : 0) +
    (pkg.key === 'functions' ? 1 : 0)
  );
}

function ownSignatures({ entry, pkg }) {
  const record = entry.record;
  if (!record || record.package !== pkg.key) return [];
  return (record.signatures ?? [])
    .map(simplifyType)
    .filter(
      (sig) =>
        /^[<(]/.test(sig) &&
        !sig.endsWith('...') &&
        !sig.includes('<...>') &&
        !sig.includes('(...args: unknown[])') &&
        !sig.startsWith('(name: string, signatures:')
    )
    .map((sig) => entry.name + sig);
}

/** Keep separate bindings on a shared category page distinct from true reexports. */
export function categoryReferenceImports(packages) {
  const bindings = new Map();
  for (const pkg of packages) {
    for (const { names } of pkg.categories) {
      for (const entry of names) {
        if (entry.canonical || entry.detail) continue;
        if (!bindings.has(entry.htmlHref)) bindings.set(entry.htmlHref, []);
        bindings.get(entry.htmlHref).push({ entry, pkg });
      }
    }
  }
  const result = new Map();
  for (const [href, groups] of bindings) {
    const imports = [];
    groups.sort((a, b) => categoryRank(b) - categoryRank(a));
    for (const group of groups) {
      for (const member of [group, ...(group.entry.relatedExports ?? [])]) {
        const item = { name: member.entry.name, specifier: member.pkg.surface.specifier };
        if (member.relation) item.relation = member.relation;
        if (group !== groups[0]) {
          item.variant = true;
          item.signatures = ownSignatures(member);
        }
        imports.push(item);
      }
    }
    result.set(href, imports);
  }
  return result;
}

/** Return one row per destination in a package, keeping every public spelling available. */
export function packageReferenceRows(pkg) {
  const groups = new Map();
  for (const { names } of pkg.categories) {
    for (const entry of names) {
      if (!groups.has(entry.htmlHref)) groups.set(entry.htmlHref, []);
      groups.get(entry.htmlHref).push(entry);
    }
  }
  return pkg.categories
    .map((cat) => ({
      ...cat,
      names: cat.names.flatMap((entry) => {
        const peers = groups.get(entry.htmlHref);
        if (peers.length === 1) return [entry];
        const first =
          peers.find((n) => !n.canonical) ??
          peers.find((n) => n.name === n.canonical.name) ??
          peers[0];
        return entry === first ? [{ ...entry, also: peers.filter((n) => n !== entry) }] : [];
      }),
    }))
    .filter((cat) => cat.names.length);
}
