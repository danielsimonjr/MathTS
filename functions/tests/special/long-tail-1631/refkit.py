"""Shared helpers of the #1631 reference generators (scipy, mpmath): value encoding and JSON output."""
import json
import math
import os
import sys

import mpmath
import numpy
import scipy

mpmath.mp.dps = 40


def enc(v):
    """Encode a reference value: float, [re, im] pairs as {"re","im"}, non-finite values as strings."""
    if isinstance(v, (list, tuple, numpy.ndarray)):
        return [enc(x) for x in v]
    if isinstance(v, (mpmath.mpc, complex, numpy.complexfloating)):
        return {"re": enc(v.real), "im": enc(v.imag)}
    if isinstance(v, (bool, str, dict)) or v is None:
        return v
    if isinstance(v, int):
        return v
    f = float(v)
    if math.isnan(f):
        return "nan"
    if math.isinf(f):
        return "inf" if f > 0 else "-inf"
    return f


class Ref:
    """Collects cases {f: function name, a: arguments, v: value, [tol]} and writes <script>.json."""

    def __init__(self):
        self.cases = []

    def add(self, f, args, value, tol=None):
        case = {"f": f, "a": enc(list(args)), "v": enc(value)}
        if tol is not None:
            case["tol"] = tol
        self.cases.append(case)

    def write(self, script):
        path = os.path.splitext(os.path.abspath(script))[0] + ".json"
        doc = {
            "engines": {
                "python": sys.version.split()[0],
                "scipy": scipy.__version__,
                "numpy": numpy.__version__,
                "mpmath": mpmath.__version__,
            },
            "cases": self.cases,
        }
        with open(path, "w") as fh:
            json.dump(doc, fh, indent=1)
            fh.write("\n")
        print(path, len(self.cases))
