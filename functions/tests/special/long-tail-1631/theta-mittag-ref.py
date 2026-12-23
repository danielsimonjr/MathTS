"""Reference values of the #1631 Neville theta, modular lambda, Mittag-Leffler and Pauli functions.

mpmath: jtheta quotients with the nome from ellipk, and the Mittag-Leffler power series with enough digits
for its cancellation. sympy.physics.matrices.msigma gives the Pauli matrices.
Run: python theta-mittag-ref.py
"""
import mpmath as mp
from refkit import Ref
from sympy.physics.matrices import msigma

mp.mp.dps = 40
M = mp.mpf
r = Ref()


def neville(kind, z, m):
    if m == 1:
        return {"C": 1, "D": 1, "N": mp.cosh(z), "S": mp.sinh(z)}[kind]
    if m == 0:
        return {"C": mp.cos(z), "D": 1, "N": 1, "S": mp.sin(z)}[kind]
    m = M(m)
    K = mp.ellipk(m)
    q = mp.re(mp.exp(-mp.pi * mp.ellipk(1 - m) / K)) if m > 0 else -mp.exp(-mp.pi * mp.ellipk(1 / (1 - m)) / mp.ellipk(m / (m - 1)))
    v = mp.pi * z / (2 * K)
    n = {"S": 1, "C": 2, "D": 3, "N": 4}[kind]
    if kind == "S":
        w = mp.jtheta(1, v, q) / mp.jtheta(1, 0, q, 1) * 2 * K / mp.pi
    else:
        w = mp.jtheta(n, v, q) / mp.jtheta(n, 0, q)
    return w if isinstance(z, mp.mpc) else mp.re(w)


for kind in "CDNS":
    for z, m in [(0.7, 0.3), (1.0, 0.0), (1.3, 1.0), (2.5, 0.9), (-7.5, 0.6), (0.7, -2.0), (1e-5, 0.4), (3.0, 0.999999), (40.25, 0.5), (0.4, 1e-12), (2.0, -1e4)]:
        r.add("NevilleTheta" + kind, [z, m], neville(kind, M(z), m))
    for z, m in [(mp.mpc(0.5, 1.5), 0.3), (mp.mpc(1, -2), 0.8), (mp.mpc(0.2, 12), 0.5), (mp.mpc(0.5, 0.5), -1.5)]:
        r.add("NevilleTheta" + kind, [z, m], neville(kind, z, m), 1e-12)


def lam(tau):
    q = mp.exp(1j * mp.pi * tau)
    return (mp.jtheta(2, 0, q) / mp.jtheta(3, 0, q)) ** 4


r.add("ModularLambda", [mp.mpc(0, 1)], mp.mpc(0.5))
for t in [mp.mpc(0, 2), mp.mpc(0.3, 0.4), mp.mpc(-1.7, 0.2), mp.mpc(0.5, 0.08), mp.mpc(0, 0.1), mp.mpc(5, 3), mp.mpc(1, 0.5)]:
    r.add("ModularLambda", [t], lam(t), 1e-12)


def mittag(a, b, z):
    size = abs(z) ** (1 / M(a))
    with mp.workdps(int(60 + size / 2 + 20)):
        a, b = M(a), M(b)
        s, k, p = M(0), 0, M(1)
        while True:
            t = p * mp.rgamma(a * k + b)
            s += t
            if k * a > size * 3 + abs(b) + 10 and abs(t) < mp.mpf(10) ** -(60 + size / 2):
                return +s
            p *= z
            k += 1


ML = [
    (1, 1, 1.0), (0.5, 1, -1.0), (0.5, 1, -8.0), (0.5, 1, 2.0), (0.7, 1, -5.0), (0.9, 1, -20.0), (0.3, 1, -2.5),
    (1.5, 1, -30.0), (1.8, 1, -100.0), (2, 1, -50.0), (2, 2, -50.0), (2, 3, 7.0), (3, 1, -500.0), (4.2, 1.5, -3000.0),
    (0.8, 1.2, -12.0), (0.6, 0.6, -4.0), (1, 2, -15.0), (1, 2.5, -15.0), (1, 0, -3.0), (0.75, 5, -10.0), (0.5, 20, -6.0),
    (1.3, -0.5, -9.0), (2.5, 1, 1000.0), (0.99, 1, -10.0), (1.01, 1, -12.0), (0.4, 1, 0.5), (0.1, 1, -0.9),
]
for a, b, z in ML:
    r.add("MittagLefflerE", [a, b, z], mittag(a, b, M(z)), 1e-11)
r.add("MittagLefflerE", [0.5, -2.0], mp.exp(4) * mp.erfc(2), 1e-12)
for a, b, z in [(0.7, 1, mp.mpc(1, 3)), (0.5, 1, mp.mpc(-4, 4)), (1.2, 0.8, mp.mpc(-3, 10)), (0.9, 1, mp.mpc(0, -15)), (2.2, 1, mp.mpc(-40, 5))]:
    r.add("MittagLefflerE", [a, b, z], mittag(a, b, z), 1e-11)

for k in range(1, 4):
    r.add("PauliMatrix", [k], [[mp.mpmathify(complex(v)) for v in row] for row in msigma(k).tolist()])
r.write(__file__)
