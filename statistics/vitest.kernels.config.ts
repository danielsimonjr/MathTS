import { defineConfig } from 'vitest/config';

// The functions package imports the built kernels (`@danielsimonjr/mathts-statistics/kernels`,
// `dist/native.js`). For this suite that subpath resolves to `src/native.ts`
// instead, so coverage measures the kernel source that this package owns. The functions suite exercises every kernel through the public API.
export default defineConfig({
  resolve: {
    alias: [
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
      // Only the kernel sources: the facade files (index, internal, partition-select-core) were
      // never part of the kernels coverage floor, and bun reports index.ts itself. The
      // declaration stub is build-time only.
      include: ['src/**/*.ts'],
      exclude: [
        'src/index.ts',
        'src/internal.ts',
        'src/partition-select-core.ts',
        'src/functions-peer-stub.d.ts',
      ],
      reportsDirectory: 'coverage',
    },
  },
});
