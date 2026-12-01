# Expression syntax

This page describes the syntax of the MathTS expression parser. The parser targets a
mathematical audience and is close to standard calculator notation.

## Differences from JavaScript

- No namespace prefix: write `sin(pi / 4)` not `Math.sin(Math.PI / 4)`.
- Matrix indexes are **one-based** (not zero-based). Upper bound is **inclusive**.
- Range operator: `1:4` produces a dense matrix whose `toArray()` is `[1, 2, 3, 4]`.
- A matrix literal `[1, 2, 3]` follows `config.matrix`: a dense matrix under the default
  `'Matrix'`, a plain Array under `'Array'` (the process-wide `config` or a `runWithConfig`
  overlay), as in mathjs. Nested literals give one matrix: `[[1, 2], [3, 4]]` is 2 x 2, and a
  ragged literal is a `DimensionError` under `'Matrix'`. A function without a Matrix signature
  (a signal, point or coefficient list such as `dct`, `distance2D` or `polyFit`) receives the
  Array form of a matrix argument, so it returns what it returns for an Array.
- `^` is exponentiation, not bitwise XOR.
- Implicit multiplication: `2 pi` is valid and equals `2 * pi`.
- Chained relational operators: `5 < x < 10` means `5 < x and x < 10`.
- Function definition syntax: `f(x) = x^2` (requires `{ unsafe: true }` on `evaluate`, like `=` assignment).
- Multi-statement blocks with `;` or newlines: `evaluate` returns the visible results
  (a statement ended by `;` is hidden): one visible value as itself, several as an Array.
  `parse(expr).compile().evaluate(scope)` returns them as a `ResultSet`, as mathjs
  `evaluate` does.

## Operators

| Operator                         | Name                  | Example              | Result                                                              |
| -------------------------------- | --------------------- | -------------------- | ------------------------------------------------------------------- |
| `()`                             | Grouping              | `(2 + 3) * 4`        | `20`                                                                |
| `[]`                             | Matrix / index        | `[1, 2, 3]`          | `[1, 2, 3]`                                                         |
| `{}`                             | Object                | `{a: 1, b: 2}`       | `{a: 1, b: 2}`                                                      |
| `+`                              | Add / unary plus      | `4 + 5`              | `9`                                                                 |
| `-`                              | Subtract / negate     | `7 - 3`              | `4`                                                                 |
| `*`                              | Multiply              | `2 * 3`              | `6`                                                                 |
| `.*`                             | Element-wise multiply | `[1,2,3] .* [1,2,3]` | `[1,4,9]`                                                           |
| `/`                              | Divide                | `6 / 2`              | `3`                                                                 |
| `./`                             | Element-wise divide   | `[9,6] ./ [3,2]`     | `[3,3]`                                                             |
| `%`                              | Modulus               | `8 % 3`              | `2`                                                                 |
| `^`                              | Power                 | `2 ^ 3`              | `8`                                                                 |
| `.^`                             | Element-wise power    | `[2,3] .^ [3,3]`     | `[8,27]`                                                            |
| `'`                              | Transpose             | `[[1,2],[3,4]]'`     | `[[1,3],[2,4]]`                                                     |
| `!`                              | Factorial             | `5!`                 | `120`                                                               |
| `&`                              | Bitwise AND           | `5 & 3`              | `1`                                                                 |
| `~`                              | Bitwise NOT           | `~2`                 | `-3`                                                                |
| `\|`                             | Bitwise OR            | `5 \| 3`             | `7`                                                                 |
| `^\|`                            | Bitwise XOR           | `5 ^\| 2`            | `7`                                                                 |
| `<<`                             | Left shift            | `4 << 1`             | `8`                                                                 |
| `>>`                             | Right shift           | `8 >> 1`             | `4`                                                                 |
| `and`                            | Logical AND           | `true and false`     | `false`                                                             |
| `or`                             | Logical OR            | `true or false`      | `true`                                                              |
| `not`                            | Logical NOT           | `not true`           | `false`                                                             |
| `xor`                            | Logical XOR           | `true xor true`      | `false`                                                             |
| `=`                              | Assignment            | `a = 5`              | `5` with `{ unsafe: true }`; default throws `Security: assignment…` |
| `? :`                            | Conditional           | `x > 0 ? x : -x`     |                                                                     |
| `??`                             | Nullish coalesce      | `null ?? 2`          | `2`                                                                 |
| `?.`                             | Optional chain        | `obj?.prop`          |                                                                     |
| `:`                              | Range                 | `1:4`                | matrix `[1,2,3,4]`                                                  |
| `<`, `>`, `<=`, `>=`, `==`, `!=` | Comparison            | `5 < x < 10`         | chained                                                             |

