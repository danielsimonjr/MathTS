# invfreqz

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/rational-fit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/rational-fit.ts)

**Surfaces:** functions export

**Usage**

```ts
invfreqz(h: unknown, w: SignalInput, nb: number, na: number, opts?: InvfreqOptions): RationalFilter
```

**See Also:** [`invfreqs`](invfreqs.md) · [`prony`](../p-2/prony.md) · [`stmcb`](../s-2/stmcb.md)
<!-- END GENERATED -->

Digital filter for a frequency response.

## Details

- `invfreqz(h, w, nb, na, opts?)` fits `B(z) / A(z)` in ascending powers of `z^-1` (`a[0] = 1`) to the complex response `h` at the frequencies `w` in `[0, π]` rad/sample.
- Without `iterations` it minimizes the linear equation error `sum weights |B(w) - h A(w)|²` (Levi's method). With `iterations` it goes on with damped Gauss–Newton steps on the output error `sum weights |B(w)/A(w) - h|²` and keeps the filter stable.
- Options: `weights` (one non-negative weight per frequency, default 1), `iterations` (Gauss–Newton steps, up to 100000, default 0) and `tolerance` (stop below this step norm, default 0.01).
- `h` is a vector with one complex value per frequency.

## Examples

### Basic Examples

```ts
const w = [0, Math.PI / 2, Math.PI];
const h = w.map((v) => new Complex(1 + 0.5 * Math.cos(v), -0.5 * Math.sin(v)));
invfreqz(h, w, 1, 0).b; // => [1, 0.5]
```

## See Also

[`invfreqs`](invfreqs.md) fits an analog `B(s) / A(s)`, and [`prony`](../p-2/prony.md) fits a time response instead.
