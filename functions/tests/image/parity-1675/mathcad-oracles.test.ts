/**
 * Mathcad image functions (#1674, #1675) against scipy, scikit-image, PyWavelets and the
 * definitions of the PTC help; see mathcad-image-ref.py.
 */
import { loadFixture, runCases } from '../parity-1674/oracle-cases.js';

runCases(
  'Mathcad image functions',
  loadFixture(new URL('./mathcad-image-ref.json', import.meta.url))
);
