"""Sobol points of scipy.stats.qmc.Sobol (Joe and Kuo direction numbers, no scrambling), which
come in Gray code order, for #1678. Writes sobol-1678-ref.json. Run: python sobol-1678-ref.py
"""

import json
import os

import scipy
from scipy.stats import qmc

pts = qmc.Sobol(7, scramble=False, bits=30).random(64)
out = dict(generated_by="sobol-1678-ref.py", engines=dict(scipy=scipy.__version__),
           graycode=pts.tolist(), high=qmc.Sobol(200, scramble=False, bits=30).random(16)[:, 190:].tolist(),
           halton=qmc.Halton(3, scramble=False).random(12).tolist())
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "sobol-1678-ref.json"), "w") as fh:
    json.dump(out, fh)
    fh.write("\n")
