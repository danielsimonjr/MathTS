#!/usr/bin/env python3
"""Pinned NumPy fixtures for the products and solvers over stacks of issue #1704 (LINALG-1-p2).

Run from the repo root:
    python3 matrix/tests/operations/batched-page/stacked-products-ref.py
"""

from __future__ import annotations

import json
from pathlib import Path

import numpy as np


def enc(x):
    x = np.asarray(x)
    if np.iscomplexobj(x):
        return {"re": x.real.tolist(), "im": x.imag.tolist()}
    return x.astype(float).tolist()


def main() -> None:
    rng = np.random.default_rng(17040)

    def rand(*shape, cplx=False):
        x = rng.standard_normal(shape)
        return x + 1j * rng.standard_normal(shape) if cplx else x

    out: dict = {"meta": {"issue": 1704, "numpy": np.__version__}}

    out["matvec"] = []
    for a, x in ((rand(3, 4), rand(4)), (rand(2, 3, 4), rand(4)), (rand(5, 1, 3, 2), rand(2, 2)), (rand(3, 3, cplx=True), rand(2, 3, cplx=True))):
        out["matvec"].append({"a": enc(a), "b": enc(x), "y": enc(np.matvec(a, x))})

    out["vecmat"] = []
    for x, a in ((rand(3), rand(3, 4)), (rand(2, 3), rand(3, 4)), (rand(3, cplx=True), rand(2, 3, 2, cplx=True))):
        out["vecmat"].append({"a": enc(x), "b": enc(a), "y": enc(np.vecmat(x, a))})

    out["vecdot"] = []
    for a, b, axis in ((rand(4), rand(4), -1), (rand(3, 4), rand(4), -1), (rand(3, 4), rand(3, 4), 0), (rand(2, 3, cplx=True), rand(2, 3, cplx=True), 1), (rand(2, 3, 2), rand(2, 3, 2), 1)):
        out["vecdot"].append({"a": enc(a), "b": enc(b), "axis": axis, "y": enc(np.vecdot(a, b, axis=axis))})

    out["multiDot"] = []
    for arrays in ((rand(5, 20), rand(20, 3), rand(3, 8), rand(8, 2)), (rand(4), rand(4, 5), rand(5, 3)), (rand(3), rand(3, 2), rand(2)), (rand(2, 3), rand(3, 4)), (rand(2, 3, cplx=True), rand(3, 4), rand(4, 2))):
        out["multiDot"].append({"arrays": [enc(a) for a in arrays], "y": enc(np.linalg.multi_dot(arrays))})

    out["tensorinv"] = []
    for shape, ind in (((4, 6, 8, 3), 2), ((6, 2, 3), 1), ((2, 3, 6), 2)):
        a = rand(*shape) if np.prod(shape) < 100 else np.eye(24).reshape(shape) + 0.05 * rand(*shape)
        out["tensorinv"].append({"a": enc(a), "ind": ind, "y": enc(np.linalg.tensorinv(a, ind))})

    out["tensorsolve"] = []
    a = np.eye(12).reshape(6, 2, 4, 3) + 0.1 * rand(6, 2, 4, 3)
    b = rand(6, 2)
    out["tensorsolve"].append({"a": enc(a), "b": enc(b), "axes": None, "y": enc(np.linalg.tensorsolve(a, b))})
    a = np.moveaxis(np.eye(6).reshape(6, 2, 3) + 0.1 * rand(6, 2, 3), 0, 1)
    b = rand(6)
    out["tensorsolve"].append({"a": enc(a), "b": enc(b), "axes": [0, 2], "y": enc(np.linalg.tensorsolve(a, b, axes=(0, 2)))})
    a = rand(3, 3, cplx=True)
    b = rand(3)
    out["tensorsolve"].append({"a": enc(a), "b": enc(b), "axes": None, "y": enc(np.linalg.tensorsolve(a, b))})

    out["diagonal"] = []
    a = rand(2, 3, 4)
    for offset, a1, a2 in ((0, -2, -1), (1, -2, -1), (-2, -2, -1), (5, -2, -1), (0, 0, 1), (1, 2, 0)):
        out["diagonal"].append({"a": enc(a), "offset": offset, "axis1": a1, "axis2": a2, "y": enc(np.diagonal(a, offset, a1, a2))})

    out["transpose"] = [{"a": enc(a), "y": enc(np.linalg.matrix_transpose(a))} for a in (rand(2, 3), rand(2, 3, 4), rand(2, 1, 2, 3, cplx=True))]

    out["pinv"] = []
    low = rand(3, 4, 2) @ rand(3, 2, 5)
    for a in (rand(2, 3, 5), low):
        b = rand(a.shape[0], a.shape[1], 2)
        p = np.linalg.pinv(a, rcond=1e-12)
        out["pinv"].append({"a": enc(a), "b": enc(b), "pinv": enc(p), "x": enc(p @ b), "first": enc(np.moveaxis(a, 0, 2)), "pinvFirst": enc(np.moveaxis(p, 0, 2))})
    single = rand(4, 3)
    out["broadcast"] = {"a": enc(single), "b": enc(out["pinv"][1]["b"]), "x": enc(np.linalg.pinv(single) @ np.asarray(out["pinv"][1]["b"]))}

    path = Path(__file__).with_name("stacked-products-ref.json")
    path.write_text(json.dumps(out) + "\n")
    print("wrote", path)


if __name__ == "__main__":
    main()
