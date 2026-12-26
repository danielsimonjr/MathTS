# seifertMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/seifert.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/seifert.ts)

**Surfaces:** package root

**Usage**

```ts
seifertMatrix(strands: number, word: readonly number[]): bigint[][]
```

**See Also:** [`levineTristramSignature`](../a-m/levineTristramSignature.md)
<!-- END GENERATED -->

Compute the integral Seifert form on the canonical surface of a braid closure.

## Details

Each successive pair of bands at the same strand position gives a generator. The closing crossing of each pair fixes the basis order. A tube joining disconnected surfaces adds a zero row and column. The limit is 128 generators.

## Examples

### Basic Examples

```ts
seifertMatrix(2, [1, 1, 1]); // => [[-1n,1n],[0n,-1n]]
```

### Properties and Relations

For the figure-eight knot the symmetric form has determinant minus five.

```ts
const v = seifertMatrix(3, [1, -2, 1, -2]);
const b = v[0][1] + v[1][0];
4n * v[0][0] * v[1][1] - b * b; // => -5n
```
