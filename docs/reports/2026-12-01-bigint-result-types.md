# Bigint result types in the native API (#1875)

The November report counted 95 review entries. At revision `66700aa`, the checked-in baselines contain 102 bigint documentation examples and one bigint config probe marked `needs-review`. The groups below account for all 103. A verdict concerns the recorded result type. The parity harness compares normalized samples and does not certify arbitrary-precision accuracy.

## Decision

Use the operation’s mathematical contract to select the result type. Integer counts and selections on bigint inputs preserve bigint. Exact rational arithmetic can return Fraction. Real approximations on promoted bigint inputs use BigNumber. Named irrational constants such as pi and e also use BigNumber at the active precision, including when combined with bigint operands. Keep the existing literal parser’s `numberFallback` option for non-integral input text. These rules also apply to collection elements. The open mixed-operand failures in #1875 still require implementation.

## Reviewed cases

### Exact integer results

**by-design** (15 cases). Keep bigint for integer combinatorics, gcd/lcm and the 32-bit logical shift result.

`combinations#0: combinations(7, 5)`, `combinationsWithRep#0: combinationsWithRep(7, 5)`, `gcd#0: gcd(8, 12)`, `gcd#1: gcd(-4, 6)`, `gcd#2: gcd(25, 15, -10)`, `lcm#0: lcm(4, 6)`, `lcm#1: lcm(6, 21)`, `lcm#2: lcm(6, 21, 5)`, `multinomial#0: multinomial([1, 2, 1])`, `multinomial#1: multinomial([2, 0, 1])`, `permutations#0: permutations(5)`, `permutations#1: permutations(5, 3)`, `rightLogShift#0: 8 >>> 1`, `rightLogShift#2: -12 >>> 2`, `xgcd#1: gcd(8, 12)`.

### Integer counting functions

**by-design** (3 cases). Expressions and direct calls share the exact bigint implementation for Bell numbers and compositions.

`bellNumbers#0: bellNumbers(3)`, `bellNumbers#1: bellNumbers(8)`, `composition#0: composition(5, 3)`.

### Real-valued operations

**by-design** (42 cases). Use BigNumber for the approximate real result of transcendental, root, norm and decimal rounding operations on promoted inputs. A result numerically close to an integer retains the operation’s real result type.

`E#2: exp(2)`, `LN10#1: log(10)`, `LN2#1: log(2)`, `acot#2: acot(2)`, `acoth#0: acoth(2)`, `acsc#0: acsc(2)`, `arg#1: atan2(3, 2)`, `asec#2: asec(2)`, `cbrt#0: cbrt(64)`, `cbrt#2: cbrt(-8)`, `cot#0: cot(2)`, `cot#1: 1 / tan(2)`, `coth#0: coth(2)`, `coth#1: 1 / tanh(2)`, `csc#0: csc(2)`, `csc#1: 1 / sin(2)`, `csch#0: csch(2)`, `csch#1: 1 / sinh(2)`, `e#2: exp(2)`, `expm1#0: expm1(2)`, `expm1#2: log(expm1(2) + 1)`, `hypot#0: hypot(3, 4)`, `hypot#2: hypot(-2)`, `log#4: log(10000, 10)`, `log#5: log(10000) / log(10)`, `log#6: b = log(1024, 2)`, `log#7: 2 ^ b`, `log10#1: log10(10000)`, `log10#3: log(10000) / log(10)`, `log10#4: log(10000, 10)`, `log1p#3: log1p(9999, 10)`, `log1p#4: log1p(9999) / log(10)`, `log2#1: log2(16)`, `log2#2: log2(16) / log2(2)`, `nthRoot#1: nthRoot(64, 3)`, `nthRoot#2: nthRoot(9, 2)`, `round#4: round(pi, 3)`, `round#5: round(123.45678, 2)`, `sec#0: sec(2)`, `sec#1: 1 / cos(2)`, `sech#0: sech(2)`, `sech#1: 1 / cosh(2)`.

### Exact rational arithmetic

**by-design** (16 cases). Division, decimal arithmetic and intersections can produce rationals. Preserve the Fraction result and rational matrix elements through transpose. For comparison examples the recorded expression is the preceding assignment.

`ctranspose#1: a'`, `ctranspose#2: ctranspose(a)`, `divide#2: 4.5 / 2`, `divide#5: 18 km / 4.5`, `equal#3: b = 6-2.8`, `intersect#0: intersect([0, 0], [10, 10], [10, 0], [0, 10])`, `larger#3: b = 6-2.8`, `largerEq#3: b = 6-2.8`, `pinv#2: pinv(4)`, `smaller#3: b = 6-2.8`, `smallerEq#3: b = 6-2.8`, `subtract#0: a = 5.3 - 2`, `subtract#1: a + 2`, `subtract#4: 2.1 km - 500m`, `transpose#1: a'`, `unequal#3: b = 6-2.8`.

### Unit representation

**by-design** (12 cases). Preserve rational magnitudes during exact scale conversion, unit arithmetic and display-prefix changes. The representation can carry whole values inside a Unit.

`add#3: 3 cm + 2 inch`, `cbrt#6: cbrt(27 m^3)`, `multiply#4: 3 * 2.1 km`, `range#5: range(1m, 1m, 3m)`, `splitUnit#0: splitUnit(1 m, ["feet", "inch"])`, `to#0: 5 inch to cm`, `to#2: 16 bytes in bits`, `toBest#0: toBest(unit(5000, "m"))`, `toBest#1: toBest(unit(3500000, "W"))`, `toBest#3: toBest(unit(10, "m"), "cm")`, `toBest#4: toBest(unit(10, "m"), "mm,km", {offset: 1.5})`, `unit#1: 3 inch`.

### Irrational unit scales

**gap** (1 case). A degree scale contains π. A Fraction built from a rounded radian value cannot represent this conversion exactly. Retain an approximation with an explicit decimal precision when the operation requires radians.

`clone#2: clone(45 deg)`.

### Collection initialization

**gap** (9 cases). Construct zero and one elements as bigint under bigint configuration. The squeeze examples inherit the element type of zeros.

`identity#0: identity(3)`, `identity#1: identity(3, 5)`, `ones#0: ones(3)`, `ones#1: ones(3, 5)`, `squeeze#0: a = zeros(3,2,1)`, `squeeze#2: b = zeros(1,1,3)`, `zeros#0: zeros(3)`, `zeros#1: zeros(3, 5)`, `zeros(2)`.

### Order statistics

The four median and MAD examples return the same result type as mathjs. Native median and MAD preserve bigint for whole results and return Fraction for a non-integral midpoint. Quantile selection preserves bigint, and interpolation uses exact rational weights.

`mad#0: mad(10, 20, 30)`, `mad#1: mad([1, 2, 3])`, `median#0: median(5, 2, 7)`, `median#1: median([3, -1, 5, 7])`, `quantileSeq#2: quantileSeq([3, -1, 5, 7], 2)`.
