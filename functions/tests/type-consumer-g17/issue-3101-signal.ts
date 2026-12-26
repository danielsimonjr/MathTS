import { freqz, zpk2tf, type FrequencyResponse } from '@danielsimonjr/mathts-functions';
import * as signal from '@danielsimonjr/mathts-signal';
import type { Matrix } from '../../types/index.js';

// Both surfaces accept the original matrix contract, even without bridge-only fields.
declare const roots: Matrix;
const native: signal.TransferFunction = zpk2tf(roots, roots);
const standalone: signal.TransferFunction = signal.zpk2tf(roots, roots);
const responses: FrequencyResponse[] = [freqz(roots, roots), signal.freqz(roots, roots)];
for (const { h, w } of responses) {
  if (!Array.isArray(h)) {
    const count: number = h.toArray().length;
    const density: number = h.density();
    void [count, density];
  }
  if (!Array.isArray(w)) {
    const matrix: Matrix = w;
    void matrix;
  }
}
void [native, standalone];
