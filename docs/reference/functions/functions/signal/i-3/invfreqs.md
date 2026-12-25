# invfreqs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/rational-fit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/rational-fit.ts)

**Surfaces:** functions export

**Usage**

```ts
invfreqs(h: unknown, w: SignalInput, nb: number, na: number, opts?: InvfreqOptions): RationalFilter
```

**See Also:** [`invfreqz`](invfreqz.md) · [`prony`](../p-2/prony.md) · [`stmcb`](../s-2/stmcb.md)
<!-- END GENERATED -->

Analog filter for a frequency response.

## Details

- `invfreqs(h, w, nb, na, opts?)` fits `B(s) / A(s)` in descending powers of `s` (`a[0] = 1`) to the complex response `h` at the angular frequencies `w` in rad/s.
- The method is that of `invfreqz`; the frequencies are scaled inside, so large values keep the system well conditioned.
- Options: `weights`, `iterations` and `tolerance` as for `invfreqz`.

## Examples

### Basic Examples

```ts
const w = [0, 2, 4];
const h = w.map((v) => new Complex(1, 0.5 * v));
invfreqs(h, w, 1, 0).b; // => [0.5, 1]
```

## See Also

[`invfreqz`](invfreqz.md) fits a digital filter, and [`stmcb`](../s-2/stmcb.md) fits a time response instead.
