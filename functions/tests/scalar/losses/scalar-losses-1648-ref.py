#!/usr/bin/env python3
"""
Differential reference generator for GitHub parity issue #1648 (FN-SR-6):
Symbolic regression losses and objectives (LossFunctions.jl / PySR 2.7.3).

Uses NumPy and SciPy to compute exact closed-form LossFunctions.jl values and
analytical derivatives ∂L/∂pred across distance losses, binary-classification
margin losses, weighted/unweighted sum & mean reductions, and linear Pareto
front scores (-dLoss / dComplexity). Cross-checks every smooth derivative
against central finite differences before writing the pinned JSON fixture.

Run:
    python3 functions/tests/scalar/losses/scalar-losses-1648-ref.py
"""

from __future__ import annotations

import json
import math
import pathlib
import sys
import numpy as np
import scipy
from scipy.special import expit

HERE = pathlib.Path(__file__).resolve().parent
OUT_PATH = HERE / "scalar-losses-1648-ref.json"

# Residual grid r = pred - obs (distance losses): covers extreme, moderate, kink, near-zero, zero.
RESIDUAL_GRID = [
    -50.0,
    -5.0,
    -2.5,
    -2.0,
    -1.5,
    -1.0,
    -0.5,
    -0.25,
    -1e-6,
    0.0,
    1e-6,
    0.25,
    0.5,
    1.0,
    1.5,
    2.0,
    2.5,
    5.0,
    50.0,
]

# Prediction grid for margin losses (evaluated at obs = +1 and obs = -1).
MARGIN_PRED_GRID = [
    -20.0,
    -3.0,
    -1.5,
    -1.0,
    -0.5,
    -0.25,
    0.0,
    0.25,
    0.5,
    0.75,
    1.0,
    1.5,
    3.0,
    20.0,
]


def log_cosh(r: float) -> float:
    ar = abs(r)
    if ar <= 1.0:
        sh = math.sinh(0.5 * ar)
        return math.log1p(2.0 * sh * sh)
    return ar + math.log1p(math.exp(-2.0 * ar)) - math.log(2.0)


def dist_value_deriv(name: str, param: float | None, r: float) -> tuple[float, float]:
    if name == "l2":
        return r * r, 2.0 * r
    if name == "l1":
        d = 0.0 if r == 0.0 else (1.0 if r > 0.0 else -1.0)
        return abs(r), d
    if name == "huber":
        assert param is not None
        d = param
        ar = abs(r)
        if ar <= d:
            return 0.5 * r * r, r
        return d * (ar - 0.5 * d), d * (1.0 if r > 0.0 else -1.0)
    if name == "lp":
        assert param is not None
        p = param
        val = abs(r) ** p
        if r == 0.0:
            deriv = 0.0
        else:
            deriv = p * (1.0 if r > 0.0 else -1.0) * (abs(r) ** (p - 1.0))
        return val, deriv
    if name in ("epsilon-ins", "l1-epsilon-ins"):
        assert param is not None
        eps = param
        ar = abs(r)
        val = max(0.0, ar - eps)
        deriv = 0.0 if ar <= eps else (1.0 if r > 0.0 else -1.0)
        return val, deriv
    if name == "l2-epsilon-ins":
        assert param is not None
        eps = param
        ar = abs(r)
        excess = max(0.0, ar - eps)
        val = excess * excess
        deriv = 0.0 if ar <= eps else 2.0 * (1.0 if r > 0.0 else -1.0) * (ar - eps)
        return val, deriv
    if name == "log-cosh":
        return log_cosh(r), math.tanh(r)
    if name == "logit-dist":
        # -ln(4*e^r / (1 + e^r)^2) == 2 * ln(cosh(r/2))
        return 2.0 * log_cosh(0.5 * r), math.tanh(0.5 * r)
    if name == "periodic":
        assert param is not None
        c = param
        val = 2.0 * (math.sin(math.pi * r / c) ** 2)
        k = 2.0 * math.pi / c
        deriv = k * math.sin(k * r)
        return val, deriv
    if name == "quantile":
        assert param is not None
        tau = param
        if r == 0.0:
            return 0.0, 0.0
        if r > 0.0:
            return (1.0 - tau) * r, 1.0 - tau
        return -tau * r, -tau
    raise ValueError(f"Unknown distance loss: {name}")


