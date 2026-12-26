# squaresR

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
squaresR(d: number, n: number): number
squaresR(d: number, n: bigint): bigint
squaresR(d: number, n: number | bigint): number | bigint
```

**See Also:** [`cellularAutomaton`](../c-e/cellularAutomaton.md) · [`mersennePrimeExponent`](../m-o/mersennePrimeExponent.md) · [`mersennePrimeExponentQ`](../m-o/mersennePrimeExponentQ.md) · [`partitionsQ`](../p-q/partitionsQ.md) · [`perfectNumber`](../p-q/perfectNumber.md) · [`polygonalNumber`](../p-q/polygonalNumber.md) · [`riemannR`](riemannR.md) · [`rudinShapiro`](rudinShapiro.md)
<!-- END GENERATED -->

Count representations of an integer as a sum of a given number of squares.

## Details

- `squaresR(d, n)` counts ordered integer tuples `(x1, ..., xd)` with `Σ xi^2 = n`, including signs and order.
- It uses exact Jacobi formulas for `d = 2, 4, 6, 8`, Legendre's obstruction for `d = 3`, and theta-series exponentiation for general `d`.
- `d` must be a non-negative integer; negative `n` gives 0, and bigint input gives an exact bigint count.

## Examples

### Basic Examples

```ts
squaresR(2, 5); // => 8
squaresR(4, 10); // => 144
```

### Scope

```ts
squaresR(3, 7); // => 0
squaresR(4, 1); // => 8
```

### Properties and Relations

```ts
squaresR(2, 5n); // => 8n
squaresR(0, 0); // => 1
```

## See Also

[`sumOfTwoSquares`](sumOfTwoSquares.md) for the explicit pairs when `d = 2` and [`isPrimePower`](../i-l/isPrimePower.md) for the structure of represented integers.
