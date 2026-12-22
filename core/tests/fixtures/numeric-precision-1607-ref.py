"""Generate checked-in reference oracle values for #1607 (NUMBERS-1) tests.

Run: python3 core/tests/fixtures/numeric-precision-1607-ref.py
Writes core/tests/fixtures/numeric-precision-1607-ref.json next to this script.

Reference engines:
  - mpmath 1.3.0: high-precision log/precision/accuracy, SetPrecision/SetAccuracy, iv bounds
  - SymPy 1.14.0: exact Rational numerator/denominator, Interval Union/Intersection/subset
  - NumPy 2.5.5: IEEE-754 float64 finfo constants (eps, max, tiny)
"""

import json
import os
from fractions import Fraction

import mpmath
import numpy as np
import sympy
from sympy import Interval as SymInterval
from sympy import Rational as SymRational
from sympy import Union as SymUnion
from sympy import Intersection as SymIntersection
from sympy import FiniteSet, EmptySet

mpmath.mp.dps = 60

out = {
    "engines": {
        "mpmath": mpmath.__version__,
        "sympy": sympy.__version__,
        "numpy": np.__version__,
    }
}

# 1. Machine constants (IEEE-754 binary64)
finfo = np.finfo(np.float64)
mach_prec = 53 * mpmath.log10(2)
mach_zero_acc = 1022 * mpmath.log10(2)
out["constants"] = {
    "machineEpsilon": float(finfo.eps),
    "machinePrecision": float(mach_prec),
    "maxMachineNumber": float(finfo.max),
    "minMachineNumber": float(finfo.tiny),
    "machineZeroAccuracy": float(mach_zero_acc),
}

# 2. RealExponent[x, base] = log_base(|x|)
real_exp_numbers = []
for x in [0.001, 1.0, -1.0, 1000.0, 123.45, -0.000567, 3.141592653589793, 2.0**-1022, 1.7976931348623157e308, 5e-324]:
    for base_label, base_val in [("10", mpmath.mpf(10)), ("2", mpmath.mpf(2)), ("e", mpmath.e), ("3", mpmath.mpf(3)), ("0.5", mpmath.mpf("0.5"))]:
        val = mpmath.log(abs(mpmath.mpf(x)), base_val)
        real_exp_numbers.append({
            "x": x,
            "base": float(base_val),
            "baseLabel": base_label,
            "expected": float(val),
        })
out["realExponentNumbers"] = real_exp_numbers

real_exp_exact = []
for label, num_str, den_str, base in [
    ("10**500", str(10**500), "1", 10),
    ("2**1000", str(2**1000), "1", 2),
    ("123456789012345678901234567890", "123456789012345678901234567890", "1", 10),
    ("1/3", "1", "3", 10),
    ("7/1000", "7", "1000", 10),
    ("-355/113", "-355", "113", 10),
    ("10**400/3", str(10**400), "3", 10),
    ("1/8", "1", "8", 2),
]:
    q = mpmath.mpf(int(num_str)) / mpmath.mpf(int(den_str))
    val = mpmath.log(abs(q), mpmath.mpf(base))
    real_exp_exact.append({
        "label": label,
        "num": num_str,
        "den": den_str,
        "base": base,
        "expected": float(val),
    })
out["realExponentExact"] = real_exp_exact

real_exp_complex = []
for re, im, base in [(3.0, 4.0, 10), (-1.0, 0.0, 10), (0.0, 1.0, 2), (1.5, -2.5, 10), (1e-10, 1e-10, 10)]:
    mag = mpmath.hypot(mpmath.mpf(re), mpmath.mpf(im))
    val = mpmath.log(mag, mpmath.mpf(base))
    real_exp_complex.append({"re": re, "im": im, "base": base, "expected": float(val)})
out["realExponentComplex"] = real_exp_complex

# 3. Precision & Accuracy for doubles, Complex, and arbitrary-precision values
acc_doubles = []
for x in [1.0, 1.5, 100.0, 0.001, 123.45, -0.000567, 1e-100, 1e100]:
    acc = mach_prec - mpmath.log10(abs(mpmath.mpf(x)))
    acc_doubles.append({"x": x, "precision": float(mach_prec), "accuracy": float(acc)})
out["accuracyDoubles"] = acc_doubles

acc_complex = []
for re, im in [(3.0, 4.0), (1.5, -2.5), (100.0, 0.0)]:
    mag = mpmath.hypot(mpmath.mpf(re), mpmath.mpf(im))
    acc = mach_prec - mpmath.log10(mag)
    acc_complex.append({"re": re, "im": im, "precision": float(mach_prec), "accuracy": float(acc)})
out["accuracyComplex"] = acc_complex

