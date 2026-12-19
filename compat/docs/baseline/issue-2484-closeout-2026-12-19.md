# Issue 2484 declaration reconciliation, 19 December 2026

**Keep the issue open.** The public name and augmentation checks cover the requested surface. The upstream program still has valid calls that compat cannot infer. The table distinguishes these gaps from unsafe expectations. No runtime code or export lock changed.

## Strict NodeNext comparison

| Target                   | Total | TypeScript diagnostics                                                                                                                |
| ------------------------ | ----: | ------------------------------------------------------------------------------------------------------------------------------------- |
| mathjs 15.3.0            |     8 | TS2322 × 1, TS2344 × 7                                                                                                                |
| compat at 7846ba091      |    69 | TS18046 × 5, TS2322 × 5, TS2339 × 1, TS2344 × 30, TS2345 × 1, TS2362 × 1, TS2363 × 1, TS2532 × 1, TS2554 × 14, TS2578 × 6, TS2740 × 4 |
| compat after this change |    38 | TS18046 × 2, TS2322 × 2, TS2339 × 1, TS2344 × 18, TS2345 × 1, TS2532 × 1, TS2554 × 8, TS2578 × 2, TS2740 × 3                          |

Seven diagnostics match the same line and code upstream. Only mathjs fails at 3091. The other 31 compat diagnostics include two errors at 3098. The change removes 31 diagnostics and adds none. The original 69 errors span 67 lines. Lines 2646 and 3098 each had two errors. The remaining 38 errors span 37 lines.

The changes cover instance type guards, injected factory functions, default constants and matrix storage, arithmetic operands, function assignment results, matrix chains, positive numeric logarithms, row reductions and quantile lists. A default instance assumes the initial configuration. TypeScript cannot track later configuration changes.

## Reproduction

Run the following commands from the repository root. Use a fresh ignored directory under `node_modules` for the fixture. Remove the fixture after the comparison.

```sh
bun run build
node compat/docs/baseline/audit-declarations-2484.mjs
d=node_modules/.audit2484
mkdir -p "$d"
curl -fsSL https://raw.githubusercontent.com/josdejong/mathjs/v15.3.0/test/typescript-tests/testTypes.ts -o "$d/ref.ts"
sed -E "s#(from|module) 'mathjs'#\\1 '@danielsimonjr/mathts-compat'#g" "$d/ref.ts" > "$d/test.ts"
echo '{"compilerOptions":{"strict":true,"module":"NodeNext","moduleResolution":"NodeNext","skipLibCheck":false,"types":["node"],"noEmit":true},"files":["test.ts","ref.ts"]}' > "$d/tsconfig.json"
bunx tsc -v
bunx tsc -p "$d" --pretty false
node tools/test/consumer-typecheck.mjs
node tools/test/consumer-typecheck.mjs --module-resolution=NodeNext --skip-build
```

Use TypeScript 7.0.2. Count each error by file, line, column and code. Rewrite only the import and module augmentation. Keep the two string data values unchanged.

## Public names and augmentation

The [audit](audit-declarations-2484.mjs) reports 95 capitalized type declarations including Fraction. Both declaration trees have zero library diagnostics. All 18 upstream value/type pairs retain both meanings. Of the upstream type-only names, 56 remain type-only. BigNumber, Complex, Help, Index, Parser and ResultSet also have compat values. FunctionNode and RelationalNode have both meanings. No upstream type now resolves only as a value. These counts measure name availability, not structural equality.

The [packed fixture](../../tests/types/public-type-scan-consumer.mts) imports and uses all 80 shipped names. A name-by-name comparison with `presentAsTypeNames` found no omissions. The fixture also checks the instance guards, matrix results and factory callback. The consumer runner augments `MathJsInstance` with `testFun`, registers the extension and checks a number result. In `instance/member-types.ts`, the interface still extends `MathInstanceMembers`. The alias `MathInstance` refers to that interface.

### Constructor decision

