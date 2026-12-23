#!/usr/bin/env python3
"""
Reference values for `dilog` and `Li` (issue #1625, rows 54 and 72) and `logIntegral` at its end
points.

mpmath 1.3.0, and SciPy for the convention `spence(x) = Li2(1 - x)` of `dilog`.
Run: python3 functions/tests/special/integrals-and-elliptic/dilog-li-1625-ref.py
"""
import json
from pathlib import Path

import mpmath as mp
import scipy
from scipy.special import spence

mp.mp.dps = 40
XS = [0, 1e-300, 1e-8, 0.1, 0.5, 0.999, 1, 1.0000001, 1.5, 2, 3, 10, 123.5, 1e10, 1e300]
out = {'mpmath': mp.__version__, 'scipy': scipy.__version__}
out['dilog'] = [{'x': x, 'value': float(mp.polylog(2, 1 - mp.mpf(x)).real)} for x in XS]
for r in out['dilog']:
    if r['x'] < 1e200:
        assert abs(spence(r['x']) - r['value']) <= 1e-13 * max(1, abs(r['value']))
# Below the cut the value of Li2 at 1 - x > 1 is the limit from below, as MATLAB and SciPy take it.
out['cut'] = [{'x': x, 're': float(mp.polylog(2, 1 - mp.mpf(x)).real), 'im': float(mp.polylog(2, 1 - mp.mpf(x)).imag)}
              for x in [-1e-3, -0.5, -1, -3, -100]]
out['Li'] = [{'x': x, 'value': float(mp.li(x, offset=True))} for x in [0, 1e-5, 0.5, 0.9, 1.1, 1.45, 2, 2.5, 10, 1000, 1e6, 1e15]]
Path(__file__).with_suffix('.json').write_text(json.dumps(out, indent=1) + '\n')
