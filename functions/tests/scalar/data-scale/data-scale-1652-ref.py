"""Reference values for data-scale-1652.test.ts.

Run with scikit-learn 1.10.0, scipy 1.18.1 and numpy 2.5.5:
    python data-scale-1652-ref.py
Writes data-scale-1652-ref.json next to this file.

PySR 2.7.3 denoises with scikit-learn's GaussianProcessRegressor and selects features with
its RandomForestRegressor (pysr/denoising.py and pysr/feature_selection.py). The kernel and
the forest settings here are copied from there.
"""

import json
from pathlib import Path

import numpy as np
import scipy
import sklearn
from scipy.optimize import minimize
from sklearn.ensemble import RandomForestRegressor
from sklearn.feature_selection import SelectFromModel
from sklearn.gaussian_process import GaussianProcessRegressor
from sklearn.gaussian_process.kernels import RBF, ConstantKernel, WhiteKernel
from sklearn.tree import DecisionTreeRegressor

VERSIONS = {"sklearn": sklearn.__version__, "scipy": scipy.__version__, "numpy": np.__version__}
assert VERSIONS == {"sklearn": "1.10.0", "scipy": "1.18.1", "numpy": "2.5.5"}


def tight(objective, theta, bounds):
    """L-BFGS-B like scikit-learn's default, but run to the limit of double precision."""
    x = theta
    for _ in range(5):
        result = minimize(
            objective, x, jac=True, bounds=bounds, method="L-BFGS-B",
            options={"ftol": 1e-16, "gtol": 1e-12, "maxls": 60},
        )
        x = result.x
    return result.x, result.fun


def gaussian_process(X, y, resampled):
    kernel = RBF(np.ones(X.shape[1])) + WhiteKernel(1e-1) + ConstantKernel()
    model = GaussianProcessRegressor(
        kernel=kernel, n_restarts_optimizer=50, random_state=0, optimizer=tight
    ).fit(X, y)
    fitted = model.kernel_
    return {
        "X": X.T.tolist(),
        "y": y.tolist(),
        "resampled": resampled.T.tolist(),
        "logLikelihood": float(model.log_marginal_likelihood_value_),
        "lengthScales": np.atleast_1d(fitted.k1.k1.length_scale).tolist(),
        "noise": float(fitted.k1.k2.noise_level),
        "constant": float(fitted.k2.constant_value),
        "denoised": model.predict(X).tolist(),
        "denoisedResampled": model.predict(resampled).tolist(),
    }


rng = np.random.default_rng(1652)
x1 = np.linspace(0, 6, 30)[:, None]
two = rng.uniform(-2, 2, (40, 2))
processes = [
    gaussian_process(
        x1, np.sin(x1[:, 0]) + 0.1 * rng.standard_normal(30), np.linspace(0.5, 5.5, 7)[:, None]
    ),
    gaussian_process(
        two,
        2 + two[:, 0] * np.cos(two[:, 1]) + 0.05 * rng.standard_normal(40),
        rng.uniform(-1.5, 1.5, (5, 2)),
    ),
]

# scikit-learn stores features as 32-bit floats, so the data are such numbers.
features = rng.standard_normal((200, 6)).astype(np.float32)
f = features.astype(float)
target = 3 * f[:, 1] ** 2 - 4 * f[:, 4] + 0.8 * f[:, 2] + 0.1 * rng.standard_normal(200)
# Deeper trees have nodes of two rows, where every feature splits equally well and
# scikit-learn draws one.
trees = {
    str(depth): DecisionTreeRegressor(max_depth=depth, random_state=0)
    .fit(features, target)
    .feature_importances_.tolist()
    for depth in (1, 2, 3)
}
selected = {}
for k in (1, 2, 3, 6):
    forest = RandomForestRegressor(n_estimators=100, max_depth=3, random_state=0)
    forest.fit(features, target)
    selector = SelectFromModel(forest, threshold=-np.inf, max_features=k, prefit=True)
    selected[str(k)] = np.where(selector.get_support(indices=False))[0].tolist()
forest = np.mean(
    [
        RandomForestRegressor(n_estimators=100, max_depth=3, random_state=s)
        .fit(features, target)
        .feature_importances_
        for s in range(20)
    ],
    axis=0,
)

Path(__file__).with_suffix(".json").write_text(
    json.dumps(
        {
            **VERSIONS,
            "processes": processes,
            "features": f.T.tolist(),
            "target": target.tolist(),
            "treeImportances": trees,
            "forestImportances": forest.tolist(),
            "selected": selected,
        }
    )
    + "\n"
)
