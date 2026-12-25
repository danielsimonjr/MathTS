# canon

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/canonical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/canonical.ts)

**Surfaces:** functions export

**Usage**

```ts
canon(sys: LtiModelInput, type: 'modal' | 'companion' = 'modal', condmax = 1e8): CanonicalFormResult
```

**See Also:** [`augstate`](augstate.md) · [`compreal`](compreal.md) · [`drss`](../d/drss.md) · [`dsort`](../d/dsort.md) · [`esort`](../e-h/esort.md) · [`imp2exp`](../i-k/imp2exp.md) · [`prescale`](../p-r/prescale.md) · [`rss`](../p-r/rss.md)
<!-- END GENERATED -->

Canonical realization of a model.

## Details

- `'modal'` (default) gives a block-diagonal `A` with `1 x 1` real modes and `[sigma omega; -omega sigma]` blocks for complex pairs.
- `'companion'` puts the characteristic polynomial in the last column of `A`, with `B` starting at the first unit vector; the pair of `A` and the first input must be controllable, and the form is often badly conditioned.
- `condmax` bounds the condition of the modal transformation and defaults to `1e8`.
- Returns `{ sys, T }` with `x_canonical = T x`.

## Examples

### Basic Examples

```ts
const r = canon(
  ss(
    [
      [0, 1],
      [-2, -3],
    ],
    [[0], [1]],
    [[1, 0]],
    [[0]]
  ),
  'companion'
);
r.sys.A; // => [[0,-2],[1,-3]]
r.T.length; // => 2
```

## See Also

[`compreal`](compreal.md), [`modalreal`](../l-m/modalreal.md), [`ss2ss`](../s-1/ss2ss.md).