def margin_value_deriv(
    name: str, param: float | None, pred: float, obs: float
) -> tuple[float, float]:
    a = obs * pred
    if name in ("hinge", "l1-hinge"):
        val = max(0.0, 1.0 - a)
        dm = 0.0 if a >= 1.0 else -1.0
    elif name == "l2-hinge":
        val = 0.0 if a >= 1.0 else (1.0 - a) ** 2
        dm = 0.0 if a >= 1.0 else 2.0 * (a - 1.0)
    elif name == "smoothed-l1-hinge":
        assert param is not None
        g = param
        if a >= 1.0:
            val, dm = 0.0, 0.0
        elif a >= 1.0 - g:
            val = (0.5 / g) * ((1.0 - a) ** 2)
            dm = (a - 1.0) / g
        else:
            val = 1.0 - 0.5 * g - a
            dm = -1.0
    elif name == "modified-huber":
        if a >= 1.0:
            val, dm = 0.0, 0.0
        elif a >= -1.0:
            val = (1.0 - a) ** 2
            dm = 2.0 * (a - 1.0)
        else:
            val = -4.0 * a
            dm = -4.0
    elif name == "perceptron":
        val = max(0.0, -a)
        dm = 0.0 if a >= 0.0 else -1.0
    elif name == "exp":
        val = math.exp(-a)
        dm = -val
    elif name == "sigmoid":
        # 1 - tanh(a) == 2 / (1 + exp(2*a)) = 2 * expit(-2*a)
        val = float(2.0 * expit(-2.0 * a))
        e = math.exp(-2.0 * abs(a))
        dm = 0.0 if e == 0.0 else (-4.0 * e) / ((1.0 + e) ** 2)
    elif name == "dwd-margin":
        assert param is not None
        q = param
        thresh = q / (q + 1.0)
        if a <= thresh:
            val = 1.0 - a
            dm = -1.0
        else:
            val = ((thresh / a) ** q) / (q + 1.0)
            dm = -((thresh / a) ** (q + 1.0))
    elif name == "l2-margin":
        val = (1.0 - a) ** 2
        dm = 2.0 * (a - 1.0)
    elif name == "logit-margin":
        val = float(np.logaddexp(0.0, -a))
        dm = float(-expit(-a))
    elif name == "zero-one":
        val = 1.0 if a < 0.0 else 0.0
        dm = 0.0
    else:
        raise ValueError(f"Unknown margin loss: {name}")
    deriv = obs * dm
    if deriv == 0.0:
        deriv = 0.0
    return val, deriv


