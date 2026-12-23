"""Reference values of the #1631 spheroidal functions.

mpmath (dps=40): eigenvalues and Flammer coefficients d_r of the Legendre-expansion matrix, the angular
functions from sum d_r P_{m+r}^m and the radial functions from sum d_r z_{m+r}(c x) with the spherical
Bessel functions j and y. The y expansion converges fast only for a large x, so R2 starts at x = 8
and mpmath.odefun carries it to x. SciPy 1.18.1 agrees for the first kind; its values of the second kind
fail the Wronskian R1 R2' - R1' R2 = 1/(c (x^2 -+ 1)) for m > 0 and are garbage for a small oblate x.
Run: python spheroidal-ref.py
"""
import mpmath as mp
from refkit import Ref

mp.mp.dps = 40
M = mp.mpf
r = Ref()


class Mode:
    def __init__(self, kind, m, n, c):
        self.kind, self.m, self.n, self.c = kind, m, n, M(c)
        c2 = kind * M(c) ** 2
        N = 45 + int(c)
        self.rs = [(n - m) % 2 + 2 * i for i in range(N)]
        A = mp.zeros(N)
        for i, q in enumerate(self.rs):
            l = M(m + q)
            A[i, i] = l * (l + 1) + c2 * (2 * l * (l + 1) - 2 * m * m - 1) / ((2 * l - 1) * (2 * l + 3))
            if i + 1 < N:
                v = abs(c2) * mp.sqrt(((l + 1) ** 2 - m * m) * ((l + 2) ** 2 - m * m)) / ((2 * l + 3) * mp.sqrt((2 * l + 1) * (2 * l + 5)))
                A[i, i + 1] = A[i + 1, i] = v
        E = sorted(mp.eigsy(A, eigvals_only=True))
        self.lam = E[(n - m) // 2]
        # Coefficients d_r from the two-sided recurrence through the largest one.
        a = lambda q: M((2 * m + q + 2) * (2 * m + q + 1)) / ((2 * m + 2 * q + 3) * (2 * m + 2 * q + 5)) * c2
        g = lambda q: M(q * (q - 1)) / ((2 * m + 2 * q - 3) * (2 * m + 2 * q - 1)) * c2
        b = lambda i: A[i, i] - self.lam
        # Start from the bottom up to the peak and from the top down to it.
        down = [M(0)] * (N + 1)  # ratio d_{i} / d_{i-1}
        for i in range(N - 1, 0, -1):
            q = self.rs[i]
            down[i] = -g(q) / (b(i) + a(q) * down[i + 1])
        d = [M(1)]
        peak = (n - m) // 2
        for i in range(peak):
            q = self.rs[i]
            prev = d[i - 1] * g(q) if i > 0 else 0
            d.append(-(b(i) * d[i] + prev) / a(q))
        for i in range(peak + 1, N):
            d.append(d[-1] * down[i])
        res = b(peak) * d[peak] + a(self.rs[peak]) * d[peak + 1] + (g(self.rs[peak]) * d[peak - 1] if peak else 0)
        assert abs(res) < mp.mpf(10) ** -25 * max(abs(x) for x in d), res
        self.d = d

    def angular(self, x):
        m = self.m
        # D_l = d^m P_l / dx^m by its recurrence in l, exact at this precision.
        def dm(mm, l, t):
            if l < mm:
                return M(0)
            p0, p1 = M(0), M(mp.fac2(2 * mm - 1))
            for j in range(mm + 1, l + 1):
                p0, p1 = p1, ((2 * j - 1) * t * p1 - (j + mm - 1) * p0) / (j - mm)
            return p1

        f = lambda mm, t: sum(k * dm(mm, m + q, t) for k, q in zip(self.d, self.rs))
        if (self.n - m) % 2 == 0:
            norm = dm(m, self.n, M(0)) / f(m, M(0))
        else:
            norm = dm(m + 1, self.n, M(0)) / f(m + 1, M(0))
        x = M(x)
        s = 1 - x * x
        u, du = norm * f(m, x), norm * f(m + 1, x)
        return [s ** (M(m) / 2) * u, s ** (M(m) / 2) * du - (m * x * s ** (M(m) / 2 - 1) * u if m else 0)]

    def expansion(self, bessel, x):
        m, n, c = self.m, self.n, self.c
        w = [d * mp.rf(q + 1, 2 * m) for d, q in zip(self.d, self.rs)]
        z = lambda l, t: mp.sqrt(mp.pi / (2 * t)) * bessel(l + M(1) / 2, t)
        t = c * x
        f = df = M(0)
        for k, q in zip(w, self.rs):
            l = m + q
            sg = (-1) ** ((l - n) // 2)
            zl = z(l, t)
            f += sg * k * zl
            df += sg * k * c * (l / t * zl - z(l + 1, t))
        tot = sum(w)
        pre = ((x * x - self.kind) / (x * x)) ** (M(m) / 2)
        dpre = pre * m * self.kind / (x * (x * x - self.kind)) if m else 0
        return [pre * f / tot, (pre * df + dpre * f) / tot]

    def radial1(self, x):
        return self.expansion(mp.besselj, M(x))

    def radial2(self, x):
        s, lam, c, m = self.kind, self.lam, self.c, self.m
        y0 = self.expansion(mp.bessely, M(8))
        x = M(x)

        # In t = 8 - xi, so that odefun integrates forwards.
        def rhs(t, y):
            z = 8 - t
            p = z * z - s
            return [-y[1], -((lam - c * c * z * z + s * m * m / p) * y[0] - 2 * z * y[1]) / p]

        mp.mp.dps = 25
        out = mp.odefun(rhs, 0, y0)(8 - x)
        mp.mp.dps = 40
        return out


for m, n, c in [(0, 0, 1.0), (1, 3, 2.5), (2, 7, 10.0), (0, 3, 30.0), (0, 2, 0.01)]:
    r.add("oblCv", [m, n, c], Mode(-1, m, n, c).lam, 1e-11)
r.add("oblCvSeq", [1, 4, 2.0], [Mode(-1, 1, k, 2.0).lam for k in range(1, 5)])
r.add("proCvSeq", [0, 4, 2.0], [Mode(1, 0, k, 2.0).lam for k in range(5)])
r.add("proCvSeq", [2, 4, 15.0], [Mode(1, 2, k, 15.0).lam for k in range(2, 5)])
r.add("oblCv", [1, 3, 0.0], 12)

for m, n, c, x in [(0, 0, 1.0, 0.3), (1, 2, 4.0, 0.5), (2, 3, 1.0, -0.5), (0, 2, 12.0, 0.9), (1, 4, 6.0, -0.98), (0, 1, 1.0, 0.0), (3, 6, 0.5, 0.999)]:
    o, p = Mode(-1, m, n, c), Mode(1, m, n, c)
    a = o.angular(x)
    # The ratio S(0.9)/S(0) grows with c, and so does the effect of the rounding of the eigenvalue.
    tol = 1e-11 if c >= 6 else 1e-12
    r.add("oblAng1", [m, n, c, x], a, tol)
    r.add("oblAng1Cv", [m, n, c, o.lam, x], a, tol)
    r.add("proAng1Cv", [m, n, c, p.lam, x], p.angular(x), tol)

for m, n, c, x in [(0, 0, 1.0, 1.1), (1, 2, 3.0, 1.5), (2, 3, 3.0, 1.0001), (0, 3, 30.0, 1.1), (1, 1, 0.1, 2.0), (3, 5, 2.0, 5.0)]:
    p = Mode(1, m, n, c)
    tol = 1e-10 if c == 30.0 else 1e-11
    r.add("proRad1Cv", [m, n, c, p.lam, x], p.radial1(x), tol)
    b = p.radial2(x)
    r.add("proRad2", [m, n, c, x], b, tol)
    r.add("proRad2Cv", [m, n, c, p.lam, x], b, tol)
for m, n, c, x in [(0, 0, 1.0, 0.1), (1, 2, 3.0, 1.5), (0, 1, 3.0, 0.25), (2, 5, 8.0, 0.5), (1, 1, 0.1, 2.0), (3, 5, 2.0, 5.0)]:
    o = Mode(-1, m, n, c)
    tol = 1e-11
    a, b = o.radial1(x), o.radial2(x)
    r.add("oblRad1", [m, n, c, x], a, tol)
    r.add("oblRad1Cv", [m, n, c, o.lam, x], a, tol)
    r.add("oblRad2", [m, n, c, x], b, tol)
    r.add("oblRad2Cv", [m, n, c, o.lam, x], b, tol)
r.write(__file__)
