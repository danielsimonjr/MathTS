/**
 * Vitest twin of tests/dispatch/unary-and-numeric/unary-fast-path.test.ts — vi.mock must live at module top level.
 * Bun's runner does not load `*.vitest-spec.ts` (only `*.test.ts`).
 */
import { vi } from 'vitest';
import {
  buildMockedFunctionsModule,
  buildMockedInternalFactoriesModule,
  type UnaryFastPathGlobal,
} from '../../helpers/unary-fast-path-mock.js';

vi.mock('@danielsimonjr/mathts-functions', async (importOriginal) => {
  const g = globalThis as UnaryFastPathGlobal;
  const orig: Record<string, unknown> = { ...(await importOriginal<Record<string, unknown>>()) };
  return buildMockedFunctionsModule(orig, g);
});

vi.mock('@danielsimonjr/mathts-functions/internal/factories', async (importOriginal) => {
  const g = globalThis as UnaryFastPathGlobal;
  const orig: Record<string, unknown> = { ...(await importOriginal<Record<string, unknown>>()) };
  return buildMockedInternalFactoriesModule(orig, g);
});

const { create, all } = await import('../../../src/index.js');
const { registerUnaryFastPathSuite } = await import('../../helpers/unary-fast-path-suite.js');
await registerUnaryFastPathSuite(create, all);
