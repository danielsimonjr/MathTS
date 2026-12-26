// Numerical assertions recorded in MathTS #3048, matched to the declarations below.
// Independent braid inputs. No upstream diagram data, Lean code or prose is embedded.
export const source = {
  repository: 'formal-math-library/quantum-topology',
  commit: '4934c65b02a1a91fbdcd7ddc4a69bfd1e335ccbf',
  path: 'library/Canon/LinkPoly/Jones/Sanity.lean',
  orientation: 'All braid strands downward, positive generators left over right',
  variable: 'T = t^(1/2) = A^(-2)',
  normalization: '(-A^3)^(-w) times the bracket with delta^(circuits-1), unknot 1',
} as const;

export const vectors = [
  {
    declaration: 'LinkPoly.JonesSanity.jones_trefoilLeft',
    strands: 2,
    word: [-1, -1, -1],
    signs: [-1, -1, -1],
    terms: [
      [-2, 1n],
      [-6, 1n],
      [-8, -1n],
    ],
  },
  {
    declaration: 'LinkPoly.JonesSanity.jones_trefoilRight',
    strands: 2,
    word: [1, 1, 1],
    signs: [1, 1, 1],
    terms: [
      [8, -1n],
      [6, 1n],
      [2, 1n],
    ],
  },
  {
    declaration: 'LinkPoly.JonesSanity.jones_figureEight',
    strands: 3,
    word: [1, -2, 1, -2],
    signs: [1, -1, 1, -1],
    terms: [
      [4, 1n],
      [2, -1n],
      [0, 1n],
      [-2, -1n],
      [-4, 1n],
    ],
  },
  {
    declaration: 'LinkPoly.JonesSanity.jones_hopfPositive',
    strands: 2,
    word: [1, 1],
    signs: [1, 1],
    terms: [
      [5, -1n],
      [1, -1n],
    ],
  },
  {
    declaration: 'LinkPoly.JonesSanity.jones_hopfNegative',
    strands: 2,
    word: [-1, -1],
    signs: [-1, -1],
    terms: [
      [-1, -1n],
      [-5, -1n],
    ],
  },
] as const;