Keep the 15 node constructor aliases unshipped under WP2 and review F12. The [pinned fixture](https://raw.githubusercontent.com/josdejong/mathjs/v15.3.0/test/typescript-tests/testTypes.ts) contains no node constructor alias. The issue and challenge records cite no importing consumer. Public web searches grouped the following exact identifiers with `mathjs`, `import` and GitHub. They found declaration references, but no verifiable consumer import against version 15.3.0. This search does not prove absence.

- AccessorNodeCtor, ArrayNodeCtor, AssignmentNodeCtor, BlockNodeCtor, ConditionalNodeCtor
- ConstantNodeCtor, FunctionAssignmentNodeCtor, FunctionNodeCtor, IndexNodeCtor, ObjectNodeCtor
- OperatorNodeCtor, ParenthesisNodeCtor, RangeNodeCtor, RelationalNodeCtor, SymbolNodeCtor

The separate names NodeCtor, MatrixCtor and UnitCtor remain available.

## Remaining diagnostics

For each runtime probe, import each package separately and call `create(all)`. Use the default configuration. Both packages gave the results below. In the table, `M` means `matrix`, `b` means `bignumber`, and `A` is `[[1,2,3],[4,5,6]]`. Chain probes end with `done()`. An unsafe generalization can succeed for the exact example. Counterexamples use inputs with the same declared type. An open row records a real inference difference.

|    Line | Code    | Classification          | Evidence                                                                                                                                                         |
| ------: | ------- | ----------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
|      92 | TS2578  | Runtime conversion      | `add(2,'3')` returns 5. The directive expects a rejection.                                                                                                       |
|     105 | TS2578  | Runtime conversion      | `multiply(2,'2')` returns 4.                                                                                                                                     |
|     317 | TS2554  | Wrong leaves            | `chain([12,13,14]).boolean()` gives three booleans. MathCollection defaults to numeric leaves.                                                                   |
|     400 | TS2554  | Wrong leaves            | `chain([1,2,3]).string()` gives three strings.                                                                                                                   |
|     652 | TS2554  | Wrong rank              | `chain([1,2,3]).mapSlices(0,()=>1)` gives scalar 1.                                                                                                              |
|     872 | TS2554  | Wrong rank              | `chain([1,2]).gcd(3)` gives `[1,1]`.                                                                                                                             |
|     873 | TS2554  | Wrong rank              | Adding argument 4 gives the same array.                                                                                                                          |
|     960 | TS2554  | Sign unknown            | `chain(b(1)).log(b(2))` gives BigNumber. Replacing 1 with −1 gives Complex.                                                                                      |
|     964 | TS2554  | Sign unknown            | `chain(b(1)).log10()` gives BigNumber. Replacing 1 with −1 gives Complex.                                                                                        |
|    1000 | TS2554  | Wrong leaves            | `chain([1,Infinity]).isFinite()` gives `[true,false]`.                                                                                                           |
|    1200 | TS18046 | Open scope inference    | After evaluating `f(x) = x ^ a` with a equal to 3, `scope.f(2)` gives 8. The return type can describe the function. The mutable scope still has unknown entries. |
|    1240 | TS2322  | Upstream                | The custom map getter can return undefined.                                                                                                                      |
|    1321 | TS18046 | Open parser inference   | After `parser.evaluate('f(x,y) = x^y')`, `parser.get('f')(3,3)` gives 27. Other keys can hold scalars. A general callable lookup would be unsafe.                |
|    1444 | TS2322  | Wrong rank              | `M([1,0]).subset(index(1))` gives scalar 0.                                                                                                                      |
|    1849 | TS2740  | Wrong container         | `unit(M([1,2,3]))` gives DenseMatrix.                                                                                                                            |
|    1851 | TS2740  | Wrong container         | `unit(M(['2cm','5cm']))` gives DenseMatrix.                                                                                                                      |
|    1945 | TS2344  | Wrong nesting           | `Unit.PREFIXES.SHORT.k` has name k, value 1000 and scientific true. SHORT is a map of prefixes.                                                                  |
|    2019 | TS2345  | Nullable arguments      | Traversing the root of `parse('x')` supplies null for both path and parent.                                                                                      |
|    2899 | TS2740  | Foreign namespace       | The fixture uses the global `math.RelationalNode`. Direct assignment requires a string comment. `parse('1<x<3').comment` is undefined in both implementations.   |
|    3073 | TS2344  | Empty array             | `sum([],b(0))` gives undefined.                                                                                                                                  |
|    3075 | TS2344  | Unknown rank            | `max(M([1,2]),0)` gives scalar 2. Matrix does not guarantee rank two.                                                                                            |
|    3081 | TS2344  | Unknown rank            | `variance(M([1,2]),0)` gives scalar 0.5.                                                                                                                         |
|    3094 | TS2344  | Empty array             | `sum([],0)` gives undefined. An empty array can have type number[][].                                                                                            |
|    3095 | TS2344  | Empty row               | `sum([[]],b(1))` gives an array with one undefined entry.                                                                                                        |
|    3096 | TS2344  | Upstream                | Both reject exact equality with Matrix for dimension 0.                                                                                                          |
|    3097 | TS2344  | Upstream                | Both reject exact equality with Matrix for the BigNumber dimension.                                                                                              |
| 3098:26 | TS2532  | Empty matrix            | `sum(M(A),0).toArray()` gives `[5,7,9]`. The empty matrix gives undefined before conversion.                                                                     |
| 3098:49 | TS2339  | Unknown rank            | `sum(M([1,2]),0)` gives 3. A number has no toArray method.                                                                                                       |
|    3117 | TS2344  | Empty array             | An empty BigNumber[][] still gives undefined for `sum([],0)`.                                                                                                    |
|    3120 | TS2344  | Unknown rank            | `sum(M([b(1),b(2)]),0)` gives BigNumber 3.                                                                                                                       |
|    3124 | TS2344  | Upstream                | Both reject exact equality for a three-dimensional sum.                                                                                                          |
|    3126 | TS2344  | Upstream                | Both reject exact equality for the corresponding matrix sum.                                                                                                     |
|    3130 | TS2344  | Empty collection        | `sum([],0)` gives undefined. MathCollection includes empty arrays.                                                                                               |
|    3146 | TS2344  | Upstream                | Both reject exact equality for a three-dimensional mean.                                                                                                         |
|    3152 | TS2344  | Unknown rank            | `max(M([b(1),b(2)]),0)` gives BigNumber 2.                                                                                                                       |
|    3154 | TS2344  | Upstream                | Both reject exact equality for a three-dimensional minimum.                                                                                                      |
|    3162 | TS2344  | Narrower numeric result | `std([A,A],0)` returns two rows of three numeric zeros. The exact union includes bigint and other scalar types outside the inferred number result.               |
|    3166 | TS2344  | Narrower numeric result | `variance([A,A],2,'biased')` returns two rows of two numbers equal to 0.5. The same exact union is broader.                                                      |

The probes at 3162 and 3166 show the numeric results. They do not establish an error in the upstream union. Treat these as exact-type differences. Do not make arbitrary scope or parser values callable to silence 1200 or 1321.

## Runtime probe

Run the following module from the repository root with `node --input-type=module` on standard input. Compare the two result objects. The explicit assertion distinguishes an undefined array element from a JSON null.

```js
import assert from 'node:assert/strict';
for (const p of ['mathjs', '@danielsimonjr/mathts-compat']) {
  const { create, all } = await import(p),
    m = create(all),
    b = m.bignumber,
    M = m.matrix,
    A = [
      [1, 2, 3],
      [4, 5, 6],
    ],
    C = m.chain;
  const tests = {
    92: m.add(2, '3'),
    105: m.multiply(2, '2'),
    317: C([12, 13, 14]).boolean().done(),
    400: C([1, 2, 3]).string().done(),
    652: C([1, 2, 3])
      .mapSlices(0, () => 1)
      .done(),
    872: C([1, 2]).gcd(3).done(),
    873: C([1, 2]).gcd(3, 4).done(),
    960: [1, -1].map((n) => m.typeOf(C(b(n)).log(b(2)).done())),
    964: [1, -1].map((n) => m.typeOf(C(b(n)).log10().done())),
    1000: C([1, Infinity]).isFinite().done(),
    1444: M([1, 0]).subset(m.index(1)),
    1849: m.typeOf(m.unit(M([1, 2, 3]))),
    1851: m.typeOf(m.unit(M(['2cm', '5cm']))),
    1945: m.Unit.PREFIXES.SHORT.k,
    2899: typeof m.parse('1<x<3').comment,
    3073: typeof m.sum([], b(0)),
    3075: m.max(M([1, 2]), 0),
    3081: m.variance(M([1, 2]), 0),
    3094: typeof m.sum([], 0),
    3095: m.sum([[]], b(1)),
    3098: m.sum(M(A), 0).toArray(),
    vector: m.sum(M([1, 2]), 0),
    empty: typeof m.sum(M([]), 0),
    3117: typeof m.sum([], 0),
    3120: m.sum(M([b(1), b(2)]), 0).toString(),
    3130: typeof m.sum([], 0),
    3152: m.max(M([b(1), b(2)]), 0).toString(),
    3162: m.std([A, A], 0),
    3166: m.variance([A, A], 2, 'biased'),
    1200: null,
    1321: null,
  };
  const scope = { a: 3, b: 4 },
    parser = m.parser();
  m.evaluate('f(x) = x ^ a', scope);
  tests[1200] = scope.f(2);
  parser.evaluate('f(x,y) = x^y');
  tests[1321] = parser.get('f')(3, 3);
  m.parse('x').traverse((n, path, parent) => (tests[2019] = [path, parent]));
  assert.equal(tests[3095][0], undefined);
  console.log(p, tests);
}
```
