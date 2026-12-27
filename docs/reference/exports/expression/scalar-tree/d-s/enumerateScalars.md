# enumerateScalars

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/scalar-tree/scalar-enumerate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/scalar-tree/scalar-enumerate.ts)

**Surfaces:** package root

**Usage**

```ts
enumerateScalars(grammar: ScalarGrammar, budget: EnumerationBudget, signal?: AbortSignalLike): Generator<ScalarNode, EnumerationStop>
```

**See Also:** [`scalarGrammarAccepts`](scalarGrammarAccepts.md)
<!-- END GENERATED -->

Yield distinct scalar trees of a grammar in non-decreasing size.

## Details

- `enumerateScalars(grammar, budget, signal?)` walks size 1 … `grammar.maxSize`, composing pooled subtrees with the operators of the grammar and deduplicating by [`scalarCanonicalKey`](scalarCanonicalKey.md), so `x + 1` yields once even though two spellings exist.
- The yield order is deterministic and uses no random source. A tree is admitted only when [`scalarGrammarAccepts`](scalarGrammarAccepts.md) accepts it and the grammar's `admit` predicate (when the grammar carries one) takes it; with `admitMonotone: true` a rejected tree is dropped from the pool entirely, otherwise it stays usable as a subtree.
- Stop reasons: `'exhausted-space'` when the bounded space is walked to the end, `'candidate-limit'` at `budget.maxCandidates`, `'time-limit'` at `budget.maxWallClockMs`, and `'cancelled'` when the signal aborts. The signal and the clock are re-read before every yield and after every 128 candidates that produce no yield, so a hostile `admit` still stops when asked.
- A tree of size 1 is a variable, a parameter or a literal; the leaves and every operator arity are validated up front (`RangeError` for a binary entry without two arguments, and `maxSize` must not be `NaN`).

## Examples

### Basic Examples

```ts
const g = { variables: ['x'], literals: [1], binary: ['+'], unary: [], maxSize: 5 };
const run = enumerateScalars(g, { maxCandidates: 100 });
const sizes = [];
let step = run.next();
while (!step.done) {
  sizes.push(scalarSize(step.value));
  step = run.next();
}
sizes.join(','); // => '1,1,3,3,3,5,5,5,5'
step.value; // => 'exhausted-space'
```

```ts
const g2 = { variables: ['x'], literals: [1], binary: ['+'], unary: [], maxSize: 9 };
const run2 = enumerateScalars(g2, { maxCandidates: 2 });
run2.next();
run2.next();
const stop2 = run2.next();
stop2.done; // => true
stop2.value; // => 'candidate-limit'
```

## See Also

[`scalarGrammarAccepts`](scalarGrammarAccepts.md) is the predicate the generator applies, [`scalarCanonicalKey`](scalarCanonicalKey.md) is the dedup key, and [`scalarSize`](scalarSize.md) measures the yielded trees.
