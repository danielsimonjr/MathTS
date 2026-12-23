"""Fixture writer shared by the reference generators of issues #1674 and #1675.

A case is {fn, label, args, expected, tol?}: the MathTS export, its arguments and the value that
the reference engine returned. See `oracle-cases.ts` for the reader.
"""
from __future__ import annotations

import json
import math
from pathlib import Path

import numpy as np


class Ref(str):
    """Name of an entry of `inputs`, used as an argument."""


UNDEFINED = Ref("undefined")  # a skipped positional argument


def encode(v, digits=17):
    """Expected values are cut to 15 digits: far below every tolerance, and shorter files."""
    if v is UNDEFINED:
        return "undefined"
    if isinstance(v, Ref):
        return {"$": str(v)}
    if isinstance(v, np.ndarray):
        return encode(v.tolist(), digits)
    if isinstance(v, dict):
        return {k: encode(x, digits) for k, x in v.items()}
    if isinstance(v, (list, tuple)):
        return [encode(x, digits) for x in v]
    if isinstance(v, (bool, np.bool_)):
        return int(v)
    if isinstance(v, np.generic):
        return encode(v.item(), digits)
    if isinstance(v, float):
        if math.isnan(v):
            return "NaN"
        if math.isinf(v):
            return "Infinity" if v > 0 else "-Infinity"
        return int(v) if v.is_integer() and abs(v) < 2**53 else float(f"{v:.{digits}g}")
    return v


class Flag:
    """A real JSON boolean (options); plain booleans in arrays become 0/1."""

    def __init__(self, value):
        self.value = value


class Cases:
    def __init__(self, versions: dict):
        self.versions = versions
        self.inputs: dict = {}
        self.cases: list = []

    def input(self, name: str, value) -> Ref:
        self.inputs[name] = encode(value)
        return Ref(name)

    def add(self, fn: str, label: str, args: list, expected, tol=None):
        case = {"fn": fn, "label": label, "args": [self._arg(a) for a in args],
                "expected": encode(expected, 15)}
        if tol is not None:
            case["tol"] = tol
        self.cases.append(case)

    def _arg(self, a):
        if isinstance(a, Flag):
            return a.value
        if isinstance(a, dict):
            return {k: self._arg(v) for k, v in a.items()}
        return encode(a)

    def write(self, path: Path):
        text = json.dumps({"versions": self.versions, "inputs": self.inputs, "cases": self.cases},
                          separators=(",", ":"), allow_nan=False)
        path.write_text(text + "\n")
        print(f"{path.name}: {len(self.cases)} cases, {len(text)} bytes")
