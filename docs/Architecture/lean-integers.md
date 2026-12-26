# Integer certificates

Use the same matrix for both the Smith wrapper and its decomposition.

```ts
import { SmithDecomposition, smithNormalForm } from '@danielsimonjr/mathts-functions';
import { integerCertificate } from '@danielsimonjr/mathts-lean';

const a = [
  [2n, 4n],
  [4n, 8n],
];
const cert = integerCertificate('smithNormalForm', [a], smithNormalForm(a), SmithDecomposition(a));
const json = JSON.stringify([cert]);
```

For `SmithDecomposition`, `HermiteDecomposition` and `xgcd`, pass the
function name, argument array and result directly. Use safe integer
numbers or bigints. The checker accepts at most four rows and columns
and 256 bits per signed magnitude, including all witnesses. A large
transformation matrix can exceed the limit even on small input.
Empty outer arrays mean 0 × 0.

With the pinned toolchain in `LEAN_SYSROOT` and Bubblewrap available,
run `bun lean/scripts/integers.mjs batch.json` from the repository root.
The input must be an array of 1 to 64 certificates. Omit the file to
run the example corpus and rejection tests.

The TypeScript generator uses cofactors to obtain integer inverses.
Lean checks dimensions, multiplies the matrices, and checks both inverse
products for each transformation. It checks nonnegative Smith diagonals
with successive divisibility, and exact equality of the wrapper diagonal
including zeros. Hermite pivots must increase strictly in column, be
positive and have reduced entries above them. Zero rows must be last.
For `xgcd`, Lean checks nonnegativity, both divisibilities and the Bézout
identity, including the all-zero case. These are checks of individual
calls. They do not prove a program correct for every input.

## Local measurements

On Lean 4.37.1, separate runs of `lean -j1 -Dprofiler=true -Dprofiler.threshold=0`
with asynchronous elaboration disabled gave the following approximate
type-checking times for a single Smith certificate. Each file imported
the compiled matrix library and used `by decide +kernel`. These figures
exclude toolchain setup and comparator replay and vary with host load.

| Matrix from the example corpus |   Time |
| ------------------------------ | -----: |
| 1 × 1 zero                     |  40 ms |
| 1 × 1 negative 201-bit entry   |  17 ms |
| 2 × 2 zero                     |  79 ms |
| 3 × 3 full rank                | 257 ms |
| 4 × 4 full rank                | 346 ms |

The four-row limit keeps the cubic checks and cofactor construction
within the tested size range. The bit limit gives headroom above the
large scalar example. The comparator still imposes a separate timeout.

## Verification

Adding the optional Lean workspace must preserve the repository's existing
runtime cycle count. Check the dependency graph with
`repo-tools check . --docs=docs/Architecture`. The separate
`bun run check:browser-safety` check ensures that the Lean browser entry
cannot reach the Node process runner.

| Claim               | Value | Source                                                              |
| ------------------- | ----- | ------------------------------------------------------------------- |
| runtimeCircularDeps | 1     | `repo-tools map . --out=<tmp>`, statistics in dependency-graph.json |

## Prime and factor list certificates

```ts
import { factorInteger, isPrime } from '@danielsimonjr/mathts-functions';
import { integerCertificate } from '@danielsimonjr/mathts-lean';

const batch = [
  integerCertificate('isPrime', [97], isPrime(97)),
  integerCertificate('isPrime', [21], isPrime(21), 3),
  integerCertificate('factorInteger', [-360n], factorInteger(-360n)),
];
```

For a positive primality claim without evidence, Lean checks every potential divisor from
two through the integer square root. The theorem `MathTS.Cert.Prime.check_iff`
establishes equivalence to having magnitude at least two and no natural
divisors other than one and the number itself. For a negative answer on
an input of at least two, supply a proper divisor as the fourth argument.
Smaller integers need no witness. `answer_sound` covers both branches.

For integer `factorInteger` results, Lean checks the exact product, positive
exponents, strictly increasing prime bases and the leading `[-1, 1]` pair
for negative numbers. The three inputs −1, 0 and 1 each require exactly
`[[n, 1]]`. See `factorization_sound` and `ordered_sound`.
Fraction inputs with denominator factors and BigNumber inputs are outside
this certificate format.

Trial division is limited to 131071 for positive claims and individual
bases in `factorInteger`. Each uses at most 361 candidate divisors. On
Lean 4.37.1, local type checking took about 11 ms for 997, 75 ms for
65521, and 94 ms for 104729, using the same profiler options as above.
Inputs and negative answer witnesses retain the 256-bit limit.

Factor lists contain at most 32 pairs with exponents up to 256. The
sum of base bit lengths times exponents, counting the minus sign in
`-1`, is capped at 516 to bound intermediate products. For example,
the exact prime power `2n ** 100n` fits these limits.

## Larger positive primality claims

Supply a Pratt certificate as the fourth argument to `integerCertificate`.
The caller supplies the base and the full list of prime factors of each
candidate minus one, with multiplicities. A factor must have an earlier
verified step or fit within the trial-division limit. The example checks
a 64-bit input using two steps.

```ts
const p = 18446744069414584321n;
const cert = integerCertificate('isPrime', [p], isPrime(p), [
  { candidate: 65537, base: 3, factors: Array(16).fill(2) },
  { candidate: p, base: 7, factors: [...Array(32).fill(2), 3, 5, 17, 257, 65537] },
]);
```

Lean checks the factor product, the full modular power and a shorter
power for each distinct prime factor. The base must have order exactly
`candidate - 1`. For example, 341 passes the base-two Fermat congruence
but fails the order check. In `MathTS.Cert.Prime`, `fastPow_correct`
relates binary powering to exact powers modulo the candidate. The
`lucas` theorem proves primality by showing that the distinct powers
exhaust all nonzero residues, each with a multiplicative inverse.
`pratt_sound` applies this theorem to the ordered steps and requires
the actual input to appear among the verified candidates.

The checker allows 16 steps, 255 factors per step and 512 factors in
total. Every integer is limited to 256 bits. These limits bound input
size and modular exponentiation depth. They do not guarantee that every
batch finishes before the comparator timeout. With the profiler settings
above, a local 257 certificate took 4.8 ms to type-check and the two-step
example took 49 ms. These measurements exclude the comparator.
