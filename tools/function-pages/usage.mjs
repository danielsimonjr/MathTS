/** Recover complete public call signatures only where the compact inventory can lose them. */
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript-parser';

// The inventory limits each record to eight signatures. Its 240-character
// cutoff and the TypeScript printer can both leave ellipses in a signature.
// Rest parameters and tuple spreads are valid and must stay intact.
function truncated(text) {
  return text.endsWith('...') || text.includes('<...>') || /\.\.\. \d+ more \.\.\./.test(text);
}

/** Identify records whose compact inventory may omit public overloads or types. */
export function needsUsage(record) {
  const signatures = record.signatures ?? [];
  return signatures.length === 0 || signatures.length >= 8 || signatures.some(truncated);
}

/** Resolve the emitted declaration file, including the bundled assembly helpers. */
export function declarationPath(record) {
  if (record.package === 'assembly' && !record.sourceFile) return 'assembly/build/mathts.d.ts';
  const file = record.sourceFile;
  if (!file || !/^[a-z-]+\/src\/[\w/-]+\.ts$/.test(file))
    throw new Error('No declaration path for ' + record.name);
  // The functions host emits both source trees under one declaration root.
  if (file.startsWith('functions/src/') || file.startsWith('cas/src/domain/'))
    return 'functions/dist/declarations/' + file.replace(/\.ts$/, '.d.ts');
  return file.replace('/src/', '/dist/').replace(/\.ts$/, '.d.ts');
}

const key = (r) => declarationPath(r) + '#' + r.name;

// Use the same declaration resolution as the architecture inventory. Public
// .d.ts files omit private implementation signatures of overloaded functions.
// Keep the checker local. Only plain strings survive once all gaps are filled.
function resolveUsage(root, records) {
  const files = [...new Set(records.map((r) => join(root, declarationPath(r))))].sort();
  for (const file of files)
    if (!existsSync(file))
      throw new Error('Missing ' + file + '. Run bun run build before generating function pages.');
  const program = ts.createProgram(files, {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    skipLibCheck: true,
    noEmit: true,
    types: [],
  });
  const checker = program.getTypeChecker();
  const result = new Map();
  for (const r of records) {
    const file = program.getSourceFile(join(root, declarationPath(r)));
    const mod = file && checker.getSymbolAtLocation(file);
    let symbol = mod && checker.getExportsOfModule(mod).find((s) => s.name === r.name);
    if (!symbol) throw new Error('No public declaration for ' + key(r));
    if (symbol.flags & ts.SymbolFlags.Alias) symbol = checker.getAliasedSymbol(symbol);
    const type = checker.getTypeOfSymbol(symbol);
    const lines = checker.getSignaturesOfType(type, ts.SignatureKind.Call).map((sig) => {
      // Print in the signature's scope so mapped types keep their local aliases.
      // Expanding large generic types such as TypedResult can exhaust the heap.
      const text = checker.signatureToString(
        sig,
        sig.getDeclaration() ?? symbol.valueDeclaration,
        ts.TypeFormatFlags.NoTruncation | ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope
      );
      return text.replace(/\s+/g, ' ').trim();
    });
    if (!lines.length || lines.some(truncated))
      throw new Error('Incomplete public signatures for ' + key(r));
    result.set(key(r), lines);
  }
  return result;
}

/** Load the complete declaration set once, on the first incomplete usage entry. */
export function usageReader(root, loadRecords) {
  let cache;
  return (record) => {
    if (!needsUsage(record)) return record.signatures;
    cache ??= resolveUsage(root, loadRecords().filter(needsUsage));
    const lines = cache.get(key(record));
    if (!lines) throw new Error('Missing usage record for ' + record.name);
    return lines;
  };
}
