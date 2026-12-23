#!/usr/bin/env python3
"""
Reference values for the tests of issue #1669 (PDE and FEM, part 2).

Nothing here uses MathTS, with one exception that is itself under test: GNU Octave
runs `ref_geometry.m`, the text that `wgeom` writes. The test checks that `wgeom`
still writes that text, and this script checks the points that Octave gets from it
against closed forms.

    python3 functions/tests/pde/parity-1669/gen_pde_1669_reference.py
"""

import json
import math
import pathlib
import subprocess

import mpmath
import numpy as np
import scipy
from scipy import integrate, linalg, special
from scipy.spatial import ConvexHull, HalfspaceIntersection
from scipy.spatial.transform import Rotation

HERE = pathlib.Path(__file__).resolve().parent
PI = math.pi


def octave(code: str) -> str:
    out = subprocess.run(
        ["octave", "--no-gui", "--quiet", "--eval", code],
        cwd=HERE, capture_output=True, text=True, check=True,
    )
    return out.stdout.strip()


def numbers(text: str) -> list:
    return [float(x) for x in text.split()]


def halfspaces(center, half, rot):
    """Half-spaces a.x + b <= 0 of a box with half sizes `half`, turned by `rot`."""
    rows = []
    for axis in range(3):
        for sign in (1, -1):
            n = np.zeros(3)
            n[axis] = sign
            n = rot.apply(n)
            rows.append([*n, -np.dot(n, center) - half[axis]])
    return np.array(rows)


