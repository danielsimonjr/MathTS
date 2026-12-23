#!/usr/bin/env python3
"""Reference values of the projection functions (#1674 rows 48, 71, 72, 90; #1675 row 7).

No free engine has the fan-beam functions, and `iradon` of GNU Octave samples an odd-sized image on
another pixel grid than MATLAB. The values come from an independent numpy/scipy implementation of
the documented definitions:

- iradon: the filter is applied as a convolution with the band-limited ramp in the space domain
  (Kak and Slaney, eq. 3.29) for 'ram-lak', and as numpy.fft products for the windowed ramps;
  interpolation by numpy and scipy.interpolate.
- fan beams: the ray (beta, gamma) is the parallel ray theta = beta + gamma, rho = D sin(gamma);
  resampling by scipy.interpolate.RegularGridInterpolator on explicitly periodic grids.

Run: python3 functions/tests/image/parity-1674/projections-ref.py
"""
import math
from pathlib import Path

import numpy as np
import scipy
from scipy.interpolate import CubicSpline, PchipInterpolator, RegularGridInterpolator

from refcases import Cases

rng = np.random.default_rng(16745)
c = Cases({"scipy": scipy.__version__, "numpy": np.__version__})


def radon(a, theta):
    """Pixels split into 2 x 2 parts, each shared linearly between two positions."""
    rows, cols = a.shape
    oy, ox = (rows - 1) // 2, (cols - 1) // 2
    last = math.ceil(math.hypot(rows - 1 - oy, cols - 1 - ox)) + 1
    y, x = np.mgrid[:rows, :cols]
    x, y = x - ox, oy - y
    out = np.zeros((2 * last + 2, len(theta)))
    for k, t in enumerate(np.radians(theta)):
        for dx in (-0.25, 0.25):
            for dy in (-0.25, 0.25):
                p = ((x + dx) * math.cos(t) + (y + dy) * math.sin(t)).ravel() + last
                i = np.floor(p).astype(int)
                np.add.at(out[:, k], i, a.ravel() / 4 * (1 - (p - i)))
                np.add.at(out[:, k], i + 1, a.ravel() / 4 * (p - i))
    return out[:-1]


# --- iradon -----------------------------------------------------------------------------------
def ramp(n):
    k = np.arange(-n, n + 1)
    with np.errstate(divide="ignore"):
        return np.where(k == 0, 0.25, np.where(k % 2 == 0, 0, -1 / (np.pi * k.astype(float)) ** 2))


WINDOW = {"shepp-logan": lambda f, d: np.sinc(f / (2 * d)),
          "cosine": lambda f, d: np.cos(np.pi * f / (2 * d)),
          "hamming": lambda f, d: 0.54 + 0.46 * np.cos(np.pi * f / d),
          "hann": lambda f, d: 0.5 + 0.5 * np.cos(np.pi * f / d)}


