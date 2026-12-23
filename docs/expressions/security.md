# Security

The MathTS expression evaluator is designed to execute untrusted math expressions safely.
This page describes the safety model, its guarantees, and its limits.

---

## The safety model

The evaluator is a **tree-walking interpreter**. When you call `evaluate('expr')`:

1. The parser reads the string and builds an AST (abstract syntax tree).
2. The compiler walks the AST and produces a pure JavaScript closure for each node.
3. The closure is called with a scope that contains only the math namespace.

At no point does the evaluator call:

- `eval()`
- `new Function()`
- `setTimeout` / `setInterval`
- Any Node.js built-in (`fs`, `process`, `require`, etc.)

This is fundamentally safer than approaches that compile expressions to JavaScript code
and then execute that code string, because there is no string-to-code boundary.

---

## Scope isolation

The math scope passed to the evaluator contains only math functions and constants.
User code cannot reach:

- The global JavaScript environment (`window`, `globalThis`)
- Node.js built-ins (`process`, `require`, `Buffer`)
- The host application's variables

When a scope value is a promise, or a function in the scope returns one, the
evaluator observes a rejection so an ignored result does not end the process.
The value itself is unchanged: a caller that awaits it still receives the
rejection or the fulfilled result. The default safe policy still refuses a
promise as a result.

A user expression can only read variables that are explicitly placed in the
scope you provide:

```typescript
import { evaluate } from '@danielsimonjr/mathts-functions';

const scope = { x: 3 };
evaluate('x * 2', scope); // 6 — reads x from scope

// Cannot escape scope:
evaluate('process.exit(1)'); // throws: Undefined symbol 'process'
evaluate('globalThis'); // throws: Undefined symbol 'globalThis'
```

The namespace holds math values and functions that are synchronous and stateless. These are
not in it, and the host calls them directly:

- functions that change what later calls of the process read: the unit registry and the unit
  system (`setUnitSystem`, `newUnitSystem`, `removeUnit`, ...), the exchange rates, the seeds of
  the random generators and the worker pools;
- objects that group functions (`math`, `scipyConstants`, `$UnitSystem`, ...). Their functions
  have a name of their own where an expression can use them (`value`, `convert_temperature`);
- the internal `factory_*` names.

An asynchronous function (`chiSquareTest`, `pageRank`, `parallelRomberg`, ...) throws a
`TypeError` in the call: an expression cannot wait for a result. A function that has synchronous
signatures too keeps those (`parallelStatMax(1, 2)`).

```typescript
evaluate('setUnitSystem("us")'); // throws: Undefined function "setUnitSystem"
evaluate('chiSquareTest(x)', { x: [1, 2] }); // throws: ... is asynchronous
await chiSquareTest([1, 2], [1, 2]); // the host waits for it
```

By default `evaluate()` rejects scope-mutating expressions. Assignment (`y = 99`)
and function definitions (`f(x) = x^2`) throw a `Security:` error unless you opt
in with `{ unsafe: true }`:

```typescript
evaluate('y = 99', scope); // throws: Security: assignment expressions are disabled
evaluate('y = 99', scope, { unsafe: true }); // 99 — writes y to scope
```

---

## What expressions can do

| Action                    | Allowed   | Notes                                                   |
| ------------------------- | --------- | ------------------------------------------------------- |
| Arithmetic                | Yes       | All operators                                           |
| Call math functions       | Yes       | Functions in the math scope only                        |
| Read scope variables      | Yes       | Only variables you placed there                         |
| Write scope variables     | Opt-in    | Rejected by default; requires `{ unsafe: true }`        |
| Define functions          | Opt-in    | Rejected by default; requires `{ unsafe: true }`        |
| Access JavaScript globals | No        | Not in scope                                            |
| Call arbitrary JS code    | No        | No code generation                                      |
| Import modules            | No        | `import` is a forbidden function                        |
| Change process settings   | No        | Units, exchange rates, seeds, pools: the host sets them |
| Call async functions      | No        | A `TypeError` in the call; the host waits for them      |
| Build objects from JSON   | No        | `reviver` is not in the expression scope                |
| Access the file system    | No        | Not in scope                                            |
| Infinite loops            | Partially | `for`/`while` don't exist; recursion can stack-overflow |

---

## Entry points that take data or code from the caller

Each of these is the caller's own choice, and each stays inside the sandbox:

- **`rawArgs` functions.** A function in the scope with `rawArgs = true` receives the
  argument nodes, the namespace the expression was compiled against (the sandboxed one by
  default) and the scope. Only the caller can set the flag: an expression cannot write a
  property of a function (`f.rawArgs = true` throws `No access to property`).
- **Revived nodes.** `reviver` builds nodes with the classes of `parse`, so a revived tree
  resolves names against the sandboxed namespace and uses the default member-access rules,
  exactly like a parsed one. A JSON type tag that names no class stays plain data.
