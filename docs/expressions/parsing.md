# Parsing and evaluation

MathTS provides three levels of API for working with expressions, each trading convenience
for control:

| API                                | Use when                                                         |
| ---------------------------------- | ---------------------------------------------------------------- |
| `evaluate(expr, scope?, options?)` | One-shot evaluation — simplest (`options.unsafe` for assignment) |
| `parse(expr)`                      | Inspect or transform the AST before evaluating                   |
| `compileExpr(expr)`                | Compile once, evaluate many times with different scopes          |

All three are exported from `@danielsimonjr/mathts-functions`:

```typescript
import { evaluate, parse, compileExpr } from '@danielsimonjr/mathts-functions';
```

---

## evaluate

The simplest entry point. Parses and evaluates an expression in one call.

```typescript
evaluate(
  expr: string,
  scope?: Record<string, unknown>,
  options?: { unsafe?: boolean }
): unknown
```

The implementation also accepts `string[]` and extended `PhysicsEvaluateOptions`; see
`functions/src/factories/evaluate.ts`.

All registered math functions are available in expression strings, including the full function library: arithmetic, trigonometry, statistics, signal processing, special functions (`erfc`, `beta`, `gammainc`, `digamma`, Bessel functions), probability distributions (`normalPDF`, `normalCDF`, `poissonPMF`, etc.), combinatorics (`fibonacci`, `lucas`, `subfactorial`, etc.), and geometry functions.

Examples:

```typescript
evaluate('2 + 3'); // 5
evaluate('sin(pi / 2)'); // 1
evaluate('sqrt(-4)'); // Complex { re: 0, im: 2 }
evaluate('a * b', { a: 3, b: 4 }); // 12
evaluate('erfc(1)'); // ~0.1573
evaluate('normalPDF(0)'); // ~0.3989
evaluate('fibonacci(10)'); // 55
evaluate('beta(2, 3)'); // ~0.0833
```

### Physical constants and unit symbols

The default scope reads a short symbol that names a unit as that unit. The physics mode
reads the same symbol as a physical constant. Choose the mode that matches the formula.

| Symbol | Default scope                       | `{ physics: true }` or `physicsScope()`  |
| ------ | ----------------------------------- | ---------------------------------------- |
| `G`    | gauss (unit): `5 G to T` works      | Newton's gravitational constant (CODATA) |
| `c`    | speed of light as a unit: `GeV/c^2` | speed of light, `299792458 m/s`          |
| `hbar` | hectobar (unit): `1 hbar to Pa`     | reduced Planck constant (CODATA)         |
| `h`    | hour (unit)                         | hour (unit): not bound                   |
| `e`    | Euler's number                      | Euler's number: not bound                |
| `e0`   | undefined                           | elementary charge                        |

The long names `speedOfLight`, `gravitationConstant`, `planckConstant`,
`reducedPlanckConstant` and `elementaryCharge` are in the default scope. A scope entry
that the caller passes wins over a physics binding.

```typescript
evaluate('G'); // the unit gauss, with no value
evaluate('G', undefined, { physics: true }); // 6.6743e-11 m^3 / (kg s^2)
evaluate('hbar * omega', { omega: 2 }, { physics: true }); // 2.109e-34 J s
evaluate('speedOfLight'); // 2.99792458e+8 m / s, in either mode
```

### Scope

A function that you put in the scope with `fn.rawArgs = true` receives its arguments
unevaluated, as mathjs does: `fn(args, math, scope)`, where `args` are the argument nodes,
`math` is the namespace the expression resolves against (the sandboxed one by default) and
`scope` is the evaluation scope. Only your own code can set the flag; an expression cannot
write a property of a function.

```typescript
const show = (args) => args.map(String).join('|');
show.rawArgs = true;
evaluate('show(x + 1, 2y)', { show }); // 'x + 1|2 y'
```

The optional scope is a plain object with variable bindings. **Assignment is disabled by
default** (sandbox). Pass `{ unsafe: true }` as the third argument to allow `=` and
write-back to the scope:

```typescript
const scope = { a: 3, b: 4 };
evaluate('c = a + b', scope, { unsafe: true }); // 7
scope.c; // 7
```

Without `{ unsafe: true }`, `evaluate('c = a + b', scope)` throws
`Security: assignment expressions are disabled…`.

### Multi-statement expressions

Separate statements with `;` or newlines. Statements ending with `;` are suppressed from
the result; statements on their own line are included. Assignments require
`{ unsafe: true }`:

