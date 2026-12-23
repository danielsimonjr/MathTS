"""Reference values for transport delays in control loops.

Run: python gen-loop-delays-ref.py   (writes loop-delays-ref.json next to this file)

No engine lists the margins of a delayed loop without a rational approximation, so the
crossovers are solved here with mpmath from the loop formula itself: sign changes on a dense
grid, refined at 30 digits. Closed-loop stability comes from the rightmost characteristic roots
of the delay-differential equation, by Chebyshev collocation of its solution operator (Breda,
Maset, Vermiglio 2005), or from numpy.roots in discrete time. Time responses come from
scipy.signal.lsim on the delay-free channels with shifted inputs. Margins without delays come
from python-control.
"""

import json
import os
import warnings

import control
import mpmath as mp
import numpy as np
import scipy
import scipy.signal as sig

warnings.filterwarnings("ignore")
mp.mp.dps = 30


def poly(c, s):
    return mp.polyval([mp.mpf(repr(float(v))) for v in c], s)


def vec_poly(c, s):
    return np.polyval(np.asarray(c, dtype=complex), s)


def crossovers(fast, exact, top, nyquist=None):
    """Gain and phase crossovers on [0, top): sampled with numpy, refined with mpmath."""
    w = np.concatenate([np.geomspace(1e-6, 1e-2, 4000), np.linspace(1e-2, top, 400001)[1:]])
    L = fast(w)
    gain, phase = [], []
    g = np.abs(L) - 1
    for k in np.nonzero(g[:-1] * g[1:] < 0)[0]:
        f = lambda x: abs(exact(x)) - 1
        gain.append(mp.findroot(f, (w[k], w[k + 1]), solver="anderson", tol=1e-26))
    im = L.imag
    for k in np.nonzero((im[:-1] * im[1:] < 0) & (L.real[:-1] < 0) & (L.real[1:] < 0))[0]:
        f = lambda x: mp.im(exact(x))
        phase.append(mp.findroot(f, (w[k], w[k + 1]), solver="anderson", tol=1e-26))
    try:
        if mp.re(exact(mp.mpf(0))) < 0:
            phase.insert(0, mp.mpf(0))
    except ZeroDivisionError:
        pass  # a pole at zero frequency
    if nyquist is not None and mp.re(exact(nyquist)) < 0:
        phase.append(nyquist)
    pm = [float(mp.degrees(mp.arg(-exact(x)))) for x in gain]
    return {
        "gain": [float(x) for x in gain],
        "phaseMargin": pm,
        "phase": [float(x) for x in phase],
        "gainMargin": [float(1 / abs(exact(x))) for x in phase],
    }


def rightmost(A0, terms, N=60):
    """Largest real part of the roots of x' = A0 x + sum Aj x(t - tau_j)."""
    n = A0.shape[0]
    tmax = max(t for t, _ in terms)
    x = np.cos(np.pi * np.arange(N + 1) / N)
    c = np.hstack([2, np.ones(N - 1), 2]) * (-1.0) ** np.arange(N + 1)
    X = np.tile(x, (N + 1, 1)).T
    dX = X - X.T
    D = np.outer(c, 1 / c) / (dX + np.eye(N + 1))
    D = (D - np.diag(D.sum(axis=1))) * 2 / tmax
    theta = tmax * (x - 1) / 2
    M = np.kron(D, np.eye(n))
    M[:n, :] = 0
    M[:n, :n] = A0
    b = np.ones(N + 1)
    b[0] = b[-1] = 0.5
    b *= (-1.0) ** np.arange(N + 1)
    for tau, Aj in terms:
        d = -tau - theta
        if np.min(np.abs(d)) < 1e-14:
            row = (np.abs(d) < 1e-14).astype(float)
        else:
            row = b / d / np.sum(b / d)
        M[:n, :] += np.kron(row, Aj)
    return float(np.max(np.linalg.eigvals(M).real))


out = {
    "engine": {
        "python-control": control.__version__,
        "scipy": scipy.__version__,
        "numpy": np.__version__,
        "mpmath": mp.__version__,
    }
}

# --- Continuous loops N/D exp(-s T) -------------------------------------------------------
cases = [
    ("lag", [2], [1, 1], 1.0),
    ("lagLongDelay", [2], [1, 1], 5.0),
    ("third order", [4], [1, 3, 3, 1], 0.3),
    ("integrator", [1.4], [1, 0], 1.0),
    ("integratorTooLate", [1.7], [1, 0], 1.0),
    ("resonant", [1, 1], [1, 0.1, 4, 0], 2.0),
    ("sharp resonance", [0.5], [1, 0.02, 1], 0.7),
    ("double integrator", [1, 0.25], [1, 0, 0], 0.2),
    ("unstable plant", [2], [1, -1], 0.1),
    ("unstable plant too late", [2], [1, -1], 0.6),
    ("right half-plane zero", [-0.5, 1], [1, 2, 1], 0.4),
    ("oscillator", [0.3], [1, 0, 1], 4.0),
]
rows = []
for name, num, den, T in cases:
    fast = lambda w: vec_poly(num, 1j * w) / vec_poly(den, 1j * w) * np.exp(-1j * w * T)
    exact = lambda w: poly(num, mp.mpc(0, w)) / poly(den, mp.mpc(0, w)) * mp.expjpi(-w * mp.mpf(repr(T)) / mp.pi)
    r = crossovers(fast, exact, 40.0)
    A, B, C, D = sig.tf2ss(num, den)
    r.update(name=name, num=num, den=den, delay=T, rightmost=rightmost(A, [(T, -B @ C)]))
    rows.append(r)
out["continuous"] = rows

