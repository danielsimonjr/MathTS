# @danielsimonjr/mathts-algebra

Exact sparse Laurent polynomials over the integers and rationals. This ESM workspace depends on MathTS core for Fraction.

```ts node
import { quantumBinomial, formatLaurent, evaluateLaurent } from '@danielsimonjr/mathts-algebra';

const p = quantumBinomial(4, 2);
formatLaurent(p); // 'q^4 + q^2 + 2 + q^-2 + q^-4'
evaluateLaurent(p, [1n]).numerator; // 6n
```

Use `laurent(['x','y'], [[[1,-2],3n]])` for 3 times x divided by y squared.
Pass the same variable order to both operands. For API details, conventions and computational limits see the
[algebra reference](https://github.com/danielsimonjr/MathTS/blob/main/docs/api/algebra.md).