def verify_smooth_derivatives() -> None:
    """Self-check every smooth analytical derivative against central finite differences."""
    h = 1e-6
    smooth_dist = [
        ("l2", None, [-2.3, 0.0, 1.7]),
        ("huber", 1.0, [-2.3, -0.4, 0.4, 2.3]),
        ("huber", 2.0, [-3.1, -0.7, 0.7, 3.1]),
        ("lp", 1.5, [-2.3, -0.4, 0.4, 2.3]),
        ("lp", 3.0, [-2.3, 0.0, 2.3]),
        ("l1-epsilon-ins", 0.5, [-2.3, -0.2, 0.2, 2.3]),
        ("l2-epsilon-ins", 0.5, [-2.3, -0.2, 0.2, 2.3]),
        ("log-cosh", None, [-3.0, -0.3, 0.0, 0.3, 3.0]),
        ("logit-dist", None, [-3.0, -0.3, 0.0, 0.3, 3.0]),
        ("periodic", 1.5, [-2.3, -0.4, 0.0, 0.4, 2.3]),
        ("quantile", 0.3, [-2.3, -0.4, 0.4, 2.3]),
    ]
    for name, param, pts in smooth_dist:
        for r in pts:
            _, d = dist_value_deriv(name, param, r)
            vp, _ = dist_value_deriv(name, param, r + h)
            vm, _ = dist_value_deriv(name, param, r - h)
            fd = (vp - vm) / (2.0 * h)
            assert abs(d - fd) <= 1e-6 * max(1.0, abs(d)), (
                f"dist deriv mismatch {name}({param}) at r={r}: {d} vs {fd}"
            )

    smooth_margin = [
        ("l1-hinge", None, [-1.5, 0.2, 1.8]),
        ("l2-hinge", None, [-1.5, 0.2, 1.8]),
        ("smoothed-l1-hinge", 0.5, [-1.5, 0.7, 1.8]),
        ("smoothed-l1-hinge", 2.0, [-2.0, 0.0, 1.8]),
        ("modified-huber", None, [-2.0, 0.2, 1.8]),
        ("perceptron", None, [-1.5, 1.5]),
        ("exp", None, [-1.5, 0.0, 1.5]),
        ("sigmoid", None, [-1.5, 0.0, 1.5]),
        ("dwd-margin", 0.5, [-1.5, 0.1, 0.8, 2.0]),
        ("dwd-margin", 1.0, [-1.5, 0.2, 0.8, 2.0]),
        ("dwd-margin", 2.0, [-1.5, 0.2, 0.8, 2.0]),
        ("l2-margin", None, [-1.5, 0.0, 1.5]),
        ("logit-margin", None, [-1.5, 0.0, 1.5]),
    ]
    for name, param, pts in smooth_margin:
        for obs in (-1.0, 1.0):
            for pred in pts:
                _, d = margin_value_deriv(name, param, pred, obs)
                vp, _ = margin_value_deriv(name, param, pred + h, obs)
                vm, _ = margin_value_deriv(name, param, pred - h, obs)
                fd = (vp - vm) / (2.0 * h)
                assert abs(d - fd) <= 1e-5 * max(1.0, abs(d)), (
                    f"margin deriv mismatch {name}({param}) at pred={pred}, obs={obs}: {d} vs {fd}"
                )


