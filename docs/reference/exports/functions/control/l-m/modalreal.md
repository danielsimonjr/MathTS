# modalreal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/block-schur.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/block-schur.ts)

**Surfaces:** functions export

**Usage**

```ts
modalreal(sys: LtiModelInput, options: ModalRealizationOptions = {}): ModalRealizationResult
```

**See Also:** [`bdschur`](../a-c/bdschur.md)
<!-- END GENERATED -->

Modal realization with a block-diagonal state matrix.

## Details

- A simple real mode gives a `1 x 1` block, and a simple complex pair `sigma +/- j omega` gives `[sigma omega; -omega sigma]`.
- Nearly repeated modes share one Schur block, so the transformation stays well conditioned.
- Returns `{ sys, blks, TL, TR }` with `A_modal = TL A TR`.
- `options.condmax` bounds the condition of the transformation.

## Examples

### Basic Examples

```ts
modalreal(
  ss(
    [
      [-1, 1],
      [0, -2],
    ],
    [[1], [1]],
    [[1, 0]],
    [[0]]
  )
).blks; // => [1,1]
```

## See Also

[`bdschur`](../a-c/bdschur.md), [`canon`](../a-c/canon.md), [`prescale`](../p-r/prescale.md).
