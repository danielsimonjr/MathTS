# worksheet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/worksheet-host/worksheet.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/worksheet-host/worksheet.ts)

**Surfaces:** functions export

**Usage**

```ts
worksheet(options: WorksheetHostOptions = {}): Worksheet
```

<!-- END GENERATED -->

A Mathcad worksheet host.

## Details

- `worksheet(options?)` builds the evaluation host in the Mathcad notation: definitions with `:=`, range variables, programs, operators such as `∑`, `∫` and `→`, units and `ORIGIN`; `sheet.evaluate(code)` runs the code.
- Next to the `evaluate` functions it has `DMS`, `FIF`, `hhmmss`, `time`, `unitTable` and `formatUnitTable`, and `READCSV`, `WRITECSV`, `READPRN` and `WRITEPRN` through the option files. `TOL` sets the tolerance of `∫`, `∂` and `f'(x)`, and `TOL` and `CTOL` those of the solve blocks.

## Examples

### Basic Examples

```ts
worksheet().evaluate('f(x) := x^3; f(2)'); // => 8
worksheet().evaluate('(x + 1)^2 → expand'); // => 'x^2 + 2*x + 1'
```

### See Also

`[symbolicEvaluate](../s-3/symbolicEvaluate.md)`, `SolveBlock`, `[vpa](vpa.md)`