def main() -> None:
    verify_smooth_derivatives()

    distance_specs: list[tuple[str, str, float | None]] = [
        ("l2", "l2", None),
        ("l1", "l1", None),
        ("huber_0.5", "huber", 0.5),
        ("huber_1", "huber", 1.0),
        ("huber_2", "huber", 2.0),
        ("lp_0.5", "lp", 0.5),
        ("lp_1", "lp", 1.0),
        ("lp_1.5", "lp", 1.5),
        ("lp_2", "lp", 2.0),
        ("lp_3", "lp", 3.0),
        ("epsilon-ins_0.5", "epsilon-ins", 0.5),
        ("l1-epsilon-ins_1", "l1-epsilon-ins", 1.0),
        ("l2-epsilon-ins_0.5", "l2-epsilon-ins", 0.5),
        ("l2-epsilon-ins_1", "l2-epsilon-ins", 1.0),
        ("log-cosh", "log-cosh", None),
        ("logit-dist", "logit-dist", None),
        ("periodic_0.5", "periodic", 0.5),
        ("periodic_1", "periodic", 1.0),
        ("periodic_2pi", "periodic", 2.0 * math.pi),
        ("quantile_0.1", "quantile", 0.1),
        ("quantile_0.3", "quantile", 0.3),
        ("quantile_0.5", "quantile", 0.5),
        ("quantile_0.7", "quantile", 0.7),
        ("quantile_0.9", "quantile", 0.9),
    ]

    distance_cases: dict[str, dict[str, object]] = {}
    for key, name, param in distance_specs:
        vals = []
        derivs = []
        for r in RESIDUAL_GRID:
            v, d = dist_value_deriv(name, param, r)
            vals.append(v)
            derivs.append(d)
        distance_cases[key] = {
            "name": name,
            "param": param,
            "values": vals,
            "derivs": derivs,
        }

    margin_specs: list[tuple[str, str, float | None]] = [
        ("hinge", "hinge", None),
        ("l1-hinge", "l1-hinge", None),
        ("l2-hinge", "l2-hinge", None),
        ("smoothed-l1-hinge_0.5", "smoothed-l1-hinge", 0.5),
        ("smoothed-l1-hinge_1", "smoothed-l1-hinge", 1.0),
        ("smoothed-l1-hinge_2", "smoothed-l1-hinge", 2.0),
        ("modified-huber", "modified-huber", None),
        ("perceptron", "perceptron", None),
        ("exp", "exp", None),
        ("sigmoid", "sigmoid", None),
        ("dwd-margin_0.5", "dwd-margin", 0.5),
        ("dwd-margin_1", "dwd-margin", 1.0),
        ("dwd-margin_2", "dwd-margin", 2.0),
        ("l2-margin", "l2-margin", None),
        ("logit-margin", "logit-margin", None),
        ("zero-one", "zero-one", None),
    ]

    margin_cases: dict[str, dict[str, object]] = {}
    for key, name, param in margin_specs:
        pos_vals, pos_derivs = [], []
        neg_vals, neg_derivs = [], []
        for pred in MARGIN_PRED_GRID:
            vp, dp = margin_value_deriv(name, param, pred, 1.0)
            vn, dn = margin_value_deriv(name, param, pred, -1.0)
            pos_vals.append(vp)
            pos_derivs.append(dp)
            neg_vals.append(vn)
            neg_derivs.append(dn)
        margin_cases[key] = {
            "name": name,
            "param": param,
            "obs_pos_values": pos_vals,
            "obs_pos_derivs": pos_derivs,
            "obs_neg_values": neg_vals,
            "obs_neg_derivs": neg_derivs,
        }

    # Linear Pareto front score (-dLoss / dComplexity) reference fixtures.
    linear_fronts = {
        "positive": {
            "rows": [
                {"complexity": 1, "loss": 1.0},
                {"complexity": 2, "loss": 0.4},
                {"complexity": 4, "loss": 0.1},
                {"complexity": 7, "loss": 0.0},
            ],
            "scores": [0.0, 0.6, 0.15, 0.1 / 3.0],
        },
        "negative_likelihood": {
            "rows": [
                {"complexity": 1, "loss": -1.0},
                {"complexity": 3, "loss": -3.5},
                {"complexity": 4, "loss": -4.2},
            ],
            "scores": [0.0, 1.25, 0.7],
        },
    }

    # Batch sum vs mean reduction (weighted and unweighted) reference values.
    preds = np.array([1.2, -0.5, 3.0, 0.1, 2.5], dtype=np.float64)
    obs = np.array([1.0, 0.0, 2.0, 0.5, 2.5], dtype=np.float64)
    weights = np.array([1.0, 2.0, 0.0, 3.0, 4.0], dtype=np.float64)
    unweighted_l2_sum = float(np.sum((preds - obs) ** 2))
    unweighted_l2_mean = float(np.mean((preds - obs) ** 2))
    weighted_l2_sum = float(np.sum(weights * (preds - obs) ** 2))
    weighted_l2_mean = float(np.sum(weights * (preds - obs) ** 2) / np.sum(weights))

    payload = {
        "meta": {
            "issue": 1648,
            "batch": "FN-SR-6",
            "reference_system": "PySR 2.7.3 / SymbolicRegression.jl 2.7.2 / LossFunctions.jl",
            "python": sys.version.split()[0],
            "numpy": np.__version__,
            "scipy": scipy.__version__,
        },
        "residual_grid": RESIDUAL_GRID,
        "margin_pred_grid": MARGIN_PRED_GRID,
        "distance_losses": distance_cases,
        "margin_losses": margin_cases,
        "linear_fronts": linear_fronts,
        "batch_reductions": {
            "preds": preds.tolist(),
            "obs": obs.tolist(),
            "weights": weights.tolist(),
            "unweighted_l2_sum": unweighted_l2_sum,
            "unweighted_l2_mean": unweighted_l2_mean,
            "weighted_l2_sum": weighted_l2_sum,
            "weighted_l2_mean": weighted_l2_mean,
        },
    }

    OUT_PATH.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {OUT_PATH} ({len(distance_cases)} distance, {len(margin_cases)} margin specs)")


if __name__ == "__main__":
    main()
