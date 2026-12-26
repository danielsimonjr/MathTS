// Translated from Lean. Test against the original definitions before use.
// Repository: https://github.com/danielsimonjr/MathTS
// Commit: working tree
// License: MIT

// Lean name: LeanTranslation.natSwap
// Axioms: none
export function property0() {
  let seed = 3046n;
  let checked = 0;
  function draw() {
    seed = (1664525n * seed + 1013904223n) % 4294967296n;
    return seed >> 12n;
  }
  for (let i = 0; i < 128; i++) {
    const x0 = draw();
    const x1 = draw();
    if (!(x0 < x1)) continue;
    const v0 = x0 + x1;
    const v1 = x1 + x0;
    if (v0 !== v1) throw new Error('Lean equality differs at sample ' + i);
    checked++;
  }
  if (!checked) throw new Error('Inconclusive: all samples discarded');
  return { checked, discarded: 128 - checked };
}
