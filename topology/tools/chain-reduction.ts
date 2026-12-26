/** From the repository root run bun topology/tools/chain-reduction.ts. */
import { strict as assert } from 'node:assert';
import {
  barycentricSubdivision,
  chainHomology,
  projectivePlaneComplex,
  simplicialChains,
  simplicialComplex,
  type SimplicialComplex,
} from '../src/index.js';
import { cancelSimplices } from '../src/reduction.js';

function measure(name: string, complex: SimplicialComplex) {
  const before = complex.levels.map((level) => level.length);
  const reduced = cancelSimplices(complex);
  const after = reduced.map((c) => c.columns);
  const expected = chainHomology(reduced);
  function time(run: () => unknown) {
    const samples: number[] = [];
    for (let i = 0; i < 6; i++) {
      const start = performance.now();
      const result = run();
      if (i) samples.push(performance.now() - start);
      assert.deepEqual(result, expected);
    }
    return samples.sort((a, b) => a - b)[2].toFixed(2);
  }
  const raw = before.every((n) => n <= 128)
    ? time(() => chainHomology(simplicialChains(complex)))
    : 'over cap';
  const compact = time(() => chainHomology(cancelSimplices(complex)));
  console.log(name, before.join('/'), after.join('/'), raw, compact);
}
console.log('complex input-ranks final-ranks dense-ms compact-ms');
for (const n of [32, 64, 128, 4096])
  measure('cycle-' + n, simplicialComplex(Array.from({ length: n }, (_, i) => [i, (i + 1) % n])));
const plane = projectivePlaneComplex();
measure('RP2', plane);
measure('sd-RP2', barycentricSubdivision(plane));
measure('sd2-RP2', barycentricSubdivision(barycentricSubdivision(plane)));