- **Revived parsers.** `Parser.fromJSON` builds a parser with the default
  policy, whatever the policy of the serialized one. A serialized function must be one
  function definition (`f(x) = ...`) whose body passes the validator; it is compiled against
  the sandboxed namespace. Variable names such as `__proto__` are plain keys of the scope
  `Map`.
- **Block results.** `parse(text).compile().evaluate()` returns a `ResultSet`; the node API
  does not run the `evaluate` validator, so use it on text you trust.

## Methods an expression may call

A method call `value.name(...)` goes through `getSafeMethod` (`expression/src/sandbox/customs.ts`).
Under the default (native) policy:

- A method whose name starts with `_` is never callable, on any receiver (`M._fit(...)`,
  `M._setSubset(...)`, `u._normalize()`: #1874).
- On a value of the kinds below, a method is callable only when the table lists it (default
  deny): a method added to one of these classes stays refused until it is listed here and in
  `EXPRESSION_METHODS` (`expression/src/sandbox/customs.ts`).
  `expression/tests/sandbox/method-allowlist.test.ts` enumerates the prototypes and fails on
  a method that is in neither list.
- A listed method returns a new value or reads one. It does not change its receiver or an
  argument, does not return the receiver's storage by reference and does not take a property
  name. The methods that take a callback (`map`, `forEach`, `filter`, ...) call it with values
  only.

| Value kind                                                      | Callable methods                                                                                                                                                                                                                                                                                                                                                                 | Refused (examples and why)                                                                                                                                                                                                                    |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Dense and sparse matrix of `functions` (a matrix literal)       | `add`, `clone`, `column`, `columnList`, `columns`, `datatype`, `density`, `diagonal`, `equals`, `forEach`, `format`, `get`, `getDataType`, `map`, `max`, `mean`, `min`, `multiply`, `multiplyElementwise`, `negate`, `norm`, `row`, `rowList`, `scale`, `size`, `storage`, `subtract`, `sum`, `toArray`, `toJSON`, `toString`, `trace`, `transpose`                              | mutators `set`, `resize`, `reshape`, `subset` (with a replacement it writes), `swapRows`; storage by reference `valueOf`, `toNative`; constructors `create`, `createDenseMatrix`; `_fit`, `_getSubset`, `_setSubset` and every other `_` name |
| Matrix of `@danielsimonjr/mathts-matrix` from the scope         | none (it is not a sandbox receiver)                                                                                                                                                                                                                                                                                                                                              | all; use the functions (`size(M)`, `transpose(M)`, ...)                                                                                                                                                                                       |
| Unit                                                            | `abs`, `add`, `clone`, `divide`, `divideInto`, `equalBase`, `equals`, `format`, `formatUnits`, `hasBase`, `multiply`, `pow`, `simplify`, `splitUnit`, `to`, `toBest`, `toJSON`, `toNumber`, `toNumeric`, `toSI`, `toString`, `valueOf`, `valueType`                                                                                                                              | `clearExactSI`, `exactScale`; `_normalize`, `_denormalize`, `_bestPrefix`, ...                                                                                                                                                                |
| Complex                                                         | every public method (`abs`, `arg`, `conjugate`, `exp`, `log`, `pow`, `sqrt`, the trigonometric functions, `toPolar`, `toString`, ...)                                                                                                                                                                                                                                            | none besides `_` names: a Complex is immutable                                                                                                                                                                                                |
| Fraction                                                        | the arithmetic, comparison, rounding and conversion methods (`add`, `compare`, `floor`, `mod`, `toFraction`, `toLatex`, `valueOf`, ...)                                                                                                                                                                                                                                          | `addSub`, `scaledBound`, `truncBound` (internal helpers)                                                                                                                                                                                      |
| BigNumber                                                       | the decimal.js API (`plus`, `times`, `toFixed`, `toSignificantDigits`, `ln`, `sqrt`, ...)                                                                                                                                                                                                                                                                                        | `normalize`, `rounded`, `roundToPrecision`, `roundExcessDigits`, `shouldRound`, `alignExponents`, `ensureBigNumber`, `toFixedInternal`, `toRadixString`; `_sinTaylor` and the other `_` names                                                 |
| ResultSet                                                       | `toJSON`, `toString`, `valueOf`                                                                                                                                                                                                                                                                                                                                                  | -                                                                                                                                                                                                                                             |
| Array (the caller's data, or a literal under `matrix: 'Array'`) | the non-mutating methods (`at`, `concat`, `every`, `filter`, `find`, `includes`, `indexOf`, `join`, `map`, `reduce`, `slice`, `some`, `toSorted`, `with`, ...); the mutators `push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse`, `fill`, `copyWithin` only with `{ unsafe: true }`: the `evaluate` validator refuses a call of one of them, as it refuses assignment | iterators `entries`, `keys`, `values`                                                                                                                                                                                                         |
| Typed array (matrix storage)                                    | the non-mutating methods                                                                                                                                                                                                                                                                                                                                                         | `set`, `fill`, `sort`, `reverse`, `copyWithin`, `subarray` (a view on the storage), iterators                                                                                                                                                 |
| Tensor                                                          | `add`, `clone`, `contiguous`, `contract`, `cross`, `div`, `dot`, `isContiguous`, `map`, `matMul`, `matmul`, `max`, `mean`, `min`, `mul`, `neg`, `norm`, `normInf`, `prod`, `reshape`, `sameShape`, `scale`, `slice`, `sub`, `sum`, `tensordot`, `toDenseMatrix`, `toNested`, `transpose`                                                                                         | in-place `add_`, `mul_`, `fill_`, `writeEach`, `inplaceBinary`, `replaceIndex`; helpers `extremum`, `reduceAxes`, `resolveAxes`, `axisOf`, `axisPosition`                                                                                     |
| AST node                                                        | `toString`, `toTex`, `toHTML`, `toMathML`; `evaluate` and `compile` only with `{ unsafe: true }` (forbidden names)                                                                                                                                                                                                                                                               | every other node method                                                                                                                                                                                                                       |
| Plain object                                                    | its own function-valued properties (the caller's data)                                                                                                                                                                                                                                                                                                                           | `constructor`, `__proto__` and every member of `Object.prototype` except `toString`, `valueOf`, `toLocaleString`                                                                                                                              |
| Chain, Parser, Help, Index, a function, a string                | none (not sandbox receivers)                                                                                                                                                                                                                                                                                                                                                     | all                                                                                                                                                                                                                                           |

The compat policy (`compatCustoms`, used by `@danielsimonjr/mathts-compat`) keeps the rules of
mathjs 15.3.0 and does not use this table.

## Function-valued parameters

A function definition (`twice(func, x) = func(func(x))`, `{ unsafe: true }`, or a definition
that `Parser.fromJSON` restores under the default policy) may call a parameter. The parameter
shadows a scope function and a math function of the same name, the innermost definition first,
as in mathjs: `twice(square, 2)` is 16. The value of a parameter is whatever its caller passed:
an expression can only pass what it can name (scope values, math functions, expression
functions; `evaluate`, `parse`, `import` and the other builders are not in the namespace), but
host code may call the defined function with any value. So a call of a parameter is checked
(`assertParameterCallable` in `expression/src/sandbox/customs.ts`): it refuses a host function
(native code: `Function`, `eval`, a bound method of a host object), a class constructor, and a
function named in the expression denylist (`evaluate`, `parse`, `import`, `compile`, ...). A
function of the math namespace and an expression-defined function are always callable. A
`rawArgs` function passed as a parameter gets the argument nodes, as a scope function with the
flag does; only host code can set the flag.

## High-risk expression functions

Certain math functions accept expressions as arguments and re-parse them internally.
For this reason, `evaluate()` and `compileExpression()` reject calls to a set of
forbidden builtins by default — `import`, `createUnit`, `evaluate`, `parse`,
`compile`, `simplify`, `derivative`, `help`, and `chain`. Calling any of them from
inside an untrusted expression throws a `Security:` error unless `{ unsafe: true }`
is passed.

If you call these functions directly from TypeScript (outside the evaluator), be
especially careful when feeding them untrusted input:

- `simplify(expr)` — parses arbitrary input into a manipulable AST
- `derivative(expr, variable)` — same
- `rationalize(expr)` — same
- `parse(expr)` — direct AST construction from user input

From a sandbox perspective these functions use the same tree-walking evaluator. They
expose more attack surface because they accept expression strings and can be used to
construct large ASTs that consume memory or CPU.

### Mitigating expression DoS

To limit resource consumption from untrusted input:

```typescript
// Set a maximum expression length before parsing
function safeEvaluate(expr: string, scope?: Record<string, any>) {
  if (expr.length > 1000) throw new Error('Expression too long');
  return evaluate(expr, scope);
}
```

Consider running untrusted evaluation in a Web Worker or worker_threads context
with a timeout if expressions come from end users in a server context.

---

## Compared to mathjs

mathjs v4+ uses the same tree-walking approach and also avoids `eval()`.
MathTS matches that security model. The key difference is that MathTS's evaluator
is a standalone module (`@danielsimonjr/mathts-expression`) with no dependency on
a global `math` instance, so the scope boundary is explicit at the call site.

---

## Summary

- No `eval()` or `new Function()` — no string-to-code attack surface.
- Scope is isolated — user expressions cannot reach JavaScript globals.
- Safe to run untrusted math expressions with the default scope.
- Add expression-length limits and worker-thread timeouts for server-side use.
