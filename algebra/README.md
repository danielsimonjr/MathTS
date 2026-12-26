# @danielsimonjr/mathts-algebra

Exact sparse Laurent polynomials over the integers and rationals. This ESM workspace uses MathTS core for Fraction and matrix for integer normal forms.

```ts node
import { quantumBinomial, formatLaurent, evaluateLaurent } from '@danielsimonjr/mathts-algebra';

const p = quantumBinomial(4, 2);
formatLaurent(p); // 'q^4 + q^2 + 2 + q^-2 + q^-4'
evaluateLaurent(p, [1n]).numerator; // 6n
```

Use `laurent(['x','y'], [[[1,-2],3n]])` for 3 times x divided by y squared.
Pass the same variable order to both operands. For API details, conventions and computational limits see the
[algebra reference](https://github.com/danielsimonjr/MathTS/blob/main/docs/api/algebra.md).

Young tableaux and finite orders use integer labels. A partition lists row lengths in weakly decreasing order. Poset elements are numbered from zero.

```ts node
import {
  standardTableauCount,
  littlewoodRichardson,
  finitePoset,
} from '@danielsimonjr/mathts-algebra';

standardTableauCount([3, 2, 1]); // 16n
littlewoodRichardson([2, 1], [2, 1], [3, 2, 1]); // 2n
finitePoset(3, [
  [0, 1],
  [0, 2],
]).meet(1, 2); // 0
```

For presented groups, positive integers name generators and negative integers name their inverses. Cosets are indexed from zero. All searches have [explicit work limits](https://github.com/danielsimonjr/MathTS/blob/main/docs/api/algebra.md).

```ts node
import { abelianization, toddCoxeter, CyclotomicNumber } from '@danielsimonjr/mathts-algebra';

const s3 = {
  generators: 2,
  relators: [
    [1, 1],
    [2, 2, 2],
    [1, 2, 1, 2],
  ],
};
toddCoxeter(s3, [[1]]).index; // 3
abelianization(s3).torsion; // [2n]
const z = CyclotomicNumber.root(3);
z.mul(z).add(z).add(1n).equals(0n); // true
```

For planar diagrams, closed loops evaluate to q + q⁻¹. Hecke generators have eigenvalues q and −q⁻¹. The normalized Ocneanu trace uses z for positive stabilization.

```ts node
import { hecke, ocneanuTrace, formatLaurent } from '@danielsimonjr/mathts-algebra';

formatLaurent(ocneanuTrace(hecke(2, [1, 1]))); // 'q*z + 1 - q^-1*z'
```
