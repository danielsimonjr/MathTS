# iscola

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/multirate/overlap-condition.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/multirate/overlap-condition.ts)

**Surfaces:** functions export

**Usage**

```ts
iscola(window: SignalInput, noverlap: number, method: 'ola' | 'wola' = 'ola', tol = 1e-10): IscolaResult
```

<!-- END GENERATED -->

COLA condition of a window by the MATLAB test.

## Details

- `iscola(window, noverlap, method?, tol?)` returns the `{ isCola, median, maxDeviation }` of the overlap test: with `'ola'` the shifted windows must sum to a constant, with `'wola'` their squares (MATLAB `iscola`).
- `checkCOLA` is the SciPy form of the `'ola'` test.

## Examples

### Basic Examples

```ts
const c = iscola([1, 1, 1, 1], 2);
c.isCola; // => true
```

## See Also

[`checkCOLA`](../c-1/checkCOLA.md) is the boolean SciPy test.
