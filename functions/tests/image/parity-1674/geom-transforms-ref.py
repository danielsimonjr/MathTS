#!/usr/bin/env python3
"""Reference values of the interpolating transforms (#1674 rows 2, 50, 53, 55, 79; #1675 rows
13, 15, 16) from scipy.ndimage.

Run: python3 functions/tests/image/parity-1674/geom-transforms-ref.py
"""
from pathlib import Path

import numpy as np
import scipy
from scipy import ndimage as ndi

from refcases import Cases, Flag

rng = np.random.default_rng(1674)
c = Cases({"scipy": scipy.__version__, "numpy": np.__version__})
line = rng.integers(0, 20, 9).astype(float)
img = rng.integers(0, 50, (6, 7)).astype(float)
vol = rng.integers(0, 9, (3, 4, 5)).astype(float)
L, I, V = c.input("line", line), c.input("img", img), c.input("vol", vol)
MODES = ["reflect", "grid-mirror", "constant", "grid-constant", "nearest", "mirror", "wrap",
         "grid-wrap"]
ORDERS = range(6)

for order in ORDERS:
    for mode in ["mirror", "reflect", "grid-wrap", "constant", "nearest", "wrap", "grid-constant"]:
        c.add("splineFilter1d", f"{order} {mode}", [L, order, 0, {"mode": mode}],
              ndi.spline_filter1d(line, order, 0, mode=mode))
    c.add("splineFilter1d", f"axis 0 order {order}", [I, order, 0],
          ndi.spline_filter1d(img, order, 0))
    if order >= 2:
        c.add("splineFilter", f"order {order}", [I, order], ndi.spline_filter(img, order))
c.add("splineFilter", "3-D reflect", [V, 3, {"mode": "reflect"}],
      ndi.spline_filter(vol, 3, mode="reflect"))

pts = np.concatenate([np.linspace(-21.3, 27.9, 34), [0.0, 8.0, -1.0, 9.0, 8.5, -0.5, 4.0]])
P = c.input("points", pts)
q = np.stack([rng.uniform(-9, 14, 24), rng.uniform(-9, 14, 24)])
Q0, Q1 = c.input("q0", q[0].reshape(4, 6)), c.input("q1", q[1].reshape(4, 6))
for mode in MODES:
    for order in ORDERS:
        opt = {"order": order, "mode": mode, "cval": 2.5}
        c.add("mapCoordinates", f"1-D {mode} {order}", [L, [P], opt],
              ndi.map_coordinates(line, [pts], order=order, mode=mode, cval=2.5), 1e-11)
    for order in (1, 3, 4):
        opt = {"order": order, "mode": mode, "cval": -1}
        c.add("mapCoordinates", f"2-D {mode} {order}", [I, [Q0, Q1], opt],
              ndi.map_coordinates(img, q.reshape(2, 4, 6), order=order, mode=mode, cval=-1.0),
              1e-11)
c.add("mapCoordinates", "no prefilter", [I, [Q0, Q1], {"mode": "mirror", "prefilter": Flag(False)}],
      ndi.map_coordinates(img, q.reshape(2, 4, 6), mode="mirror", prefilter=False), 1e-11)
c.add("mapCoordinates", "3-D", [V, [[0.5, 1.2], [1.1, 2.9], [3.3, 0.4]]],
      ndi.map_coordinates(vol, [[0.5, 1.2], [1.1, 2.9], [3.3, 0.4]]))

m = np.array([[0.9, -0.3], [0.2, 1.1]])
for mode in MODES:
    c.add("ndAffineTransform", f"2x2 {mode}", [I, m, {"offset": [0.4, -0.7], "mode": mode}],
          ndi.affine_transform(img, m, [0.4, -0.7], mode=mode), 1e-11)
c.add("ndAffineTransform", "shape, order 1",
      [I, m, {"offset": 1.5, "outputShape": [4, 9], "order": 1, "cval": 7}],
      ndi.affine_transform(img, m, 1.5, output_shape=(4, 9), order=1, cval=7))
c.add("ndAffineTransform", "diagonal", [I, [0.7, 1.3], {"offset": [0.7, -0.4], "order": 2}],
      ndi.affine_transform(img, [0.7, 1.3], [0.7, -0.4], order=2))
hom = np.array([[0.9, -0.3, 0.6], [0.2, 1.1, -0.2], [0, 0, 1]])
c.add("ndAffineTransform", "homogeneous", [I, hom], ndi.affine_transform(img, hom))
c.add("ndAffineTransform", "homogeneous without last row", [I, hom[:2]],
      ndi.affine_transform(img, hom[:2]))
c.add("ndAffineTransform", "rank change", [V, [[1, 0], [0, 1], [0.5, 0.5]], {"outputShape": [3, 4]}],
      ndi.affine_transform(vol, np.array([[1, 0], [0, 1], [0.5, 0.5]]), output_shape=(3, 4)))

for mode in MODES:
    c.add("ndShift", f"{mode}", [I, [1.4, -2.3], {"mode": mode, "cval": 3}],
          ndi.shift(img, [1.4, -2.3], mode=mode, cval=3), 1e-11)
    c.add("ndShift", f"integer {mode}", [L, 3, {"mode": mode, "order": 1}],
          ndi.shift(line, 3, mode=mode, order=1))
c.add("ndShift", "3-D scalar", [V, 0.5, {"order": 5}], ndi.shift(vol, 0.5, order=5))

for order in ORDERS:
    c.add("ndZoom", f"up {order}", [I, 1.7, {"order": order}], ndi.zoom(img, 1.7, order=order), 1e-11)
    c.add("ndZoom", f"down {order}", [I, [0.5, 0.9], {"order": order, "mode": "nearest"}],
          ndi.zoom(img, [0.5, 0.9], order=order, mode="nearest"), 1e-11)
for mode in ["grid-constant", "grid-wrap", "reflect", "mirror", "nearest"]:
    c.add("ndZoom", f"grid {mode}", [I, [2, 1.5], {"mode": mode, "gridMode": Flag(True)}],
          ndi.zoom(img, [2, 1.5], mode=mode, grid_mode=True), 1e-11)
c.add("ndZoom", "identity", [I, 1], ndi.zoom(img, 1))
c.add("ndZoom", "ties to even", [[1, 2, 3, 4, 5], 0.5, {"order": 1}],
      ndi.zoom(np.arange(1.0, 6.0), 0.5, order=1))
c.add("ndZoom", "single output row", [I, [0.2, 1], {"order": 1}],
      ndi.zoom(img, [0.2, 1], order=1))
c.add("ndZoom", "3-D", [V, [1, 2, 0.6], {"order": 1}], ndi.zoom(vol, [1, 2, 0.6], order=1))

for angle in (0, 30, -45, 90, 180, 270, 123.4):
    c.add("ndRotate", f"angle {angle}", [I, angle], ndi.rotate(img, angle), 1e-11)
c.add("ndRotate", "keep shape", [I, 20, {"reshape": Flag(False), "order": 1, "mode": "nearest"}],
      ndi.rotate(img, 20, reshape=False, order=1, mode="nearest"))
c.add("ndRotate", "3-D plane", [V, 40, {"axes": [0, 2], "order": 1}],
      ndi.rotate(vol, 40, axes=(0, 2), order=1))
c.add("ndRotate", "3-D default axes", [V, 90, {"order": 1}], ndi.rotate(vol, 90, order=1))
c.write(Path(__file__).with_name("geom-transforms-ref.json"))
