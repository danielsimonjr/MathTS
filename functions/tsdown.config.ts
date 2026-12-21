import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import MagicString, { Bundle } from 'magic-string';
import { defineConfig } from 'tsdown';

const options = {
  format: 'esm',
  fixedExtension: false,
  dts: false,
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
  sourcemap: true,
} as const;

const implementation = defineConfig({
  ...options,
  // Separate chunks move the namespace initializer past activation and change
  // shared bindings. Present one module to the bundler and map each source.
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
  ],
  entry: {
    index: 'src/index.ts',
    'subpath-evaluate': 'src/subpath-evaluate.ts',
    'factories/internal': 'src/factories/internal.ts',
    'matrix/kron-arrays': 'src/matrix-functions/kron-arrays.ts',
    'scalar-batch-parallel': 'src/scalar/scalar-batch-parallel.ts',
    'scalar-batch.worker': 'src/scalar/scalar-batch.worker.ts',
  },
  // Strip output whitespace while preserving names and expressions for worker serialization.
  minify: { compress: false, mangle: false, codegen: { removeWhitespace: true } },
});

// Keep direct re-exports intact. Minification emits each name twice as an import and an export.
export default defineConfig([
  implementation,
  {
    ...options,
    entry: {
      dot: 'src/matrix-functions/dot-traversal.ts',
      'statistics/ordered-reductions': 'src/statistics/ordered-reductions.ts',
    },
  },
]);
