# taylorWindow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/windows-waveforms/windows-extra-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/windows-waveforms/windows-extra-families.ts)

**Surfaces:** functions export

**Usage**

```ts
taylorWindow(n: number, nbar: number = 4, sll: number = 30, opts?: TaylorWindowOptions): number[]
```

**See Also:** [`barthann`](../b-1/barthann.md) · [`barthannwin`](../b-1/barthannwin.md) · [`bartlettHannWindow`](../b-1/bartlettHannWindow.md) · [`blackmanNuttallWindow`](../b-1/blackmanNuttallWindow.md) · [`cauchyWindow`](../c-1/cauchyWindow.md) · [`chebwin`](../c-1/chebwin.md) · [`connesWindow`](../c-2/connesWindow.md) · [`costaper`](../c-2/costaper.md)
<!-- END GENERATED -->

Taylor window.

## Details

- `taylorWindow(n, nbar?, sll?, opts?)` builds the window with `nbar - 1` approximately constant-level sidelobes, at `sll` dB below the main lobe (default 4 and 30).
- `sll` is non-negative here (SciPy convention); `{ norm: false }` leaves the main-lobe peak above 1.
- `opts` also carries `sym` (default `true`).

## Examples

### Basic Examples

```ts
taylorWindow(5).length; // => 5
```

## See Also

[`taylorwin`](taylorwin.md) is the MATLAB form of the same window, and [`chebwin`](../c-1/chebwin.md) holds every sidelobe at one level.
