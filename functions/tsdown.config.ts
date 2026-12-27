import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import MagicString, { Bundle } from 'magic-string';
import { defineConfig } from 'tsdown';

export default defineConfig({
  plugins: [
    {
      name: 'workspace-domains',
      /**
       * A runtime star over an external package prevents consumers from dropping
       * unused code. Expand it from each source barrel while leaving tsc to
       * forward the original declaration, including types.
       */
      load(id) {
        if (!id.replaceAll('\\', '/').endsWith('/functions/src/index.ts')) return;
        const entry = new MagicString(readFileSync(id, 'utf8'), { filename: id });
        const domains = new Map([
          ['@danielsimonjr/mathts-signal/internal/domain', '../../signal/src/signal/index.ts'],
          ['@danielsimonjr/mathts-image', '../../image/src/index.ts'],
        ]);
        for (const stmt of this.parse(entry.original, { lang: 'ts' }).body) {
          if (stmt.type !== 'ExportAllDeclaration') continue;
          const domain = stmt.source.value;
          const source = domains.get(domain);
          if (!source) continue;
          const barrel = resolve(dirname(id), source);
          this.addWatchFile(barrel);
          const names: string[] = [];
          for (const node of this.parse(readFileSync(barrel, 'utf8'), { lang: 'ts' }).body) {
            if (node.type !== 'ExportNamedDeclaration' || node.exportKind === 'type') continue;
            for (const spec of node.specifiers) {
              if (spec.exportKind === 'type') continue;
              names.push(
                spec.exported.type === 'Identifier' ? spec.exported.name : spec.exported.value
              );
            }
          }
          entry.overwrite(stmt.start, stmt.end, `export { ${names.join(', ')} } from '${domain}';`);
        }
        return {
          code: entry.toString(),
          map: entry.generateMap({ hires: true, includeContent: true }),
        };
      },
    },
    // Separate chunks move the namespace initializer past activation and change
    // shared bindings. Present one module to the bundler and map each source.
    {
      name: 'factory-registry',
      /** Combine registry sources in activation order and track each file for watch builds. */
      load(id) {
        if (!id.replaceAll('\\', '/').endsWith('/src/factories/index.ts')) return;
        const bundle = new Bundle();
        const read = (file: string) => {
          this.addWatchFile(file);
          return new MagicString(readFileSync(file, 'utf8'), { filename: file });
        };
        const entry = read(id);
        const registry = dirname(id);
        const dependencies = read(resolve(registry, 'dependencies.ts'));
        dependencies.replaceAll(/^export /gm, 'import ');
        bundle.addSource(dependencies);
        // The entry re-exports each tier once. Named imports share local bindings.
        for (const node of this.parse(entry.original, { lang: 'ts' }).body) {
          if (node.type === 'ImportDeclaration' && node.specifiers.length) {
            if (!node.source.value.startsWith('./'))
              this.error('Add factory imports to dependencies.ts');
            entry.remove(node.start, node.end);
            continue;
          }
          if (
            (node.type !== 'ExportNamedDeclaration' && node.type !== 'ImportDeclaration') ||
            !node.source
          )
            continue;
          const part = read(resolve(registry, node.source.value.replace(/\.js$/, '.ts')));
          const names = new Set(
            node.type === 'ExportNamedDeclaration'
              ? node.specifiers.map((s) =>
                  s.exported.type === 'Identifier' ? s.exported.name : s.exported.value
                )
              : []
          );
          // Remove links between parts and private exports that later tiers use.
          for (const stmt of this.parse(part.original, { lang: 'ts' }).body) {
            if (stmt.type === 'ImportDeclaration' && !stmt.source.value.startsWith('.')) {
              this.error('Add factory imports to dependencies.ts');
            }
            if (
              stmt.type === 'ImportDeclaration' ||
              (stmt.type === 'ExportNamedDeclaration' &&
                !stmt.declaration &&
                !stmt.specifiers.some((s) =>
                  names.has(s.exported.type === 'Identifier' ? s.exported.name : s.exported.value)
                ))
            ) {
              part.remove(stmt.start, stmt.end);
            }
          }
          bundle.addSource(part);
          entry.remove(node.start, node.end);
        }
        bundle.addSource(entry);
        return {
          code: bundle.toString(),
          map: bundle.generateMap({ hires: true, includeContent: true }),
        };
      },
    },
  ],
  entry: {
    index: 'src/index.ts',
    'cas/index': '../cas/src/domain/index.ts',
    'subpath-evaluate': 'src/subpath-evaluate.ts',
    dot: 'src/matrix-functions/dot-traversal.ts',
    'factories/internal': 'src/factories/internal.ts',
    'matrix/kron-arrays': 'src/matrix-functions/kron-arrays.ts',
    'statistics/ordered-reductions': 'src/statistics/ordered-reductions.ts',
    'scalar-batch-parallel': 'src/scalar/scalar-batch-parallel.ts',
    'scalar-batch.worker': 'src/scalar/scalar-batch.worker.ts',
  },
  format: 'esm',
  fixedExtension: false,
  dts: false,
  // Source maps already identify each file. Omit region banners without rewriting worker kernels.
  inputOptions: { experimental: { attachDebugInfo: 'none' } },
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
  sourcemap: true,
});
