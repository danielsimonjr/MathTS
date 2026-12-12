# @danielsimonjr/mathts-expression

Expression parser & evaluator for [MathTS](https://github.com/danielsimonjr/mathts). The package root also re-exports the `MathNode` and `StringOptions` types used by `scalarToNode` / `scalarToTex` in `@danielsimonjr/mathts-functions`.

The expression engine for MathTS: a parser (string → AST), an AST node set, a compiler, and an evaluator. Includes a sandbox (`getSafeProperty` / `getSafeMethod`) for safe property access.

String subset operations use `DimensionError` from core. When the evaluator converts an out-of-range index to one-based notation, it uses core’s `IndexError`. Import these classes from `@danielsimonjr/mathts-core` for `instanceof` checks.

**Limits on untrusted strings:** max length **1,000,000** characters, max parenthesis nesting **125** (and **500** nested unary, power, assignment or conditional rules), max compile depth **512**, which `evaluate` also applies before validation (see [limits regression tests](https://github.com/danielsimonjr/MathTS/blob/main/expression/tests/security/limits.test.ts) and the [expression API index](https://github.com/danielsimonjr/MathTS/blob/main/docs/api/expression.md)).

## Install

```sh
npm install @danielsimonjr/mathts-expression
```

Ready-to-call `parse`, `evaluate`, and `compileExpression(expr)` use a small arithmetic scope (`add`, `sin`, `sqrt`, `pi`, `π`, …). They do not import `@danielsimonjr/mathts-functions`, and importing this package does not build that scope. The first call does. Install `@danielsimonjr/mathts-functions` when you need matrices, units, statistics, or `simplify`.

```ts node
import { parse, evaluate, compileExpression } from '@danielsimonjr/mathts-expression';

evaluate('2+3'); // 5
compileExpression('2+3')(); // 5
parse('2+2'); // operator node
```

That scope is the same safe mode as `functions` `evaluate`: `parse`, `typed`, `compile`, `import`, `createUnit`, `resolve`, `chain`, `simplify`, and `derivative` are not reachable, including from a nested expression. `evaluate('a = 1')` throws unless you pass `{ unsafe: true }` (trusted input only). A numeric literal outside IEEE-754 range throws `SyntaxError: Numeric overflow`. `1e308` and the identifier `Infinity` stay.

`createParse()` and `createEvaluate()` accept no argument. They use the default parse and math scope. `createParse(scope)` and `compileExpression(parseFn, mathScope, expr)` still accept your own scope or parse function.

## What it provides

- `parse` / `evaluate` / `compileExpression(expr)` — arithmetic, sandboxed, no factory bootstrap.
- `createParse` / `createParserClass` / `createParser` — parse to an AST.
- 16 AST node constructors (`createConstantNode`, `createOperatorNode`, …).
- `compile` / `createEvaluate` / `compileExpression(parseFn, mathScope, expr)` — evaluate expressions against a scope you supply.
- `createScalarBuilder` — build a scalar node tree (`number`, `symbol`, `op`, `call`, `from`). `ln` lowers to natural `log` and `log` lowers to `log10`. A formula string is rejected. Evaluate with `evaluateScalar` from `@danielsimonjr/mathts-functions`.
- `scalarCanonical` / `scalarCanonicalKey` / `scalarSize` / `scalarDepth` / `scalarComplexity` / `scalarSymbols` — structural toolkit for an existing `ScalarNode`. The canonical key flattens `+` and `*`, rewrites `-` and `/`, and does not fold `2^3` to `8`.
- `enumerateScalars` / `scalarGrammarAccepts` — deterministic size-ordered enumeration of scalar trees from a grammar, with deduplication by `scalarCanonicalKey`. It is a generator that returns an `EnumerationStop` reason (`exhausted-space`, `candidate-limit`, `time-limit`, `cancelled`). `budget.maxCandidates`, `budget.maxWallClockMs`, and an `AbortSignal` end it; the wall clock and the signal are checked every 128 candidates considered, so a grammar that yields few trees still stops promptly.

```ts node
import { createScalarBuilder, scalarEquals } from '@danielsimonjr/mathts-expression';

const b = createScalarBuilder();
const aa = b.op('*', [b.symbol('a'), b.symbol('a')]);
const aSquared = b.op('^', [b.symbol('a'), b.number(2)]);
console.log(scalarEquals(aa, aSquared)); // true
```

- `getStringSubset` / `setStringSubset` — string indexing used by accessor/assign
  and by functions `subset` (the barrel is the only public entry).
- AST serializers on every node: `toString()`, `toTex()` (LaTeX), `toHTML()`, and `toMathML()` (MathML).
- Focused re-exports are also published: `@danielsimonjr/mathts-{parser,ast,evaluator}`.

## Serializing an AST

Every node serializes to several formats. `toMathML()` returns a MathML
**fragment** (like `toTex()` returns a LaTeX fragment, without delimiters);
wrap it in a `<math>` element with `mathMLDocument(node)` to render. MathML is
typeset natively by modern browsers — no external dependencies.

```ts node
import { mathMLDocument, mathMLError } from '@danielsimonjr/mathts-expression';
import { parse, evaluate } from '@danielsimonjr/mathts-functions';

const node = parse('c = 1 / sqrt(eps0 * mu0)');
node.toString(); // 'c = 1 / sqrt(eps0 * mu0)'
node.toTex(); // ' c=\\frac{1}{\\sqrt{ eps0\\cdot mu0}}'
node.toMathML(); // '<mrow><mi>c</mi><mo>=</mo><mfrac>…</mfrac></mrow>'
mathMLDocument(node); // '<math xmlns="…" display="block">…</math>'  (renderable)
```

`mathMLError(src)` produces a `<math><merror>` element for a parse failure.

The wired `evaluate` from `@danielsimonjr/mathts-functions` runs a **safe sandbox** by default: assignments and function definitions (`x = 3`, `f(x) = x^2`) are rejected unless you pass `{ unsafe: true }` (trusted input only). Parsing and `toTex()` still work on those strings.

## License

MIT (c) Daniel Simon Jr.
