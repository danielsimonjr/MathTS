"""Generate NumPy np.pad reference values for tensor/tests/operations/pad.test.ts.

Run: python tensor/tests/operations/pad-numpy-ref.py
Writes pad-numpy-ref.json (NumPy version + cases: input, pads, mode, output).
"""
import json
import numpy as np

import os
print("numpy", np.__version__)

cases = []


def add(name, arr, widths, mode):
    a = np.array(arr, dtype=float)
    out = np.pad(a, widths, mode=mode)
    cases.append({"name": name, "mode": mode, "in": a.tolist(), "pad": widths,
                  "shape": list(out.shape), "out": out.ravel().tolist()})


for m in ["constant", "edge", "reflect", "wrap", "symmetric"]:
    add(f"1d_{m}_2_2", [1, 2, 3], [[2, 2]], m)
    add(f"1d_{m}_1_3", [1, 2, 3, 4], [[1, 3]], m)
    # reflect here requires pad < axis size (MathTS restriction), so axis 0 uses [1, 1]
    add(f"2d_{m}", [[1, 2, 3], [4, 5, 6]], [[1, 1], [2, 1]] if m == "reflect" else [[1, 2], [2, 1]], m)
for m in ["wrap", "symmetric"]:
    add(f"1d_{m}_big", [1, 2, 3], [[7, 5]], m)
    add(f"2d_{m}_big", [[1, 2, 3], [4, 5, 6]], [[3, 5], [4, 7]], m)

out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "pad-numpy-ref.json")
with open(out_path, "w") as f:
    json.dump({"numpy": np.__version__, "cases": cases}, f)
print("wrote", out_path, len(cases), "cases")