def geometry() -> dict:
    out = {}

    # Areas of planar booleans. The disk is the unit disk at the origin.
    lens = 2 * math.acos(0.5) - 0.5 * math.sqrt(3)  # unit disks with centers 1 apart
    strip = integrate.quad(lambda y: math.sqrt(1 - y * y), -0.5, 0.5, epsabs=1e-15)[0]
    # Ellipses x²/4 + y² = 1 and x² + y²/4 = 1: 4ab atan(b/a), checked by quadrature
    cross = 8 * math.atan(0.5)
    c = 2 / math.sqrt(5)
    quadrature = 4 * (
        integrate.quad(lambda x: math.sqrt(1 - x * x / 4), 0, c, epsabs=1e-14)[0]
        + integrate.quad(lambda x: 2 * math.sqrt(1 - x * x), c, 1, epsabs=1e-14)[0]
    )
    assert abs(quadrature - cross) < 1e-12
    out["planar"] = {"lens": lens, "strip": strip, "ellipses": cross}

    # Two boxes, the second one turned by 40 degrees about (1, 2, 3)
    axis = np.array([1.0, 2.0, 3.0]) / math.sqrt(14)
    rot = Rotation.from_rotvec(np.radians(40) * axis)
    a = halfspaces(np.zeros(3), [1, 1, 1], Rotation.identity())
    b = halfspaces(np.array([0.7, 0.4, 0.5]), [0.8, 0.6, 1.0], rot)
    both = HalfspaceIntersection(np.vstack([a, b]), np.array([0.5, 0.3, 0.4]))
    inter = ConvexHull(both.intersections).volume
    va, vb = 8.0, 8 * 0.8 * 0.6 * 1.0
    out["boxes"] = {
        "angle": 40, "axis": [1, 2, 3], "center": [0.7, 0.4, 0.5], "half": [0.8, 0.6, 1.0],
        "intersection": inter, "union": va + vb - inter, "difference": va - inter,
    }

    # Rotation and scaling of points
    points = [[0.3, -1.2, 2.0], [1.0, 1.0, 1.0], [-0.4, 0.0, 0.7]]
    p1 = np.array([1.0, 0.0, -1.0])
    p2 = np.array([2.0, 2.0, 1.0])
    turn = Rotation.from_rotvec(np.radians(77) * (p2 - p1) / np.linalg.norm(p2 - p1))
    out["rotation"] = {
        "points": points, "degrees": 77, "p1": p1.tolist(), "p2": p2.tolist(),
        "images": (turn.apply(np.array(points) - p1) + p1).tolist(),
    }

    # Surface of an ellipsoid with semi-axes 1, 2, 3 (Carlson form)
    x, y, z = 1.0, 2.0, 3.0
    out["ellipsoidArea"] = 4 * PI * special.elliprg((x * y) ** 2, (x * z) ** 2, (y * z) ** 2)
    # Side of an elliptic cylinder with semi-axes 1 and 2 and height 2
    out["ellipticSide"] = 2 * 4 * 2 * special.ellipe(1 - 1 / 4)

    # Solid of revolution of the ellipse (x-3)²/4 + (y-1)² = 1 about the y-axis:
    # volume by Pappus and by shells, area by quadrature over the perimeter
    volume = 2 * PI * 3 * (PI * 2 * 1)
    shells = 2 * PI * integrate.quad(
        lambda r: r * 2 * math.sqrt(max(0, 1 - (r - 3) ** 2 / 4)), 1, 5, epsabs=1e-13, limit=400
    )[0]
    assert abs(volume - shells) < 1e-8
    area = 2 * PI * integrate.quad(
        lambda t: (3 + 2 * math.cos(t)) * math.hypot(2 * math.sin(t), math.cos(t)), 0, 2 * PI,
        epsabs=1e-13,
    )[0]
    out["revolvedEllipse"] = {"volume": volume, "area": area}

    # Nearest edges and faces, by brute force over dense samples
    rng = np.random.default_rng(1669)
    t = np.linspace(0, 1, 200001)
    quarter = lambda k: np.stack([np.cos(PI / 2 * (k + t)), np.sin(PI / 2 * (k + t))], 1)
    line = lambda p, q: np.array(p) + t[:, None] * (np.array(q) - np.array(p))
    # A sector: two radii of the unit circle and the arc between them
    curves = [line([0, 0], [1, 0]), quarter(0), line([0, 1], [0, 0])]
    query = rng.uniform(-2, 2, (80, 2))
    distances = np.array([[np.min(np.hypot(*(c - q).T)) for c in curves] for q in query])
    # Only points with one nearest edge: at a corner two edges are equally near
    ordered = np.sort(distances, 1)
    unique = ordered[:, 1] - ordered[:, 0] > 1e-6
    out["nearestEdge"] = {
        "points": query[unique].tolist(),
        "edge": np.argmin(distances[unique], 1).tolist(),
    }
    # Cylinder of radius 2 and height 5: distances to bottom, top and side in closed form
    q3 = rng.uniform(-4, 7, (40, 3))
    rho = np.hypot(q3[:, 0], q3[:, 1])
    disk = lambda h: np.hypot(np.maximum(rho - 2, 0), q3[:, 2] - h)
    side = np.hypot(rho - 2, np.maximum(np.maximum(-q3[:, 2], q3[:, 2] - 5), 0))
    out["nearestFace"] = {
        "points": q3.tolist(),
        "face": (np.argmin(np.stack([disk(0), disk(5), side]), 0) + 1).tolist(),
    }

    # Arc length parameters, MATLAB pdearcl = interp1 on the polyline length
    phi = "linspace(0,2*pi,25)"
    out["pdearcl"] = {
        "s": [0, 0.5, 1, 2.25, 3.1, 4],
        "p": numbers(octave(
            f"p={phi}; x=2*cos(p); y=sin(p);"
            "l=[0 cumsum(sqrt(diff(x).^2+diff(y).^2))];"
            "s=[0 0.5 1 2.25 3.1 4]; printf('%.17g ', interp1(l,p,l(end)*s/4));"
        )),
    }

    # Geometry M-file: edges of the shape in the test, evaluated by Octave
    count = int(numbers(octave("printf('%d', ref_geometry());"))[0])
    ranges = numbers(octave("printf('%.17g ', ref_geometry(1:ref_geometry()));"))
    s = [0, 0.25, 0.6, 1]
    points = []
    for edge in range(1, count + 1):
        flat = numbers(octave(
            f"[x,y]=ref_geometry({edge},[0 0.25 0.6 1]); printf('%.17g ', x, y);"
        ))
        points.append([flat[:4], flat[4:]])
    # All points lie on the ellipse (x-1)²/4 + y² = 1 turned by 0.5, or on x = 1
    for xs, ys in points:
        for px, py in zip(xs, ys):
            dx, dy = px - 1, py
            u = dx * math.cos(0.5) + dy * math.sin(0.5)
            v = dy * math.cos(0.5) - dx * math.sin(0.5)
            assert abs(u * u / 4 + v * v - 1) < 1e-12 or abs(px - 1) < 1e-12
    out["wgeom"] = {
        "edges": count, "s": s, "points": points,
        "ranges": np.array(ranges).reshape(count, 4).tolist(),
    }
    return out


