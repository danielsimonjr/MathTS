# deBruijnSequence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/combinatorics/counting-structures.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/combinatorics/counting-structures.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
deBruijnSequence(k: number, n: number): number[]
deBruijnSequence(alphabet: string, n: number): string
deBruijnSequence<T>(alphabet: readonly T[], n: number): T[]
deBruijnSequence<T>(alphabetOrK: number | string | readonly T[], n: number): number[] | string | T[]
```

**See Also:** [`bellY`](../a-b/bellY.md) · [`cycleIndexPolynomial`](cycleIndexPolynomial.md) · [`finiteAbelianGroupCount`](../f-g/finiteAbelianGroupCount.md) · [`finiteGroupCount`](../f-g/finiteGroupCount.md) · [`groupings`](../f-g/groupings.md) · [`karyTree`](../h-m/karyTree.md)
<!-- END GENERATED -->

Generate a cyclic de Bruijn sequence that contains every n-word exactly once.

## Details

- `deBruijnSequence(k, n)` uses the alphabet `0..k-1` and returns a sequence of length `k^n`; consecutive cyclic windows of length `n` are all distinct.
- An array alphabet returns an array over those symbols and a string alphabet returns a string.
- It uses the Fredricksen–Kessler–Maiorana Lyndon-word algorithm; `k^n` must not exceed 1,000,000.

## Examples

### Basic Examples

```ts
deBruijnSequence(2, 3); // => [0, 0, 0, 1, 0, 1, 1, 1]
deBruijnSequence('ab', 2); // => "aabb"
```

### Scope

```ts
deBruijnSequence(2, 0); // => []
deBruijnSequence([0, 1], 2); // => [0, 0, 1, 1]
```

## See Also

[`grayCode`](../../numbertheory/f-h/grayCode.md) for another exhaustive binary sequence and [`permutationsGen`](../../numbertheory/p-q/permutationsGen.md) for explicit tuples.