## Operator precedence

Follows standard mathematical convention. Use parentheses to override. Exponentiation
binds tighter than unary minus: `-2^2` evaluates as `-(2^2) = -4` (not `(-2)^2`).

## Numbers

Binary, octal and hexadecimal literals start with `0b`, `0o` and `0x`. A radix point gives a
fraction part (`0b1.1`, `0o1.4` and `0x1.8` are all 1.5), and an `i` suffix gives a word size
in bits, read as two's complement (`0xffi8` is -1, `0x7fi8` is 127, `0xffffffffi32` is -1).
The value follows `config.number` exactly: a BigNumber or a Fraction (`0b1.1` is 3/2) of the
same value, and under `'bigint'` an integer literal is a bigint (`0xffi8` is `-1n`; a literal
with a radix point gives the fallback type, as `1.5` does). A malformed literal is a
`ParseError` at its position, never NaN: `0x1p3` (no binary exponent), `0xffn` (no bigint
suffix), `0x1.8i8` (a word size needs an integer), `0x1ffi8` (out of range for 8 bits).
`number`, `fraction` and `bignumber` read the same text (`number("0b11111111i8")` is -1), and
`format(-1, { notation: 'hex', wordSize: 8 })` prints `0xffi8`, which reads back as -1.

## Strings

## Booleans and null

## Complex numbers

Complex values are expressed through functions:

## Matrices

Matrices use square brackets. Rows are separated by semicolons, columns by commas:

One-based indexing with inclusive upper bound:

## Ranges

## Objects

## Variables

Variables are assigned with `=`. They persist in the scope across multi-statement blocks:

## Functions

Functions are called with parentheses. All functions from the math scope are available
without a namespace prefix:

### Function definitions

User-defined functions use `f(x) = expr` syntax:

A parameter may hold a function and be called; it shadows a scope or math function of the
same name (`twice(func, x) = func(func(x))`, then `twice(square, 2)` is 16). See
[security](security.md#function-valued-parameters) for what such a call refuses.

## Constants

The following constants are available by name:

| Name       | Value                                |
| ---------- | ------------------------------------ |
| `pi`       | 3.14159...                           |
| `e`        | 2.71828...                           |
| `tau`      | 6.28318... (2pi)                     |
| `Infinity` | Infinity                             |
| `NaN`      | NaN                                  |
| `null`     | null                                 |
| `true`     | true                                 |
| `false`    | false                                |
| `i`        | imaginary unit (via `complex(0, 1)`) |

## Conditionals

## Multi-statement blocks

Semicolons and newlines separate statements. Statements ending with `;` are evaluated
for side effect only and their result is suppressed:

```typescript
evaluate('1; 2; 3'); // 3: only the last statement is visible
evaluate('1\n2\n1 + 2'); // [1, 2, 3]
parse('1\n2\n1 + 2').compile().evaluate(); // ResultSet { entries: [1, 2, 3] }
```

## Implicit multiplication

Adjacent identifiers or numbers multiply:

Digit–identifier juxtaposition is implicit multiply (`2x` → `2 * x`). A name like
`sin2x` is a single symbol (not `sin(2 * x)`); use `sin(2 * x)` explicitly.
