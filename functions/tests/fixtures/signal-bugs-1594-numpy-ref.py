"""Generate NumPy/SciPy reference values for functions/tests/signal/signal-bugs-1594.test.ts.

Run: python functions/tests/fixtures/signal-bugs-1594-numpy-ref.py
Writes signal-bugs-1594-numpy-ref.json next to this script.
"""
import json
import os

import numpy as np
import scipy
from scipy.signal import hilbert

out = {"numpy": np.__version__, "scipy": scipy.__version__}


def ri(z):
    z = np.asarray(z)
    return {"re": np.real(z).tolist(), "im": np.imag(z).tolist()}


rng = np.random.default_rng(1594)
fft2d = []
for shape in [(3, 3), (5, 7), (6, 4), (1, 5), (4, 4), (2, 3), (7, 2)]:
    x = rng.normal(size=shape).round(6)
    fft2d.append({"x": x.tolist(), "y": ri(np.fft.fft2(x))})
fft2d.append({"x": [[1, 2, 3], [4, 5, 6], [7, 8, 9]], "y": ri(np.fft.fft2([[1, 2, 3], [4, 5, 6], [7, 8, 9]]))})
out["fft2d"] = fft2d

hilberts = []
for n in [1, 2, 3, 5, 6, 7, 8, 12, 13]:
    x = rng.normal(size=n).round(6)
    hilberts.append({"x": x.tolist(), "im": np.imag(hilbert(x)).tolist()})
hilberts.append({"x": [1, 2, 3, 4, 3, 1], "im": np.imag(hilbert([1, 2, 3, 4, 3, 1])).tolist()})
out["hilbert"] = hilberts

convs = []
pairs = [([1, 2, 3, 4, 5], [1, 1, 1]), ([1, 2, 3], [1, 2, 3, 4, 5]), ([2, -1], [3]), ([1, 2, 3, 4], [0.5, 2])]
for a, b in pairs:
    for mode in ["full", "same", "valid"]:
        convs.append({"a": a, "b": b, "mode": mode, "conv": np.convolve(a, b, mode).tolist(),
                      "corr": np.correlate(a, b, mode).tolist()})
out["conv"] = convs

rffts = []
for x in [[1, 2, 3], [1, 2, 3, 4], [0.5, -1, 2, 3, 1]]:
    for n in [None, 2, 3, 4, 6, 8]:
        y = np.fft.rfft(x) if n is None else np.fft.rfft(x, n)
        rffts.append({"x": x, "n": n, "y": ri(y)})
out["rfft"] = rffts

out["sinc"] = {"x": [-1.5, -1, -0.5, 0, 0.5, 1, 2.25], "y": np.sinc([-1.5, -1, -0.5, 0, 0.5, 1, 2.25]).tolist()}

path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "signal-bugs-1594-numpy-ref.json")
with open(path, "w") as fh:
    json.dump(out, fh, separators=(",", ":"))
    fh.write("\n")
print(path)
