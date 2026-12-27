# MortalityData

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/finance/mortality.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/finance/mortality.ts)

**Surfaces:** functions export

**Usage**

```ts
MortalityData(query: 'Tables' | 'Countries'): readonly MortalityTableName[]
MortalityData(query: 'Properties'): readonly MortalityProperty[]
MortalityData(query: MortalityQuery, property?: 'All'): MortalityRecord
MortalityData(query: MortalityQuery, property: MortalityScalarProperty): number
MortalityData(query: MortalityQuery, property: MortalityFunctionProperty): (t: number) => number
MortalityData(query: 'Tables' | 'Countries' | 'Properties' | MortalityQuery, property: MortalityProperty = 'All'): | readonly MortalityTableName[] | readonly MortalityProperty[] | MortalityRecord | number | ((t: number) => number)
```

<!-- END GENERATED -->

Offline actuarial mortality tables and survival functions (Wolfram `MortalityData`).

## Details

- `'UnitedStates'` / `'US-SSA-Period'` are Heligman-Pollard US period life tables (`'Male'`, `'Female'`, `'Total'`, ages `0..119`); `'GompertzMakeham'` is the analytical `mu(x) = A + B·c^x` law.
- A scalar property (for example `'RemainingLifeExpectancy'`) returns a number; `'SurvivalFunction'`/`'CDF'`/`'PDF'` return a `(t) => number` curve; `'All'` returns a full record.

## Examples

### Basic Examples

```ts
MortalityData('Tables'); // => ['UnitedStates', 'US-SSA-Period', 'GompertzMakeham']
MortalityData({ age: 65, gender: 'Female' }, 'RemainingLifeExpectancy'); // => 19.88685312468874
```

### Scope

```ts
MortalityData({ age: 40, table: 'GompertzMakeham' }, 'MortalityForce'); // => 0.0005097451756013674
```

## See Also

[`FinancialDerivative`](FinancialDerivative.md), [`FinancialBond`](FinancialBond.md), and [`TimeValue`](../p-t/TimeValue.md).