```typescript
evaluate('a = 3; b = 4; a + b', {}, { unsafe: true }); // 7  (assignments suppressed)
evaluate('1\n2\n1+2'); // [1, 2, 3]  (newline-separated values, no assignment)
```

One visible value is returned as itself, several as an Array, none as `undefined`. The node
API returns every visible value as a `ResultSet` (the mathjs shape):

```typescript
parse('a = 3; b = 4\na + b').compile().evaluate({}); // ResultSet { entries: [4, 7] }
```

`parse(...).compile()` and `node.evaluate()` run the tree you built: they do not apply the
`evaluate` validator, so use them on text you trust, or check the tree first.

---

## parse

Parses an expression string into an AST node without evaluating it. Useful for inspection,
transformation, or deferred evaluation.

```typescript
parse(expr: string): Node
```

Example:

```typescript
const node = parse('2 + x');
node.toString(); // '2 + x'
node.toTex(); // '2+ x'
node.type; // 'OperatorNode'
```

The returned node is the root of an [expression tree](expression_trees.md). You can
traverse, filter, and transform the tree before evaluating.

Evaluate a parsed node by compiling it manually (see [Expression trees](expression_trees.md)),
or pass it to `simplify` or `derivative` for symbolic operations.

---

## compileExpr

Compiles an expression into a reusable `CompiledExpression`. More efficient than `evaluate`
when the same expression is evaluated many times with different variable bindings.

```typescript
compileExpr(expr: string): CompiledExpression

interface CompiledExpression {
  evaluate(scope?: Record<string, any>): any;
}
```

Example:

```typescript
const compiled = compileExpr('x^2 + y');
compiled.evaluate({ x: 2, y: 1 }); // 5
compiled.evaluate({ x: 3, y: 2 }); // 11
compiled.evaluate({ x: 10, y: 0 }); // 100
```

The expression is parsed and compiled once. Each `evaluate()` call only runs the
pre-compiled evaluation function against the provided scope.

### When to use compileExpr vs evaluate

```typescript
// Prefer evaluate for one-off calculations:
evaluate('sin(pi / 4)');

// Prefer compileExpr for repeated evaluation (e.g., plotting, simulation):
const f = compileExpr('sin(x) * cos(y)');
for (let x = 0; x < 100; x++) {
  for (let y = 0; y < 100; y++) {
    grid[x][y] = f.evaluate({ x: x / 10, y: y / 10 });
  }
}
```

---

## Error handling

All three functions throw descriptive errors on invalid input:

```typescript
try {
  evaluate('2 +');
} catch (err) {
  console.error(err.message); // 'Unexpected end of expression (char 4)'
}

try {
  evaluate('unknownFn(3)');
} catch (err) {
  console.error(err.message); // 'Undefined function "unknownFn"'
}
```

---

## Evaluating multiple expressions with a shared scope

Use a shared scope object to maintain state across multiple `evaluate` calls. Assignments
need `{ unsafe: true }` on each call (or use `parser({ unsafe: true })`):

```typescript
const scope: Record<string, unknown> = {};
const opts = { unsafe: true as const };

evaluate('a = 5', scope, opts);
evaluate('b = a * 2', scope, opts); // 10
evaluate('a + b', scope); // 15

scope.a; // 5
scope.b; // 10
```

`parser()` from `@danielsimonjr/mathts-functions` returns an instance of its `Parser`
class, the mathjs-style stateful scope: `evaluate` (a string or an array of strings), `get`,
`set`, `remove`, `clear`, `getAll`, `getAllAsMap`, `toJSON` and the static
`Parser.fromJSON`. A parser is sandboxed like `evaluate`; the opt-out is per parser,
`parser({ unsafe: true })`, and holds for every `evaluate` of that parser:

```typescript
const p = parser({ unsafe: true });
p.evaluate('f(x) = x^2');
p.evaluate('f(3)'); // 9
const back = Parser.fromJSON(JSON.parse(JSON.stringify(p), reviver));
back.evaluate('f(3)'); // 9
back.evaluate('y = 1'); // throws: a revived parser has the default policy
```

The JSON never carries the opt-out. `Parser.fromJSON` sets each variable by name and defines
each function from its text; the text must be one function definition whose body passes the
sandbox.

## JSON

`reviver` (with `replacer` for non-finite numbers) restores the values of `toJSON`, the AST
nodes included: `JSON.parse(JSON.stringify(parse('2 + x')), reviver)` is the tree `parse`
gives, and it evaluates against the same sandboxed namespace.
