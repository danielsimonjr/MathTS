"""Generate Pint/SciPy/NumPy reference values for functions/tests/numeric-units-1603.test.ts.

Run: python functions/tests/fixtures/numeric-units-1603-pint-ref.py
Writes numeric-units-1603-pint-ref.json next to this script. The numeric kernels are
SciPy/NumPy; Pint 0.26.2 attaches and checks the physical units of every result.
"""
import json
import os

import numpy as np
import pint
import scipy
from scipy.interpolate import CubicSpline, interp1d
from scipy.integrate import quad
from scipy.optimize import brentq, curve_fit

ureg = pint.UnitRegistry()
cases = []


def record(name, quantity, unit):
    q = quantity.to(unit)
    cases.append({"name": name, "value": float(q.magnitude), "unit": str(q.units)})


# linearInterp([0 s, 1 s], [0 m, 2 m], 0.5 s)
record("linearInterp", float(interp1d([0.0, 1.0], [0.0, 2.0])(0.5)) * ureg.m, "m")
# cubicSpline([0 s, 1 s, 2 s], [0 m, 2 m, 2 m])(0.5 s)
record("cubicSpline", float(CubicSpline([0.0, 1.0, 2.0], [0.0, 2.0, 2.0], bc_type="natural")(0.5)) * ureg.m, "m")
# romberg / quad / nintegrate of x => 3 m/s^2 * t over [0 s, 2 s]
record("integrate_accel", quad(lambda t: 3.0 * t, 0.0, 2.0)[0] * (ureg.m / ureg.s) * ureg.s, "m")  # 3 m/s^2 * t has units m/s
# x => x over [0 s, 2 s]
record("integrate_identity", quad(lambda t: t, 0.0, 2.0)[0] * ureg.s * ureg.s, "s^2")
# 3 m/s from 0 s to 1 min
record("integrate_mixed_limits", quad(lambda t: 3.0, 0.0, 60.0)[0] * (ureg.m / ureg.s) * ureg.s, "m")
# spring 100 N/m from 0 cm to 20 cm
record("integrate_spring", quad(lambda x: 100.0 * x, 0.0, 0.2)[0] * ureg.N * ureg.m, "J")  # integrand 100 N/m * x has units N
# findRoot of 0.5*g*t^2 - 10 m with g = 9.81 m/s^2 on [0 s, 5 s]
record("findRoot_freefall", brentq(lambda t: 0.5 * 9.81 * t * t - 10.0, 0.0, 5.0) * ureg.s, "s")
# curvefit p[0]*t through [0,1,2] s and [0,2,4] m
popt, _ = curve_fit(lambda t, v: v * t, [0.0, 1.0, 2.0], [0.0, 2.0, 4.0], p0=[1.0])
record("curvefit_slope", float(popt[0]) * ureg.m / ureg.s, "m/s")
# norm([3 m, 4 m])
record("norm", float(np.linalg.norm([3.0, 4.0])) * ureg.m, "m")
# lusolve([[2,1],[1,3]], [[5 N],[10 N]])
sol = np.linalg.solve(np.array([[2.0, 1.0], [1.0, 3.0]]), [5.0, 10.0]) * ureg.N
record("lusolve_x0", float(sol[0].to("N").magnitude) * ureg.N, "N")
record("lusolve_x1", float(sol[1].to("N").magnitude) * ureg.N, "N")

out = {
    "pint": pint.__version__,
    "scipy": scipy.__version__,
    "numpy": np.__version__,
    "cases": cases,
}
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "numeric-units-1603-pint-ref.json")
with open(path, "w") as f:
    json.dump(out, f, indent=2)
    f.write("\n")
print("wrote", path, len(cases), "cases")
