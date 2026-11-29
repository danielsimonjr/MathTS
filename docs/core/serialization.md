# Serialization

MathTS numeric types implement `toJSON()` / `fromJSON()` for lossless JSON serialization. Use cases include persisting data to disk, exchanging data between a server and browser, and passing values between a main thread and a web worker.

## Overview

Every MathTS type serializes to a plain object with a `mathts` discriminant field. This allows a single reviver function to reconstruct the correct type.

> **The key was `mathjs` before the release that renamed it (#1800).** Native packages now write `mathts`. Every native reader (`reviver`, `fromJSON`) accepts both `mathts` and `mathjs`, so JSON written by mathjs or by an older MathTS still revives. `@danielsimonjr/mathts-compat` keeps writing `mathjs`, because its output must equal that of mathjs: the classes are shared, so loading compat selects the `mathjs` key for every `toJSON()` in that process.

| Type        | Serialized shape                                |
| ----------- | ----------------------------------------------- |
| `Complex`   | `{ mathts: "Complex", re: number, im: number }` |
| `Fraction`  | `{ mathts: "Fraction", n, d }` (see below)      |
| `BigNumber` | `{ mathts: "BigNumber", value: string }`        |

`Fraction` writes `n` and `d` as numbers while they are safe integers, and as strings beyond that.

`DenseMatrix` does not implement `toJSON()` / `fromJSON()`. To persist a matrix, serialize its array form (`m.toArray()`) and rebuild with `DenseMatrix.fromArray(...)`.

## Serializing with `JSON.stringify`

```typescript
import { Complex, Fraction, BigNumber } from '@danielsimonjr/mathts-core';

const c = new Complex(2, 3);
JSON.stringify(c);
// '{"mathts":"Complex","re":2,"im":3}'

const f = new Fraction(1n, 3n);
JSON.stringify(f);
// '{"mathts":"Fraction","n":1,"d":3}'

const b = new BigNumber('3.14159265358979323846');
JSON.stringify(b);
// '{"mathts":"BigNumber","value":"3.14159265358979323846"}'
```

## Deserializing with `fromJSON`

```typescript
import { Complex, Fraction, BigNumber } from '@danielsimonjr/mathts-core';

const c = Complex.fromJSON({ re: 2, im: 3 }); // Complex(2, 3)
const f = Fraction.fromJSON({ n: '1', d: '3' }); // Fraction(1/3)
const b = BigNumber.fromJSON({ value: '3.14159' }); // BigNumber('3.14159')
```

## Round-Trip Example

```typescript
import { Complex } from '@danielsimonjr/mathts-core';

const original = new Complex(2, -5);
const json = JSON.stringify(original);
const parsed = JSON.parse(json);

// Reconstruct from the parsed object
const restored = Complex.fromJSON(parsed);

console.log(restored.toString()); // '2 - 5i'
console.log(restored.re === 2); // true
console.log(restored.im === -5); // true
```

## Writing a Universal Reviver

When mixing types in a single JSON payload, use `reviver` from `@danielsimonjr/mathts-functions`, or write a reviver that dispatches on the type field. Read `mathts` first and fall back to `mathjs`:

```typescript
import { Complex, Fraction, BigNumber } from '@danielsimonjr/mathts-core';

const revivers: Record<string, (json: any) => unknown> = {
  Complex: Complex.fromJSON.bind(Complex),
  Fraction: Fraction.fromJSON.bind(Fraction),
  BigNumber: BigNumber.fromJSON.bind(BigNumber),
};

function mathtsReviver(_key: string, value: unknown): unknown {
  if (value !== null && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const tag = Object.hasOwn(record, 'mathts') ? record.mathts : record.mathjs;
    if (typeof tag === 'string' && Object.hasOwn(revivers, tag)) return revivers[tag](value);
  }
  return value;
}

// Use it with JSON.parse
const payload = `{
  "x": {"mathts":"Complex","re":1,"im":2},
  "q": {"mathts":"Fraction","n":"3","d":"4"}
}`;

const result = JSON.parse(payload, mathtsReviver);
console.log(result.x instanceof Complex); // true
console.log(result.q instanceof Fraction); // true
```

## Handling Special Numbers

JavaScript's `JSON.stringify` serializes `Infinity` and `NaN` as `null`. Wrap them when precision matters:

```typescript
// Wrapping Infinity manually
const payload = { value: Infinity };
const safe = JSON.stringify({ value: payload.value === Infinity ? 'Infinity' : payload.value });

// Or use the replacer and reviver of the functions package
import { replacer, reviver } from '@danielsimonjr/mathts-functions';

const text = JSON.stringify({ x: Infinity, n: 5n }, replacer);
// '{"x":{"mathts":"number","value":"Infinity"},"n":{"mathts":"bigint","value":"5"}}'
JSON.parse(text, reviver); // { x: Infinity, n: 5n }
```

## DenseMatrix Serialization

`DenseMatrix` has no built-in `toJSON()` / `fromJSON()`. Serialize the array form
and rebuild with `DenseMatrix.fromArray(...)`:

```typescript
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';

const m = DenseMatrix.fromArray([
  [1, 2],
  [3, 4],
]);
const json = JSON.stringify(m.toArray());
// '[[1,2],[3,4]]'

const restored = DenseMatrix.fromArray(JSON.parse(json));
console.log(restored.size); // { rows: 2, cols: 2 }
```

## Fraction Compatibility

`Fraction.fromJSON` accepts both short-form (`n`, `d`) and long-form (`numerator`, `denominator`) keys:

```typescript
Fraction.fromJSON({ n: '1', d: '3' }); // Fraction(1/3)
Fraction.fromJSON({ numerator: '1', denominator: '3' }); // Fraction(1/3)
```