# --- Discrete loops z^-k N/D --------------------------------------------------------------
rows = []
for name, num, den, k, dt in [
    ("lag", [0.5], [1, -0.5], 3, 0.5),
    ("integrator", [0.1], [1, -1], 5, 0.1),
    ("integrator too late", [0.1], [1, -1], 20, 0.1),
    ("oscillatory", [0.1, 0.3], [1, -1.2, 0.5], 2, 1.0),
    ("long delay", [0.02, 0.01], [1, -1.7, 0.72], 40, 0.2),
]:
    fast = lambda w: vec_poly(num, np.exp(1j * w * dt)) / vec_poly(den, np.exp(1j * w * dt)) * np.exp(-1j * k * w * dt)
    def exact(w):
        z = mp.expj(w * mp.mpf(repr(dt)))
        return poly(num, z) / poly(den, z) * z ** (-k)
    r = crossovers(fast, exact, np.pi / dt * (1 - 1e-9), mp.pi / mp.mpf(repr(dt)))
    closed = np.polyadd(np.concatenate([den, np.zeros(k)]), num)
    r.update(name=name, num=num, den=den, delay=k, dt=dt, spectralRadius=float(np.max(np.abs(np.roots(closed)))))
    rows.append(r)
out["discrete"] = rows

# --- Internal delays ----------------------------------------------------------------------
# inner: g/s * F/(1 + F) with F = exp(-s/2)/(s + 1); states: [x, integrator].
g = 3.0
F = lambda s, e: e(-s / 2) / (s + 1)
r = crossovers(
    lambda w: g / (1j * w) * F(1j * w, np.exp) / (1 + F(1j * w, np.exp)),
    lambda w: g / mp.mpc(0, w) * F(mp.mpc(0, w), mp.exp) / (1 + F(mp.mpc(0, w), mp.exp)),
    40.0,
)
# x' = -x + v(t - 1/2), v = w - y1 ... with y1 = x(t - 1/2): x' = -x - x(t - 1/2) + w; q' = 3 x(t - 1/2); w = -q.
r["rightmost"] = rightmost(np.array([[-1.0, -1.0], [0, 0]]), [(0.5, np.array([[-1.0, 0], [g, 0]]))])
r["gainOfIntegrator"] = g
out["innerLoop"] = r
# state delay: x' = -x - 1/2 x(t - 1) + u, y = 4 x(t - 0.3)
H = lambda s, e: 4 * e(-0.3 * s) / (s + 1 + e(-s) / 2)
Hm = lambda s: 4 * mp.exp(-mp.mpf("0.3") * s) / (s + 1 + mp.exp(-s) / 2)
r = crossovers(lambda w: H(1j * w, np.exp), lambda w: Hm(mp.mpc(0, w)), 40.0)
r["rightmost"] = rightmost(np.array([[-1.0]]), [(1.0, np.array([[-0.5]])), (0.3, np.array([[-4.0]]))])
out["stateDelay"] = r

# --- Margins at zero frequency, without delay (python-control) ------------------------------
rows = []
for num, den in [([-2], [1, 1]), ([-0.5], [1, 1]), ([2], [1, -1]), ([3, 0.6], [1, 2, -1])]:
    gm, pm, _, wg, wp, _ = control.stability_margins(control.tf(num, den), returnall=True)
    rows.append(dict(num=num, den=den, gm=gm.tolist(), wg=wg.tolist(), pm=pm.tolist(), wp=wp.tolist()))
out["zeroFrequency"] = rows

# --- Time responses with channel delays -----------------------------------------------------
A = np.array([[-1.0, 0.5], [-0.3, -2.0]])
B = np.array([[1.0, 0.2], [0.0, 1.5]])
C = np.array([[1.0, -1.0], [0.5, 2.0]])
D = np.array([[0.0, 0.3], [0.7, 0.0]])
din, dout = [0.25, 0.6], [0.0, 0.35]
dio = [[0.1, 0.0], [0.05, 0.2]]
t = np.arange(0, 41) * 0.1
u = np.column_stack([np.sin(3 * t) + 0.5, np.where(t < 2, t, 2 - t)])
fine = np.arange(0, 4001) * 0.001
at = lambda s: np.rint(s * 1000).astype(int)


def response(interp, single):
    y = np.zeros((len(t), 2))
    for j in range(2):
        if single is not None and j != single:
            continue
        base = np.ones(len(fine)) if single is not None else (
            np.interp(fine, t, u[:, j]) if interp else u[np.minimum((fine + 1e-9) // 0.1, 40).astype(int), j]
        )
        for i in range(2):
            tau = din[j] + dout[i] + dio[i][j]
            shifted = np.zeros(len(fine))
            k = at(tau)
            shifted[k:] = base[: len(fine) - k]
            # The undelayed response is exact on the fine grid; it is sampled k steps late.
            _, r, _ = sig.lsim((A, B[:, [j]], C[[i], :], D[[i], :][:, [j]]), base, fine, interp=interp)
            late = np.zeros(len(fine))
            late[k:] = r[: len(fine) - k]
            y[:, i] += late[at(t)]
    return y


def free(x0):
    from scipy.linalg import expm

    return [[float(C[i] @ expm(A * max(0.0, v - dout[i])) @ x0) for i in range(2)] for v in t]


out["responses"] = {
    "A": A.tolist(), "B": B.tolist(), "C": C.tolist(), "D": D.tolist(),
    "inputDelay": din, "outputDelay": dout, "ioDelay": dio,
    "t": t.tolist(), "u": u.tolist(),
    "foh": response(True, None).tolist(),
    "zoh": response(False, None).tolist(),
    "step": [response(False, j).tolist() for j in range(2)],
    "x0": [1.0, -0.4],
    "initial": free(np.array([1.0, -0.4])),
}

path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "loop-delays-ref.json")
with open(path, "w") as f:
    json.dump(out, f, indent=1)
    f.write("\n")
