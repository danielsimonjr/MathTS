#!/usr/bin/env python3
"""Reference values of the N-D binary and greyscale morphology (#1674 rows 4, 5, 57-61, 78,
85-88; #1675 rows 4, 5) from scipy.ndimage.

Run: python3 functions/tests/image/parity-1674/nd-morphology-ref.py
"""
from pathlib import Path

import numpy as np
import scipy
from scipy import ndimage as ndi

from refcases import UNDEFINED, Cases

rng = np.random.default_rng(16740)
c = Cases({"scipy": scipy.__version__, "numpy": np.__version__})

for rank in (1, 2, 3):
    for conn in range(0, 5):
        c.add("generateBinaryStructure", f"{rank} {conn}", [rank, conn],
              ndi.generate_binary_structure(rank, conn))

arrays = {
    "line": rng.random(14) < 0.6,
    "sparse": rng.random((6, 7)) < 0.3,
    "dense": rng.random((6, 7)) < 0.8,
    "volume": rng.random((3, 4, 4)) < 0.6,
}
refs = {k: c.input(k, v) for k, v in arrays.items()}
full = {k: np.ones((3,) * v.ndim) for k, v in arrays.items()}
lop = {"line": np.array([1, 1, 0, 1]), "sparse": np.array([[1, 1, 0, 1], [0, 1, 1, 0]]),
       "dense": np.array([[1, 1, 0, 1], [0, 1, 1, 0]]),
       "volume": np.array([[[1, 1], [0, 1]], [[1, 0], [1, 1]], [[0, 1], [0, 0]]])}
FN = {"binaryErosion": ndi.binary_erosion, "binaryDilation": ndi.binary_dilation,
      "binaryOpening": ndi.binary_opening, "binaryClosing": ndi.binary_closing}
for name, a in arrays.items():
    mask = rng.random(a.shape) < 0.7
    for js, f in FN.items():
        c.add(js, f"{name} default", [refs[name]], f(a))
        c.add(js, f"{name} full", [refs[name], {"structure": full[name]}], f(a, full[name]))
        for border in (0, 1):
            c.add(js, f"{name} lopsided border {border}",
                  [refs[name], {"structure": lop[name], "borderValue": border}],
                  f(a, lop[name], border_value=border))
        c.add(js, f"{name} origin", [refs[name], {"structure": lop[name], "origin": -1}],
              f(a, lop[name], origin=-1))
        c.add(js, f"{name} 2 iterations", [refs[name], {"iterations": 2}], f(a, iterations=2))
        c.add(js, f"{name} mask", [refs[name], {"mask": mask, "iterations": 3}],
              f(a, mask=mask, iterations=3))
        if js in ("binaryErosion", "binaryDilation"):
            c.add(js, f"{name} until stable", [refs[name], {"mask": mask, "iterations": 0}],
                  f(a, mask=mask, iterations=0))
    c.add("binaryPropagation", name, [refs[name], {"mask": np.logical_or(a, mask)}],
          ndi.binary_propagation(a, mask=np.logical_or(a, mask)))
    seed = np.logical_and(a, rng.random(a.shape) < 0.2)
    c.add("binaryPropagation", f"{name} full", [seed, {"mask": a, "structure": full[name]}],
          ndi.binary_propagation(seed, mask=a, structure=full[name]))
    c.add("binaryPropagation", f"{name} border", [seed, {"mask": a, "borderValue": 1}],
          ndi.binary_propagation(seed, mask=a, border_value=1))
    c.add("binaryFillHoles", name, [refs[name]], ndi.binary_fill_holes(a))
    c.add("binaryFillHoles", f"{name} full", [refs[name], {"structure": full[name]}],
          ndi.binary_fill_holes(a, full[name]))
    c.add("binaryHitOrMiss", name, [refs[name]], ndi.binary_hit_or_miss(a))
    small = np.zeros((3,) * a.ndim)
    small[(1,) * a.ndim] = 1
    c.add("binaryHitOrMiss", f"{name} one structure", [refs[name], small],
          ndi.binary_hit_or_miss(a, small))
    other = np.zeros((2,) * a.ndim)
    other[(0,) * a.ndim] = 1
    c.add("binaryHitOrMiss", f"{name} two structures", [refs[name], small, other],
          ndi.binary_hit_or_miss(a, small, other))
    c.add("binaryHitOrMiss", f"{name} origins",
          [refs[name], small, other, {"origin1": 1, "origin2": -1}],
          ndi.binary_hit_or_miss(a, small, other, origin1=1, origin2=-1))
for js, f in FN.items():
    c.add(js, "volume axes", [refs["volume"], {"axes": [0, 2]}], f(arrays["volume"], axes=(0, 2)))
c.add("binaryFillHoles", "volume axes", [refs["volume"], {"axes": [1, 2]}],
      ndi.binary_fill_holes(arrays["volume"], axes=(1, 2)))
c.add("binaryHitOrMiss", "volume axes", [refs["volume"], UNDEFINED, UNDEFINED, {"axes": [1, 2]}],
      ndi.binary_hit_or_miss(arrays["volume"], axes=(1, 2)))

greys = {
    "gline": rng.integers(0, 30, 13).astype(float),
    "gimg": rng.integers(0, 60, (5, 6)).astype(float),
    "gvol": rng.integers(0, 20, (2, 3, 4)).astype(float),
}
grefs = {k: c.input(k, v) for k, v in greys.items()}
GREY = {"greyErosion": ndi.grey_erosion, "greyDilation": ndi.grey_dilation,
        "greyOpening": ndi.grey_opening, "greyClosing": ndi.grey_closing,
        "morphologicalGradient": ndi.morphological_gradient,
        "morphologicalLaplace": ndi.morphological_laplace}
for name, a in greys.items():
    foot = lop[{"gline": "line", "gimg": "sparse", "gvol": "volume"}[name]]
    heights = rng.integers(-3, 9, foot.shape).astype(float)
    for js, f in GREY.items():
        c.add(js, f"{name} size 3", [grefs[name], {"size": 3}], f(a, size=3))
        c.add(js, f"{name} size 2", [grefs[name], {"size": 2}], f(a, size=2))
        c.add(js, f"{name} footprint", [grefs[name], {"footprint": foot}], f(a, footprint=foot))
        c.add(js, f"{name} structure", [grefs[name], {"structure": heights}],
              f(a, structure=heights))
        c.add(js, f"{name} both", [grefs[name], {"structure": heights, "footprint": foot}],
              f(a, structure=heights, footprint=foot))
        c.add(js, f"{name} origin", [grefs[name], {"footprint": foot, "origin": -1}],
              f(a, footprint=foot, origin=-1))
        for mode in ("constant", "nearest", "mirror", "wrap"):
            c.add(js, f"{name} {mode}",
                  [grefs[name], {"structure": heights, "footprint": foot, "mode": mode, "cval": 7}],
                  f(a, structure=heights, footprint=foot, mode=mode, cval=7))
for js in ("greyErosion", "greyDilation", "greyOpening", "greyClosing"):
    c.add(js, "axes", [grefs["gvol"], {"size": 3, "axes": [0, 2]}],
          GREY[js](greys["gvol"], size=3, axes=(0, 2)))

c.write(Path(__file__).with_name("nd-morphology-ref.json"))
