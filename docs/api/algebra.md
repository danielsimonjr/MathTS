# Algebra

Import from `@danielsimonjr/mathts-algebra`. Coefficients are exact. For rationals, use `Fraction` from `@danielsimonjr/mathts-core`.

```ts
import { laurent, divideLaurentExact, formatLaurent } from '@danielsimonjr/mathts-algebra';

const f = laurent(
  ['x'],
  [
    [[1], 1n],
    [[-1], -1n],
  ]
);
const g = laurent(
  ['x'],
  [
    [[0], 1n],
    [[-1], -1n],
  ]
);
formatLaurent(divideLaurentExact(f, g, 'Z')); // 'x + 1'
```

| Operation                                 | Contract                                                                                                                                                                                                                                        |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `laurent(variables, terms)`               | Each LaurentTerm is an exponent vector and a bigint or Fraction. The result is a LaurentPolynomial with like powers merged, zeros dropped and terms in descending lexicographic order. Use distinct ASCII identifiers and safe integer powers.  |
| `addLaurent(a,b)`, `subtractLaurent(a,b)` | Variable names and order must match throughout the binary operations.                                                                                                                                                                           |
| `multiplyLaurent(a,b)`                    | Sparse convolution. Throws above one million input pairs or on exponent overflow.                                                                                                                                                               |
| `divideLaurentExact(a,b,ring)`            | Long division with lower bounds from the lowest power of each variable. Throws for zero divisor, nonzero remainder or more than 10,000 quotient terms. Default `'Q'` permits rational coefficients. `'Z'` requires integer inputs and quotient. |
| `evaluateLaurent(a,values)`               | Substitute bigint or Fraction values in variable order. Returns a Fraction. Throws for zero raised to a negative power or absolute exponents above 100,000.                                                                                     |
| `formatLaurent(a)`                        | Print explicit products, rational coefficients and signed powers.                                                                                                                                                                               |
| `quantumInteger(n)`                       | Sum q to the powers n−1, n−3, …, 1−n. The empty sum gives zero.                                                                                                                                                                                 |
| `quantumFactorial(n)`                     | Product of the symmetric integers through n, starting at one. At n = 2 this gives q + q⁻¹. The functions package's QFactorial uses the combinatorial convention 1 + q.                                                                          |
| `quantumBinomial(n,k)`                    | Symmetric factorial ratio, zero for k > n.                                                                                                                                                                                                      |

