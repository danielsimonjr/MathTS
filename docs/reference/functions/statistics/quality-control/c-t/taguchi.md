# taguchi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/quality-control/taguchi.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/quality-control/taguchi.ts)

**Surfaces:** functions export

**Usage**

```ts
taguchi(spec: TaguchiArrayName | number | readonly number[], opts?: TaguchiOptions): number[][]
```

**See Also:** [`mtaguchi`](mtaguchi.md) · [`taguchiDOE`](taguchiDOE.md) · [`taguchiTypes`](taguchiTypes.md)
<!-- END GENERATED -->

Taguchi orthogonal array design matrix (the Mathcad name).

## Details

- `taguchi(spec, opts?)` takes an array name ('L4' to 'L32'), a factor count (with `{ levels }`) or an explicit per-factor level count array such as `[2, 3, 3, 3]`; the runs carry 1-based levels.

## Examples

### Basic Examples

```ts
taguchi('L8').length; // => 8
taguchi('L8')[0]; // => [1, 1, 1, 1, 1, 1, 1]
```

## See Also

[`taguchiDOE`](taguchiDOE.md) builds the labeled object.
