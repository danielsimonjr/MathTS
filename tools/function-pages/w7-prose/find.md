Search the CODATA physical-constant key names.

## Details

- `find(sub)` returns the current CODATA 2022 keys that contain `sub`, case-insensitive, sorted — the same contract as `scipy.constants.find`.
- With `null` or no argument it returns a copy of every current key.
- A non-string, non-null argument throws a `TypeError`.
- The top-level name `findConstant` holds the same function.

## Options

- None.

## Examples

### Basic Examples

```ts
findConstant('Boltzmann').length; // => 5
findConstant('Boltzmann constant')[0]; // => 'Boltzmann constant'
```

### All Keys

```ts
findConstant(null).length > 100; // => true
```

## See Also

`constantValue`, `constantUnit` and `constantPrecision` read the entry a key from this list names.