def mesh() -> dict:
    out = {}
    triangles = [
        [[0, 0], [1, 0], [0.5, math.sqrt(3) / 2]],
        [[0, 0], [3, 0], [0, 4]],
        [[0, 0], [1, 0], [0.5, 0.01]],
    ]
    tets = [
        [[1, 1, 1], [-1, 1, -1], [1, -1, -1], [-1, -1, 1]],
        [[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]],
        [[0, 0, 0], [2, 0.1, 0], [0.3, 1.5, 0.2], [0.4, 0.2, 0.7]],
    ]

    def measures(simplex):
        p = np.array(simplex, float)
        n = p.shape[1]
        edges = [np.linalg.norm(p[i] - p[j]) for i in range(n + 1) for j in range(i)]
        size = np.linalg.det(p[1:] - p[0]) / math.factorial(n)
        assert size > 0
        gram = lambda q: math.sqrt(np.linalg.det((q[1:] - q[0]) @ (q[1:] - q[0]).T))
        heights = [
            n * size / (gram(np.delete(p, i, 0)) / math.factorial(n - 1)) for i in range(n + 1)
        ]
        if n == 2:
            shape = 4 * math.sqrt(3) * size / sum(e * e for e in edges)
        else:
            shape = 72 * math.sqrt(3) * size / sum(e * e for e in edges) ** 1.5
        regular = math.sqrt(3) / 2 if n == 2 else math.sqrt(2 / 3)
        return [shape, min(heights) / max(edges) / regular]

    out["triangles"] = {"corners": triangles, "quality": [measures(t) for t in triangles]}
    out["tetrahedra"] = {"corners": tets, "quality": [measures(t) for t in tets]}

    # Craig-Bampton reduction of -Δu + u'' on a 4 x 2 grid of the rectangle [0,2] x [0,1]
    # with linear triangles; the edge x = 0 is fixed and x = 2 is the interface
    nx, ny = 6, 3
    nodes = [[2 * i / nx, j / ny] for j in range(ny + 1) for i in range(nx + 1)]
    elements = []
    for j in range(ny):
        for i in range(nx):
            a = j * (nx + 1) + i
            elements += [[a, a + 1, a + nx + 2], [a, a + nx + 2, a + nx + 1]]
    size = len(nodes)
    K, M = np.zeros((size, size)), np.zeros((size, size))
    for tri in elements:
        p = np.array([nodes[v] for v in tri])
        inv = np.linalg.inv(np.hstack([np.ones((3, 1)), p]))
        area = abs(np.linalg.det(np.hstack([np.ones((3, 1)), p]))) / 2
        grad = inv[1:]
        K[np.ix_(tri, tri)] += area * grad.T @ grad
        M[np.ix_(tri, tri)] += area / 12 * (np.ones((3, 3)) + np.eye(3))
    free = [i for i, p in enumerate(nodes) if p[0] > 0]
    K, M = K[np.ix_(free, free)], M[np.ix_(free, free)]
    b = [k for k, i in enumerate(free) if nodes[i][0] == 2]
    inner = [k for k in range(len(free)) if k not in b]
    reduced = {}
    for modes in (1, 4):
        _, phi = linalg.eigh(K[np.ix_(inner, inner)], M[np.ix_(inner, inner)])
        T = np.zeros((len(free), len(b) + modes))
        T[b, range(len(b))] = 1
        T[np.ix_(inner, range(len(b)))] = -np.linalg.solve(
            K[np.ix_(inner, inner)], K[np.ix_(inner, b)]
        )
        T[np.ix_(inner, range(len(b), len(b) + modes))] = phi[:, :modes]
        reduced[str(modes)] = linalg.eigvalsh(T.T @ K @ T, T.T @ M @ T).tolist()
    out["craigBampton"] = {
        "nodes": nodes, "elements": [[v + 1 for v in t] for t in elements],
        "interface": [i + 1 for i, p in enumerate(nodes) if p[0] == 2],
        "full": linalg.eigvalsh(K, M).tolist(), "reduced": reduced,
    }
    return out


def physics() -> dict:
    mpmath.mp.dps = 30
    pi = mpmath.pi
    # -Δu = 1 on the unit square with u = 0 on the boundary: value at the center
    center = mpmath.mpf(1) / 8 - 4 / pi**3 * mpmath.nsum(
        lambda k: (-1) ** int(k) / ((2 * k + 1) ** 3 * mpmath.cosh((2 * k + 1) * pi / 2)),
        [0, 40],
    )
    # -ν A'' + iωσ A = 0 on [-1, 1], A(±1) = 1, ν = 1, ωσ = 5
    k = mpmath.sqrt(5j)
    skin = [mpmath.cosh(k * x) / mpmath.cosh(k) for x in (0, mpmath.mpf(1) / 2)]
    # u'' + γ u' = c² Δu on the unit square, u(0) = sin(πx) sin(πy), u'(0) = 0
    gamma, speed = mpmath.mpf(1), mpmath.mpf(1) / 2
    omega = mpmath.sqrt(2 * pi**2 * speed**2 - gamma**2 / 4)
    wave = [
        mpmath.exp(-gamma * t / 2) * (mpmath.cos(omega * t) + gamma / (2 * omega) * mpmath.sin(omega * t))
        for t in (mpmath.mpf(1) / 2, mpmath.mpf(1))
    ]
    return {
        "poissonCenter": float(center),
        "skin": [[float(z.real), float(z.imag)] for z in skin],
        "dampedWave": [float(w) for w in wave],
        # Box [0,1] x [0,2], ħ = 1, masses 1 and 4: E = π²/2 (m² / 1 + n² / (4·4))
        "boxEnergies": sorted(
            PI**2 / 2 * (m * m + n * n / 16) for m in range(1, 4) for n in range(1, 8)
        )[:4],
    }


def main() -> None:
    version = octave("printf('%s', version);")
    data = {
        "metadata": {
            "issue": 1669,
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "mpmath": mpmath.__version__,
            "octave": version,
        },
        "geometry": geometry(),
        "mesh": mesh(),
        "physics": physics(),
    }
    target = HERE / "pde-1669-reference.json"
    target.write_text(json.dumps(data, indent=1) + "\n")
    print(f"wrote {target}")


if __name__ == "__main__":
    main()
