import { defineConfig } from 'vitest/config';

// The functions package imports the built kernels (`@danielsimonjr/mathts-statistics/kernels`,
// `dist/native.js`). For this suite that subpath resolves to `src/native.ts`
// instead, so coverage measures the kernel source that this package owns. The functions suite exercises every kernel through the public API.
export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^@danielsimonjr\/mathts-statistics\/internal\/analysis$/,
        replacement: new URL('./src/analysis.ts', import.meta.url).pathname,
      },
      {
        find: /^@danielsimonjr\/mathts-statistics\/kernels$/,
        replacement: new URL('./src/native.ts', import.meta.url).pathname,
      },
    ],
  },
  test: {
    testTimeout: 30_000,
    hookTimeout: 30_000,
    include: ['tests/**/*.test.ts', '../functions/tests/statistics/**/*.test.ts'],
    exclude: [
      '**/*.browser.test.ts',
      'node_modules/**',
      '../functions/tests/statistics/inference/statistical-models-1873.test.ts',
    ],
    globals: false,
    environment: 'node',
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      // Measure the kernels and analysis code here. Bun covers the public facade.
      // The coverage gate checks each group in the merged report.
      include: ['src/**/*.ts'],
      exclude: ['src/index.ts', 'src/internal.ts', 'src/partition-select-core.ts'],
      reportsDirectory: 'coverage',
    },
  },
});