def filtered(p, name, d):
    n = len(p)
    if name == "none":
        return p
    if name == "ram-lak" and d == 1:
        return 2 * np.apply_along_axis(lambda v: np.convolve(v, ramp(n))[n:2 * n], 0, p)
    order = max(64, 2 ** math.ceil(math.log2(2 * n)))
    h = np.roll(ramp(order // 2)[:-1], -(order // 2))
    f = np.abs(np.fft.fftfreq(order)) * 2  # fraction of the Nyquist frequency
    gain = 2 * np.fft.fft(h).real * (WINDOW[name](f, d) if name != "ram-lak" else 1)
    gain = np.where(f > d, 0, gain)
    return np.fft.ifft(np.fft.fft(p, order, axis=0) * gain[:, None], axis=0).real[:n]


def iradon(p, theta, interpolation="linear", name="ram-lak", d=1.0, size=None):
    n = len(p)
    size = size or 2 * math.floor(n / (2 * math.sqrt(2)))
    q = filtered(p, name, d)
    centre = (size - 1) // 2
    margin = max(0, math.ceil((size - centre) * math.sqrt(2)) + 1 - (n - 1) // 2)
    q = np.pad(q, [(margin, margin), (0, 0)])
    at = np.arange(len(q)) - margin - (n - 1) // 2
    row, col = np.mgrid[:size, :size]
    out = np.zeros((size, size))
    for k, t in enumerate(theta):
        s = (col - centre) * math.cos(math.radians(t)) + (centre - row) * math.sin(math.radians(t))
        if interpolation == "linear":
            out += np.interp(s, at, q[:, k])
        elif interpolation == "nearest":
            out += q[np.floor(s + 0.5).astype(int) - at[0], k]
        elif interpolation == "cubic":
            x = np.abs(s[..., None] - at)
            w = np.where(x <= 1, 1.5 * x**3 - 2.5 * x**2 + 1,
                         np.where(x < 2, -0.5 * x**3 + 2.5 * x**2 - 4 * x + 2, 0))
            out += w @ q[:, k]
        else:
            fit = CubicSpline if interpolation == "spline" else PchipInterpolator
            out += fit(at, q[:, k])(s)
    return out * math.pi / (2 * len(theta))


img = rng.integers(0, 20, (7, 6)).astype(float)
theta = np.arange(0, 180, 20.0)
p = radon(img, theta)
P = c.input("projections", p)
c.add("iradon", "default", [P, 20], iradon(p, theta))
c.add("iradon", "even angles", [P], iradon(p, theta))
for name in ("none", "shepp-logan", "cosine", "hamming", "hann", "ram-lak"):
    for d in (1, 0.6):
        c.add("iradon", f"{name} {d}", [P, theta, {"filter": name, "frequencyScaling": d}],
              iradon(p, theta, name=name, d=d), 1e-11)
# Rays that hit a half-integer position round to a side that depends on the last bit of the
# cosine, so 'nearest' uses angles without such ties.
odd = theta + 3.7
po = radon(img, odd)
c.add("iradon", "nearest", [po, odd, {"interpolation": "nearest", "outputSize": 7}],
      iradon(po, odd, "nearest", size=7))
for how in ("pchip", "cubic", "spline"):  # 'cubic' is the convolution of Keys, as in interp1
    c.add("iradon", how, [P, theta, {"interpolation": how, "outputSize": 11}],
          iradon(p, theta, how, size=11), 1e-11)


# --- Fan beams --------------------------------------------------------------------------------
def sample(table, positions, angles, at, degrees):
    """Bilinear interpolation; `angles` covers 360 degrees and repeats."""
    wide = np.concatenate([table, table, table], axis=1)
    grid = np.concatenate([angles - 360, angles, angles + 360])
    f = RegularGridInterpolator((positions, grid), wide, bounds_error=False, fill_value=0)
    return f(np.stack([at, np.mod(degrees, 360)], -1))


def para2fan(p, distance, step, spacing=1.0, line=False, minimal=False, dtheta=1.0, drho=1.0):
    middle = (len(p) - 1) // 2
    rho = (np.arange(len(p)) - middle) * drho
    if p.shape[1] * dtheta < 200:
        p = np.concatenate([p, p[::-1]], axis=1)
    reach = middle * drho
    widest = math.asin(reach / distance)
    limit = distance * math.tan(widest) if line else math.degrees(widest)
    n = int(limit / spacing + 1e-9)
    s = np.arange(-n, n + 1) * spacing
    gamma = np.arctan(s / distance) if line else np.radians(s)
    span = 180 + 2 * math.degrees(gamma[-1]) + step if minimal else 360
    beta = np.arange(math.ceil(min(360, span) / step - 1e-9)) * step
    g, b = np.meshgrid(gamma, beta, indexing="ij")
    f = sample(p, rho, np.arange(p.shape[1]) * dtheta, distance * np.sin(g), b + np.degrees(g))
    return {"F": f, "sensorPositions": s, "rotationAngles": beta}


def fan2para(f, distance, step, spacing=1.0, line=False, minimal=False, dtheta=None, drho=None,
             cycle=180):
    n = (len(f) - 1) // 2
    s = np.arange(-n, n + 1) * spacing
    gamma = np.arctan(s / distance) if line else np.radians(s)
    beta = np.arange(f.shape[1]) * step
    drho = drho or distance * math.sin(math.atan(spacing / distance) if line
                                       else math.radians(spacing))
    m = int(distance * math.sin(gamma[-1]) / drho + 1e-9)
    rho = np.arange(-m, m + 1) * drho
    theta = np.arange(0, cycle - 1e-9, dtheta or step)
    r, t = np.meshgrid(rho, theta, indexing="ij")
    g = np.arcsin(r / distance)
    place = (lambda a: distance * np.tan(a)) if line else np.degrees
    if not minimal:
        v = sample(f, s, beta, place(g), t - np.degrees(g))
    else:
        read = RegularGridInterpolator((s, beta), f, bounds_error=False, fill_value=0)
        b = np.mod(t - np.degrees(g), 360)
        b = np.where(b > 360 - 1e-9, 0, b)
        mirror = b > beta[-1]
        b = np.where(mirror, np.mod(t + 180 + np.degrees(g), 360), b)
        b = np.where(b > 360 - 1e-9, 0, b)
        v = read(np.stack([place(np.where(mirror, -g, g)), b], -1))
    return {"P": v, "sensorPositions": rho, "rotationAngles": theta}


p180 = radon(img, np.arange(0, 180, 15.0))
p360 = radon(img, np.arange(0, 360, 30.0))
P180, P360 = c.input("halfcycle", p180), c.input("cycle", p360)
D = 19.0
c.add("para2fan", "default", [P180, D], para2fan(p180, D, 15, dtheta=15.0))
c.add("para2fan", "cycle", [P360, D, {"parallelCoverage": "cycle"}], para2fan(p360, D, 30,
                                                                             dtheta=30.0))
c.add("para2fan", "line", [P180, D, {"fanSensorGeometry": "line", "fanSensorSpacing": 0.7,
                                     "fanRotationIncrement": 22.5}],
      para2fan(p180, D, 22.5, 0.7, True, dtheta=15.0))
c.add("para2fan", "minimal", [P180, D, {"fanCoverage": "minimal", "fanSensorSpacing": 2,
                                        "parallelSensorSpacing": 0.5}],
      para2fan(p180, D, 15, 2.0, minimal=True, dtheta=15.0, drho=0.5))
fans = {}
for name, line, minimal, spacing in (("arc", False, False, 1.0), ("line", True, False, 0.8),
                                     ("minimalArc", False, True, 1.5),
                                     ("minimalLine", True, True, 0.8)):
    whole = radon(img, np.arange(0, 180, 20.0))
    fan = para2fan(whole, D, 20, spacing, line, minimal, dtheta=20.0)
    options = {"fanRotationIncrement": 20, "fanSensorSpacing": spacing,
               "fanSensorGeometry": "line" if line else "arc",
               "fanCoverage": "minimal" if minimal else "cycle"}
    c.add("fanbeam", name, [img, D, options], fan)
    F = c.input(name, fan["F"])
    c.add("fan2para", name, [F, D, options],
          fan2para(fan["F"], D, 20, spacing, line, minimal))
    c.add("fan2para", f"{name} grid",
          [F, D, {**options, "parallelSensorSpacing": 0.6, "parallelRotationIncrement": 45,
                  "parallelCoverage": "cycle"}],
          fan2para(fan["F"], D, 20, spacing, line, minimal, 45, 0.6, 360))
    para = fan2para(fan["F"], D, 20, spacing, line, minimal, drho=1.0)
    c.add("ifanbeam", name, [F, D, options], iradon(para["P"], para["rotationAngles"]), 1e-11)
    c.add("ifanbeam", f"{name} options",
          [F, D, {**options, "filter": "hann", "outputSize": 6, "frequencyScaling": 0.8}],
          iradon(para["P"], para["rotationAngles"], name="hann", d=0.8, size=6), 1e-11)
c.add("fanbeam", "default", [img[:2, :3], 8, {"fanSensorSpacing": 20}],
      para2fan(radon(img[:2, :3], np.arange(180.0)), 8, 1, 20))

c.write(Path(__file__).with_name("projections-ref.json"))
