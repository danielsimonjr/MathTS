import { describe, it, expect } from 'vitest';
import * as matrixPkg from '@danielsimonjr/mathts-matrix';
import { spsolve, lsqr, lobpcg, symrcm, diags } from '../src/index.js';

describe('@danielsimonjr/mathts-linalg sparse re-exports (#1706)', () => {
  it('re-exports the exact canonical bindings from @danielsimonjr/mathts-matrix', () => {
    expect(spsolve).toBe(matrixPkg.spsolve);
    expect(lsqr).toBe(matrixPkg.lsqr);
    expect(lobpcg).toBe(matrixPkg.lobpcg);
    expect(symrcm).toBe(matrixPkg.symrcm);
    expect(diags).toBe(matrixPkg.diags);
  });
});
