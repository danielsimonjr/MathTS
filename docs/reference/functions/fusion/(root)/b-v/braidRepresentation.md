# braidRepresentation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-fusion`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/README.md)

**Source:** [`fusion/src/invariants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/fusion/src/invariants.ts)

**Surfaces:** package root

**Usage**

```ts
braidRepresentation(m: ModularCategory, particle: number, strands: number, total: number, word: readonly number[]): { paths: number[][]; matrix: C[][]; }
```

**See Also:** [`lensSpaceWRT`](lensSpaceWRT.md) · [`pairedTuraevViro`](pairedTuraevViro.md) · [`turaevViro`](turaevViro.md)
<!-- END GENERATED -->

Compute a braid matrix for identical particles with fixed total charge.

## Details

Inputs give the particle, strand count, total charge and signed one-based braid generators. Matrices act on rows in the listed order. The limits are 32 strands, 64 paths and 256 letters.

## Examples

### Basic Examples

```ts
const b = braidRepresentation(isingCategory(), 1, 3, 1, [1, 2, 1]);
b.paths.length; // => 2
```

### Properties and Relations

A crossing followed by its inverse acts as the identity.

```ts
const b = braidRepresentation(fibonacciCategory(), 1, 3, 1, [2, -2]);
b.matrix[0][0].equals(1n); // => true
b.matrix[1][0].equals(0n); // => true
```

### Applications

Check the three-strand braid relation with [`braidEqual`](../../../knots/%28root%29/a-m/braidEqual.md). The two words
also act by the same exact matrix on the Ising fusion space with total charge σ.

```ts
const { braidEqual } = await import('@danielsimonjr/mathts-knots');
const a = [1, 2, 1];
const b = [2, 1, 2];
braidEqual(3, a, b); // => true
const m = isingCategory();
const x = braidRepresentation(m, 1, 3, 1, a).matrix;
const y = braidRepresentation(m, 1, 3, 1, b).matrix;
x.every((row, i) => row.every((v, j) => v.equals(y[i][j]))); // => true
```
