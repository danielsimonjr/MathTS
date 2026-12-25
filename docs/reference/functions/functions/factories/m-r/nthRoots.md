# nthRoots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-04.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-04.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nthRoots(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
nthRoots(...args: unknown[]): unknown
```

**See Also:** [`concat`](../a-c/concat.md) · [`csAmd`](../a-c/csAmd.md) · [`csCounts`](../a-c/csCounts.md) · [`csSqr`](../a-c/csSqr.md) · [`csSymperm`](../a-c/csSymperm.md) · [`inv`](../i-l/inv.md) · [`isInteger`](../i-l/isInteger.md) · [`lsolve`](../i-l/lsolve.md)
<!-- END GENERATED -->

All n-th roots of a value.

## Details

- `nthRoots(x, n)` returns the `n` roots of `x^n = 1` scaled by the principal root of `x`, as an array of `Complex`; `n` defaults to `2`.
- A real positive base keeps a real principal root among them (`nthRoots(16, 2)` holds `4` and `-4`), and a negative or complex base rotates into the complex half-plane.
- The roots come out in counter-clockwise order starting at the principal root.

## Examples

### Basic Examples

```ts
nthRoots(16, 2).map((z) => z.re); // => [4,-4]
const z3 = nthRoots(27, 3);
z3[0].re; // => 3
z3[1].im; // => 2.598076211353316
```

## See Also

[`complex`](../a-c/complex.md) builds the roots of a complex base and [`pow`](../../../arithmetic/arith-dispatch/m-s/pow.md) raises one back, matching the round trip.
