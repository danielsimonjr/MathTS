/** Numeric matrix calls for the result classes in #2005. */
const a = [
  [4, 1],
  [2, 3],
];
const b = [
  [4, 1],
  [1, 3],
];
const x = [
  [1, 2],
  [3, 0],
];
const y = [
  [2, 3],
  [4, 0],
];
export default {
  isPrime: [[x]],
  nthRoot: [
    [a, 2],
    [
      a,
      [
        [2, 1],
        [1, 3],
      ],
    ],
  ],
  setCartesian: [[x, y]],
  setDifference: [[x, y]],
  setDistinct: [[x]],
  setIntersect: [[x, y]],
  setSymDifference: [[x, y]],
  setUnion: [[x, y]],
  compareText: [[x, y]],
  equalText: [[x, y]],
  concat: [[x, y]],
  corr: [
    [
      [
        [1, 2],
        [3, 5],
        [4, 9],
      ],
      [
        [2, 1],
        [5, 3],
        [9, 4],
      ],
    ],
  ],
  diff: [[x], [[[1], [2], [4]]]],
  gcd: [
    [x, 2],
    [2, x],
  ],
  kron: [[x, y]],
  lyap: [[a, b]],
  pow: [[b, 2]],
  sqrtm: [[b]],
  sylvester: [[a, b, a]],
};
