import { readFileSync } from 'node:fs';
import { resolve, dirname, join } from 'node:path';
import MagicString, { Bundle } from 'magic-string';
import { defineConfig } from 'tsdown';

export default defineConfig({
  // Separate chunks move the namespace initializer past activation and change
  // shared bindings. Present one module to the bundler and map each source.
  // Worker kernels serialize functions by name. Vite needs local bindings, but
  // bundling those aliases renames the declarations. Compile the scalar sections
  // in barrel order as one scope, with the original core binding and f64 type.
  plugins: [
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
    {
      name: 'special-scalar-scope',
      /** Load the scalar sections in one scope to preserve serialized function names. */
      load(id) {
        if (!id.replaceAll('\\', '/').endsWith('/src/wasm/special/scalars.ts')) return;
        const barrel = readFileSync(id, 'utf8');
        const sections = barrel.matchAll(/^export \* from '\.\/([\w-]+)\.js';/gm);
        return Array.from(sections, ([, name]) => {
          const file = join(dirname(id), name + '.ts');
          this.addWatchFile(file);
          const source = readFileSync(file, 'utf8');
          if (name === 'sin-pi-gamma') return source;
          const start = source.indexOf('// ===');
          if (start < 0 || source.slice(0, start).includes('export '))
            throw new Error('Missing scalar section in ' + file);
          return source.slice(start);
        }).join('\n');
      },
    },
  ],
  entry: {
    index: 'src/index.ts',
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
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
  sourcemap: true,
});