Quantum indices range from 0 to 32 to bound intermediate products. Evaluate the polynomial directly at q = 1.
The tests use [SageMath 10.6 Laurent polynomial examples](https://github.com/sagemath/sage/blob/10.6/src/sage/rings/polynomial/laurent_polynomial.pyx)
and [quantum group examples](https://github.com/sagemath/sage/blob/10.6/src/sage/algebras/quantum_groups/q_numbers.py).
Reverse ascending display order when comparing coefficients.

## Young tableaux

Use English notation. A shape is a nonincreasing list of positive row lengths, starting with the top row. The empty partition is `[]`. A tableau is an array of rows. Positive integer entries increase weakly across each row and strictly down each column.

```ts node
import {
  hookLengths,
  standardTableauCount,
  rsk,
  inverseRsk,
  schurPolynomial,
  formatLaurent,
} from '@danielsimonjr/mathts-algebra';

hookLengths([2, 1]); // [[3, 1], [1]]
standardTableauCount([2, 1]); // 2n
const { insertion, recording } = rsk([3, 1, 2]);
inverseRsk(insertion, recording).bottom; // [3, 1, 2]
formatLaurent(schurPolynomial([2, 1], ['x', 'y'])); // 'x^2*y + x*y^2'
```

| Operation                                | Result                                                                                                                                                                                              |
| ---------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `hookLengths(shape)`                     | Each cell counts itself, the cells to the right and the cells below.                                                                                                                                |
| `standardTableauCount(shape)`            | Exact bigint from the hook-length formula.                                                                                                                                                          |
| `standardTableaux(shape)`                | All fillings using each integer from one through the size once.                                                                                                                                     |
| `semistandardTableaux(shape,m)`          | All semistandard fillings with entries from 1 to m.                                                                                                                                                 |
| `rsk(word)`, `rsk(top,bottom)`           | Insertion and recording tableaux by ordinary row insertion. A word uses positions 1 through n as the top row. For a biword, the pairs (top[i], bottom[i]) must be sorted lexicographically.         |
| `inverseRsk(insertion,recording)`        | Recover the top and bottom rows from two semistandard tableaux of equal shape. Read the bottom row to recover a word.                                                                               |
| `kostkaNumber(shape,weight)`             | Exact number of semistandard tableaux with weight[i] copies of i+1. A weight of different total size contributes zero.                                                                              |
| `schurPolynomial(shape,variables)`       | Exact Schur polynomial in the given nonempty alphabet. Its coefficients are Kostka numbers.                                                                                                         |
| `littlewoodRichardson(left,right,outer)` | Coefficient of the outer Schur function in the product of the left and right Schur functions. Counts skew tableaux with a lattice reading word, reading each row from right to left, top row first. |

Hook computations and RSK accept up to 4,096 cells or letters. Enumerating fillings, including the counting algorithms for Kostka and Littlewood–Richardson coefficients and Schur expansion, accepts at most 32 cells per partition and 32 letters in the alphabet. Searches throw beyond 100,000 visited states. Explicit tableau lists throw above 10,000 results. Use the hook-length formula when only the number of standard tableaux is needed.

## Finite orders

`finitePoset(size, relations)` builds the strict transitive closure on the labels 0 through size−1, including isolated elements. Each input pair gives a smaller element followed by a larger one. Repeated and transitive comparisons are harmless. The constructor rejects cycles, self-comparisons and sizes outside 0 through 128.

```ts node
import { finitePoset } from '@danielsimonjr/mathts-algebra';

const p = finitePoset(4, [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [0, 3],
]);
p.covers; // [[0, 1], [0, 2], [1, 3], [2, 3]]
p.ranks; // [0, 1, 1, 2]
p.moebius(0, 3); // 1n
p.meet(1, 2); // 0
p.join(1, 2); // 3
p.linearExtensions(); // [[0, 1, 2, 3], [0, 2, 1, 3]]
```

- `covers` lists the directed edges of the Hasse diagram. `leq(a,b)` includes equality.
- `ranks` increases by one across each cover, with minimum zero in each connected component. Inconsistent equations give `null`.
- `moebius(a,b)` returns the interval Möbius function as a bigint and returns zero outside the order.
- `meet(a,b)` and `join(a,b)` return the greatest lower bound and least upper bound, respectively. Each returns `null` when the bound does not exist.
- `linearExtensions(limit)` enumerates all compatible permutations in lexicographic order. A limit from 1 to 10,000 is allowed, defaulting to 10,000. The search throws when another result would exceed the limit.

### Test references

The unit tests pin the SageMath 10.6 examples for
[hooks](https://github.com/sagemath/sage/blob/10.6/src/sage/combinat/partition.py#L3582-L3591),
[fixed-weight tableaux](https://github.com/sagemath/sage/blob/10.6/src/sage/combinat/tableau.py#L6991-L6998),
[RSK](https://github.com/sagemath/sage/blob/10.6/src/sage/combinat/rsk.py#L530-L531),
[Schur functions](https://github.com/sagemath/sage/blob/10.6/src/sage/combinat/sf/schur.py#L127-L129)
and [posets](https://github.com/sagemath/sage/blob/10.6/src/sage/combinat/posets/posets.py#L4184-L4191).
Integration tests compare sums of tableau counts with [OEIS A000085](https://oeis.org/A000085) and sums of their squares with factorials through size ten.
