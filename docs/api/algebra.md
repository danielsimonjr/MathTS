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
