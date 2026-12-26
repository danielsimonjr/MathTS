import { defineConfig } from 'vitest/config';

// Exercise the same source modules through the public and internal statistics entries.
export default defineConfig({
  resolve: {
    alias: [
      {
        find: /^@danielsimonjr\/mathts-statistics\/internal\/analysis$/,
        replacement: new URL('./src/analysis.ts', import.meta.url).pathname,
      },
      {
        find: /^@danielsimonjr\/mathts-statistics$/,
        replacement: new URL('./src/index.ts', import.meta.url).pathname,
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
