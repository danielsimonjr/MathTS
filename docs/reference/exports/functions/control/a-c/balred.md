# balred

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/reduction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/reduction.ts)

**Surfaces:** functions export

**Usage**

```ts
balred(sys: LtiModelInput, orders: number, options?: BalredOptions): StateSpaceModel
balred(sys: LtiModelInput, orders: readonly number[], options?: BalredOptions): StateSpaceModel[]
balred(sys: LtiModelInput, orders: number | readonly number[], options: BalredOptions = {}): StateSpaceModel | StateSpaceModel[]
```

**See Also:** [`balreal`](balreal.md) · [`ctrbf`](ctrbf.md) · [`minreal`](../l-m/minreal.md) · [`modred`](../l-m/modred.md) · [`obsvf`](../n-o/obsvf.md) · [`sminreal`](../s-1/sminreal.md)
<!-- END GENERATED -->

Balanced model-order reduction.

## Details

- Unstable modes are kept, and the stable part is balanced before its states with the smallest Hankel singular values are eliminated.
- `orders` counts all states, and a list of orders returns one model per order.
- `options.method` is `'matchdc'` (default), which keeps the DC gain, or `'truncate'`, which drops the states.
- A two-state model reduced to one state reports one state.

## Examples

### Basic Examples

```ts
balred(
  ss(
    [
      [-1, 0],
      [0, -2],
    ],
    [[1], [1]],
    [[1, 1]],
    [[0]]
  ),
  1,
  { method: 'truncate' }
).states; // => 1
```

## See Also

[`balreal`](balreal.md), [`modred`](../l-m/modred.md), [`minreal`](../l-m/minreal.md), [`hsvd`](../e-h/hsvd.md).