# 4. SetPrecision & SetAccuracy exact oracle strings
set_prec_cases = []
for label, kind, val, p in [
    ("float 0.1 @ 30", "float", 0.1, 30),
    ("float 0.1 @ 17", "float", 0.1, 17),
    ("float 0.1 @ 16", "float", 0.1, 16),
    ("float 1/3 @ 20", "float", 1.0 / 3.0, 20),
    ("float 3.141592653589793 @ 5", "float", 3.141592653589793, 5),
    ("frac 1/3 @ 20", "frac", [1, 3], 20),
    ("frac 1/3 @ 50", "frac", [1, 3], 50),
    ("frac 22/7 @ 30", "frac", [22, 7], 30),
]:
    if kind == "float":
        m = mpmath.mpf(val)
    else:
        m = mpmath.mpf(val[0]) / mpmath.mpf(val[1])
    # Compute exact half-up decimal rounding at p significant digits using Fraction/Decimal
    from decimal import Decimal, ROUND_HALF_UP, localcontext
    if kind == "float":
        fr = Fraction(val)
    else:
        fr = Fraction(val[0], val[1])
    with localcontext() as ctx:
        ctx.prec = p
        ctx.rounding = ROUND_HALF_UP
        dec = (Decimal(fr.numerator) / Decimal(fr.denominator)).normalize()
    acc_expected = float(mpmath.mpf(p) - mpmath.log10(abs(mpmath.mpf(str(dec)))))
    set_prec_cases.append({
        "label": label,
        "kind": kind,
        "input": val,
        "p": p,
        "expectedStr": format(dec, "f") if "E" not in str(dec) else str(dec).lower(),
        "expectedAccuracy": acc_expected,
    })
out["setPrecision"] = set_prec_cases

# 5. NumeratorDenominator via SymPy Rational
num_den_floats = []
for x in [0.0, 0.5, -0.75, 0.1, 0.3, 1.25, 1e-10, 2.0**-1022, 42.0, -1000.0]:
    r = SymRational(x)
    num_den_floats.append({"x": x, "num": str(r.p), "den": str(r.q)})
out["numeratorDenominatorFloats"] = num_den_floats

num_den_decimals = []
for s in ["0", "0.1", "-2.75", "1.5e-20", "0.125", "355/113"]:
    r = SymRational(s)
    num_den_decimals.append({"s": s, "num": str(r.p), "den": str(r.q)})
out["numeratorDenominatorDecimals"] = num_den_decimals

# 6. Interval set operations via SymPy Interval / Union / Intersection
def sym_to_pairs(s):
    if s is EmptySet:
        return []
    if isinstance(s, FiniteSet):
        return [[float(v), float(v)] for v in sorted(s)]
    if isinstance(s, SymInterval):
        return [[float(s.start), float(s.end)]]
    if isinstance(s, SymUnion):
        pairs = []
        for arg in s.args:
            pairs.extend(sym_to_pairs(arg))
        pairs.sort(key=lambda pair: (pair[0], pair[1]))
        return pairs
    raise TypeError(f"Unsupported SymPy set: {type(s)}")

interval_union_cases = [
    [[[1, 3]], [[2, 5]]],
    [[[1, 2]], [[2, 3]]],
    [[[5, 6]], [[1, 3]], [[2, 4]]],
    [[[1, 2], [5, 6]], [[2, 5]]],
    [[[-5, -2]], [[0, 1]], [[3, 4]]],
]
out["intervalUnion"] = [
    {
        "inputs": case,
        "expected": sym_to_pairs(
            SymUnion(*[SymUnion(*[SymInterval(a, b) for a, b in group]) for group in case])
        ),
    }
    for case in interval_union_cases
]

interval_inter_cases = [
    [[[1, 4]], [[2, 5]]],
    [[[1, 2]], [[2, 3]]],
    [[[1, 2]], [[3, 4]]],
    [[[0, 2], [4, 6]], [[1, 5]]],
    [[[0, 10]], [[2, 8]], [[4, 6]]],
    [[[0, 3], [5, 9]], [[1, 2], [4, 6], [8, 10]]],
]
out["intervalIntersection"] = [
    {
        "inputs": case,
        "expected": sym_to_pairs(
            SymIntersection(*[SymUnion(*[SymInterval(a, b) for a, b in group]) for group in case])
        ),
    }
    for case in interval_inter_cases
]

# 7. CenteredInterval arithmetic via mpmath.iv
iv_cases = []
a_iv = mpmath.iv.mpf([9.0, 11.0])     # CenteredInterval(10, 1)
b_iv = mpmath.iv.mpf([3.0, 7.0])      # CenteredInterval(5, 2)
c_iv = mpmath.iv.mpf([-1.0, 2.0])     # CenteredInterval(0.5, 1.5)
d_iv = mpmath.iv.mpf([1.5, 2.5])      # CenteredInterval(2, 0.5)
for name, res in [
    ("add_10_1_5_2", a_iv + b_iv),
    ("sub_10_1_5_2", a_iv - b_iv),
    ("mul_m1_2_3_7", c_iv * b_iv),
    ("div_9_11_1p5_2p5", a_iv / d_iv),
    ("sqrt_3_7", mpmath.iv.sqrt(b_iv)),
    ("exp_m1_1", mpmath.iv.exp(mpmath.iv.mpf([-1.0, 1.0]))),
    ("log_1p5_2p5", mpmath.iv.log(d_iv)),
    ("pow2_m1_2", c_iv ** 2),
]:
    iv_cases.append({"op": name, "lo": float(res.a), "hi": float(res.b)})
out["centeredIntervalOps"] = iv_cases

path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "numeric-precision-1607-ref.json")
with open(path, "w") as fh:
    json.dump(out, fh, indent=2)
    fh.write("\n")
print("Wrote", path)
