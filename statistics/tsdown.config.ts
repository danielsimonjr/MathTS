import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { defineConfig } from 'tsdown';
export default defineConfig({
  fixedExtension: false,
  dts: false,
  outputOptions: { comments: { legal: true, annotation: true, jsdoc: false } },
  sourcemap: true,
  plugins: [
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
  entry: ['src/internal.ts'],
  format: 'esm',
  deps: { neverBundle: ['@danielsimonjr/mathts-statistics/internal'] },
});
