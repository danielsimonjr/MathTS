#!/usr/bin/env python3
"""
Generate pinned SciPy 1.18.1 / NumPy 2.5.5 differential reference fixtures for
GitHub issue #1689 (STAT-8: Spatial distances and clustering).

Run from repo root:
    python3 statistics/tests/spatial-clustering-1689-scipy-ref.py
"""
import json
import math
from pathlib import Path
import numpy as np
import scipy
from scipy.spatial import distance as spd
from scipy.cluster import hierarchy as sch
from scipy.cluster import vq as scv
from scipy.stats import multivariate_normal


def clean(obj):
    """Convert numpy/scipy objects to JSON-safe Python structures, encoding NaN/Inf cleanly."""
    if isinstance(obj, np.ndarray):
        return [clean(x) for x in obj.tolist()]
    if isinstance(obj, (list, tuple)):
        return [clean(x) for x in obj]
    if isinstance(obj, dict):
        return {str(k): clean(v) for k, v in obj.items()}
    if isinstance(obj, (np.bool_, bool)):
        return bool(obj)
    if isinstance(obj, (np.integer, int)):
        return int(obj)
    if isinstance(obj, (np.floating, float)):
        val = float(obj)
        if math.isnan(val):
            return "NaN"
        if math.isinf(val):
            return "Infinity" if val > 0 else "-Infinity"
        return val
    return obj


def build_group_a():
    u_num = [1.5, -2.0, 0.5, 4.25, -1.0]
    v_num = [0.5, 1.0, -0.5, 2.25, 3.0]
    w_num = [0.5, 2.0, 1.0, 1.5, 0.25]
    V_num = [0.5, 2.0, 1.25, 4.0, 0.8]

    u_bool = [True, False, True, True, False, False, True, False]
    v_bool = [True, True, False, True, False, True, False, False]
    u_bin = [1, 0, 1, 1, 0, 0, 1, 0]
    v_bin = [1, 1, 0, 1, 0, 1, 0, 0]
    w_bool = [1.0, 2.5, 0.5, 3.0, 1.5, 0.75, 2.0, 1.25]

    single_metrics = {
        "u_num": u_num,
        "v_num": v_num,
        "w_num": w_num,
        "V_num": V_num,
        "u_bool": u_bool,
        "v_bool": v_bool,
        "u_bin": u_bin,
        "v_bin": v_bin,
        "w_bool": w_bool,
        "sqeuclidean": spd.sqeuclidean(u_num, v_num),
        "sqeuclidean_w": spd.sqeuclidean(u_num, v_num, w=w_num),
        "cosine": spd.cosine(u_num, v_num),
        "cosine_w": spd.cosine(u_num, v_num, w=w_num),
        "correlation": spd.correlation(u_num, v_num),
        "correlation_w": spd.correlation(u_num, v_num, w=w_num),
        "correlation_uncentered": spd.correlation(u_num, v_num, centered=False),
        "braycurtis": spd.braycurtis(u_num, v_num),
        "braycurtis_w": spd.braycurtis(u_num, v_num, w=w_num),
        "canberra": spd.canberra(u_num, v_num),
        "canberra_w": spd.canberra(u_num, v_num, w=w_num),
        "canberra_zero": spd.canberra([0.0, 1.0, 0.0], [0.0, -1.0, 0.0]),
        "seuclidean": spd.seuclidean(u_num, v_num, V_num),
        "hamming_bool": spd.hamming(u_bool, v_bool),
        "hamming_bool_w": spd.hamming(u_bool, v_bool, w=w_bool),
        "hamming_num": spd.hamming([1, 2, 3, 4], [1, 5, 3, 6]),
        "jaccard_bool": spd.jaccard(u_bool, v_bool),
        "jaccard_bool_w": spd.jaccard(u_bool, v_bool, w=w_bool),
        "jaccard_num": spd.jaccard([2, 0, 3, 0], [5, 0, 0, 1]),
        "jaccard_zeros": spd.jaccard([0, 0, 0], [0, 0, 0]),
        "dice_bool": spd.dice(u_bool, v_bool),
        "dice_bool_w": spd.dice(u_bool, v_bool, w=w_bool),
        "dice_bin": spd.dice(u_bin, v_bin),
        "rogerstanimoto_bool": spd.rogerstanimoto(u_bool, v_bool),
        "rogerstanimoto_bool_w": spd.rogerstanimoto(u_bool, v_bool, w=w_bool),
        "russellrao_bool": spd.russellrao(u_bool, v_bool),
        "russellrao_bool_w": spd.russellrao(u_bool, v_bool, w=w_bool),
        "sokalsneath_bool": spd.sokalsneath(u_bool, v_bool),
        "sokalsneath_bool_w": spd.sokalsneath(u_bool, v_bool, w=w_bool),
        "yule_bool": spd.yule(u_bool, v_bool),
        "yule_bool_w": spd.yule(u_bool, v_bool, w=w_bool),
        "yule_identical": spd.yule([1, 0, 1, 0], [1, 0, 1, 0]),
    }

    X_real = np.array([
        [0.0, 0.0, 1.0, 2.0],
        [3.0, 0.0, 2.5, -1.0],
        [0.0, 4.0, -0.5, 1.5],
        [2.0, 2.0, 3.0, 0.5],
        [-1.0, 3.5, 1.0, 4.0],
        [1.5, -2.5, 0.0, 2.5],
    ])
    X_pos = np.array([
        [0.2, 0.5, 0.3],
        [0.1, 0.1, 0.8],
        [0.6, 0.2, 0.2],
        [0.25, 0.25, 0.5],
    ])
    X_bin = np.array([
        [1, 0, 1, 1, 0, 1],
        [1, 1, 0, 1, 0, 0],
        [0, 1, 1, 0, 1, 0],
        [1, 0, 0, 1, 1, 1],
        [0, 0, 1, 0, 0, 1],
    ], dtype=float)

    pdist_real = {}
    for m in ["euclidean", "sqeuclidean", "cityblock", "chebyshev", "cosine", "correlation", "braycurtis", "canberra", "seuclidean", "mahalanobis"]:
        pdist_real[m] = spd.pdist(X_real, metric=m)
    pdist_real["minkowski_1_5"] = spd.pdist(X_real, metric="minkowski", p=1.5)
    pdist_real["minkowski_3"] = spd.pdist(X_real, metric="minkowski", p=3.0)
    pdist_real["minkowski_inf"] = spd.pdist(X_real, metric="minkowski", p=np.inf)
    pdist_real["jensenshannon"] = spd.pdist(X_pos, metric="jensenshannon")

    pdist_bin = {}
    for m in ["hamming", "jaccard", "dice", "rogerstanimoto", "russellrao", "sokalsneath", "yule"]:
        pdist_bin[m] = spd.pdist(X_bin, metric=m)

    XA = X_real[:3]
    XB = X_real[3:]
    cdist_real = {}
    for m in ["euclidean", "sqeuclidean", "cityblock", "chebyshev", "cosine", "correlation", "braycurtis", "canberra", "seuclidean", "mahalanobis"]:
        cdist_real[m] = spd.cdist(XA, XB, metric=m)
    cdist_real["minkowski_3"] = spd.cdist(XA, XB, metric="minkowski", p=3.0)

    cdist_bin = {}
    for m in ["hamming", "jaccard", "dice", "rogerstanimoto", "russellrao", "sokalsneath", "yule"]:
        cdist_bin[m] = spd.cdist(X_bin[:2], X_bin[2:], metric=m)

    # Directed Hausdorff (asymmetric 2D and 4D)
    u_h2 = np.array([[1.0, 0.0], [0.0, 1.0], [-1.0, 0.0], [0.0, -1.0]])
    v_h2 = np.array([[2.0, 0.0], [0.0, 2.0], [-2.0, 0.0], [0.0, -4.0]])
    dh_uv = spd.directed_hausdorff(u_h2, v_h2, seed=0)
    dh_vu = spd.directed_hausdorff(v_h2, u_h2, seed=0)

    u_h4 = np.array([[0.0, 1.0, 2.0, 3.0], [4.0, -1.0, 0.5, 2.0], [1.0, 1.0, 1.0, 1.0]])
    v_h4 = np.array([[0.5, 1.2, 2.1, 2.9], [2.0, 0.0, 0.0, 0.0]])
    dh4_uv = spd.directed_hausdorff(u_h4, v_h4, seed=0)
    dh4_vu = spd.directed_hausdorff(v_h4, u_h4, seed=0)

    return {
        "singleMetrics": single_metrics,
        "X_real": X_real,
        "X_pos": X_pos,
        "X_bin": X_bin,
        "pdistReal": pdist_real,
        "pdistBin": pdist_bin,
        "XA": XA,
        "XB": XB,
        "cdistReal": cdist_real,
        "cdistBin": cdist_bin,
        "squareformVec": [3.0, 4.0, 5.0],
        "squareformMat": spd.squareform([3.0, 4.0, 5.0]),
        "directedHausdorff": {
            "u2": u_h2,
            "v2": v_h2,
            "uv2": {"distance": dh_uv[0], "index1": dh_uv[1], "index2": dh_uv[2]},
            "vu2": {"distance": dh_vu[0], "index1": dh_vu[1], "index2": dh_vu[2]},
            "u4": u_h4,
            "v4": v_h4,
            "uv4": {"distance": dh4_uv[0], "index1": dh4_uv[1], "index2": dh4_uv[2]},
            "vu4": {"distance": dh4_vu[0], "index1": dh4_vu[1], "index2": dh4_vu[2]},
        },
    }


def build_group_b():
    X = np.array([
        [0.0, 0.0, 0.0],
        [0.12, 0.19, 0.05],
        [0.95, 0.88, 0.2],
        [1.18, 1.09, 0.35],
        [5.0, 5.0, 4.9],
        [5.31, 4.79, 5.1],
        [5.12, 5.42, 4.85],
        [9.5, 0.2, 8.0],
        [9.7, 0.55, 8.3],
    ])
    y = spd.pdist(X)
    D = spd.squareform(y)

    linkages = {}
    for m in ["single", "complete", "average", "weighted", "centroid", "median", "ward"]:
        Z = sch.linkage(X, method=m)
        c, d = sch.cophenet(Z, y)
        linkages[m] = {
            "Z": Z,
            "leaves": sch.leaves_list(Z),
            "isMonotonic": sch.is_monotonic(Z),
            "maxdists": sch.maxdists(Z),
            "cophenetC": c,
            "cophenetD": d,
            "mlab": sch.to_mlab_linkage(Z),
        }

    Zw = sch.linkage(X, method="ward")
    R1 = sch.inconsistent(Zw, d=1)
    R2 = sch.inconsistent(Zw, d=2)
    R3 = sch.inconsistent(Zw, d=3)

    max_r = {str(i): sch.maxRstat(Zw, R2, i) for i in range(4)}

    fcluster_cases = {
        "distance_1_5": sch.fcluster(Zw, 1.5, criterion="distance"),
        "distance_3_0": sch.fcluster(Zw, 3.0, criterion="distance"),
        "maxclust_2": sch.fcluster(Zw, 2, criterion="maxclust"),
        "maxclust_3": sch.fcluster(Zw, 3, criterion="maxclust"),
        "maxclust_4": sch.fcluster(Zw, 4, criterion="maxclust"),
        "inconsistent_0_8": sch.fcluster(Zw, 0.8, criterion="inconsistent", depth=2),
        "inconsistent_1_15": sch.fcluster(Zw, 1.15, criterion="inconsistent", depth=2),
        "monocrit_2_0": sch.fcluster(Zw, 2.0, criterion="monocrit", monocrit=sch.maxdists(Zw)),
        "maxclust_monocrit_3": sch.fcluster(Zw, 3, criterion="maxclust_monocrit", monocrit=sch.maxdists(Zw)),
    }

    T3 = sch.fcluster(Zw, 3, criterion="maxclust")
    L3, M3 = sch.leaders(Zw, T3)

    # Non-monotonic inversion tree
    Z_inv = np.array([
        [0.0, 1.0, 1.0, 2.0],
        [2.0, 4.0, 0.8, 3.0],
        [3.0, 5.0, 2.0, 4.0],
    ])
    inv_case = {
        "Z": Z_inv,
        "isValid": sch.is_valid_linkage(Z_inv),
        "isMonotonic": sch.is_monotonic(Z_inv),
        "maxdists": sch.maxdists(Z_inv),
        "fclusterDist09": sch.fcluster(Z_inv, 0.9, criterion="distance"),
        "fclusterMaxclust2": sch.fcluster(Z_inv, 2, criterion="maxclust"),
        "fclusterMaxclust3": sch.fcluster(Z_inv, 3, criterion="maxclust"),
    }

    # cut_tree
    cut_cases = {
        "default": sch.cut_tree(Zw),
        "nClustersList": sch.cut_tree(Zw, n_clusters=[1, 2, 3, 5]),
        "nClustersScalar": sch.cut_tree(Zw, n_clusters=3),
        "heightList": sch.cut_tree(Zw, height=[0.5, 2.0, 10.0]),
        "heightScalar": sch.cut_tree(Zw, height=2.0),
    }

    # dendrogram
    dn_default = sch.dendrogram(Zw, no_plot=True)
    dn_lastp = sch.dendrogram(Zw, p=4, truncate_mode="lastp", no_plot=True)
    dn_level = sch.dendrogram(Zw, p=1, truncate_mode="level", no_plot=True)
    dn_cs_desc = sch.dendrogram(Zw, count_sort="descending", no_plot=True)
    dn_ds_asc = sch.dendrogram(Zw, distance_sort="ascending", no_plot=True)
    dn_ds_desc = sch.dendrogram(Zw, distance_sort="descending", no_plot=True)

    # optimal_leaf_ordering
    Z_opt = sch.optimal_leaf_ordering(Zw, y)
    l_orig = sch.leaves_list(Zw)
    l_opt = sch.leaves_list(Z_opt)
    cost_orig = float(sum(D[l_orig[i], l_orig[i + 1]] for i in range(len(l_orig) - 1)))
    cost_opt = float(sum(D[l_opt[i], l_opt[i + 1]] for i in range(len(l_opt) - 1)))

    # fclusterdata
    fclusterdata_cases = {
        "ward_maxclust_3": sch.fclusterdata(X, 3, criterion="maxclust", method="ward"),
        "complete_dist_2_0": sch.fclusterdata(X, 2.0, criterion="distance", method="complete"),
        "cityblock_single_maxclust_3": sch.fclusterdata(X, 3, criterion="maxclust", metric="cityblock", method="single"),
    }

    return {
        "X": X,
        "y": y,
        "linkages": linkages,
        "inconsistent": {"d1": R1, "d2": R2, "d3": R3},
        "maxRstat": max_r,
        "maxinconsts": sch.maxinconsts(Zw, R2),
        "fcluster": fcluster_cases,
        "leaders3": {"T": T3, "L": L3, "M": M3},
        "inversion": inv_case,
        "cutTree": cut_cases,
        "dendrogram": {
            "default": dn_default,
            "lastp4": dn_lastp,
            "level1": dn_level,
            "countSortDesc": dn_cs_desc,
            "distSortAsc": dn_ds_asc,
            "distSortDesc": dn_ds_desc,
        },
        "optimalLeafOrdering": {
            "ZOpt": Z_opt,
            "leavesOpt": l_opt,
            "costOrig": cost_orig,
            "costOpt": cost_opt,
        },
        "fclusterdata": fclusterdata_cases,
    }


def build_group_c():
    obs = np.array([
        [1.9, 2.3, 1.7],
        [1.5, 2.5, 2.2],
        [0.8, 0.6, 1.7],
        [0.4, 1.8, 1.3],
        [0.4, 0.1, 1.8],
        [2.1, 2.4, 1.5],
    ])
    obs_const_col = np.array([
        [1.0, 5.0, 2.0],
        [3.0, 5.0, 4.0],
        [5.0, 5.0, 8.0],
    ])
    cb = np.array([
        [0.5, 1.0, 1.5],
        [1.8, 2.4, 1.8],
    ])
    code2d, dist2d = scv.vq(obs, cb)
    pcode2d, pdist2d = scv.py_vq(obs, cb)
    obs1d = np.array([0.2, 1.8, 2.1, 5.5, 9.0])
    cb1d = np.array([0.0, 2.0, 6.0])
    code1d, dist1d = scv.vq(obs1d, cb1d)

    # kmeans2 with explicit matrix init is 100% deterministic!
    km2_data = np.array([
        [0.0, 0.0],
        [0.2, 0.1],
        [-0.1, 0.3],
        [5.0, 5.0],
        [5.2, 4.8],
        [4.9, 5.3],
        [0.1, 5.0],
        [-0.2, 4.9],
    ])
    km2_init = np.array([[0.0, 0.2], [5.0, 5.0], [0.0, 5.0]])
    km2_centroids, km2_labels = scv.kmeans2(km2_data, km2_init, iter=10, minit="matrix")

    # Exact GMM density / posterior / Mahalanobis reference on fixed parameters
    gmm_points = np.array([[0.1, -0.2], [4.8, 5.1], [2.5, 2.5]])
    gmm_weights = [0.4, 0.6]
    gmm_means = [[0.0, 0.0], [5.0, 5.0]]
    gmm_covs = [
        [[1.0, 0.3], [0.3, 0.8]],
        [[1.5, -0.2], [-0.2, 1.2]],
    ]
    comp_pdfs = np.column_stack([
        gmm_weights[c] * multivariate_normal.pdf(gmm_points, mean=gmm_means[c], cov=gmm_covs[c])
        for c in range(2)
    ])
    mix_pdf = comp_pdfs.sum(axis=1)
    post = comp_pdfs / mix_pdf[:, None]
    maha = np.column_stack([
        [
            float((x - np.array(gmm_means[c])) @ np.linalg.inv(gmm_covs[c]) @ (x - np.array(gmm_means[c])))
            for x in gmm_points
        ]
        for c in range(2)
    ])

    return {
        "obs": obs,
        "whitenObs": scv.whiten(obs),
        "obsConstCol": obs_const_col,
        "whitenConstCol": scv.whiten(obs_const_col),
        "codeBook": cb,
        "vq2d": {"code": code2d, "dist": dist2d},
        "pyVq2d": {"code": pcode2d, "dist": pdist2d},
        "obs1d": obs1d,
        "cb1d": cb1d,
        "vq1d": {"code": code1d, "dist": dist1d},
        "kmeans2": {
            "data": km2_data,
            "init": km2_init,
            "centroids": km2_centroids,
            "labels": km2_labels,
        },
        "gmmExact": {
            "points": gmm_points,
            "weights": gmm_weights,
            "means": gmm_means,
            "covs": gmm_covs,
            "pdf": mix_pdf,
            "posterior": post,
            "mahalanobis": maha,
            "logLikelihood": float(np.sum(np.log(mix_pdf))),
        },
    }


def build_group_d():
    X = np.array([
        [0.2, 0.1, 0.3],
        [1.0, 0.0, 0.0],
        [0.0, 1.0, 0.0],
        [0.0, 0.0, 1.0],
        [2.0, 2.0, 2.0],
        [-1.0, -1.0, 0.0],
        [0.5, 0.5, 0.5],
        [3.0, -1.0, 2.0],
    ])
    Y = np.array([
        [0.1, 0.1, 0.1],
        [2.1, 1.9, 2.0],
        [-0.8, -0.9, 0.2],
    ])
    results = {}
    for metric in ["euclidean", "cityblock", "chebyshev", "cosine"]:
        D = spd.cdist(Y, X, metric=metric)
        knn_idx = []
        knn_dist = []
        for row in D:
            order = sorted(range(len(row)), key=lambda j: (float(row[j]), j))[:3]
            knn_idx.append(order)
            knn_dist.append([float(row[j]) for j in order])
        results[metric] = {"knn3Idx": knn_idx, "knn3Dist": knn_dist}

    De = spd.cdist(Y, X, metric="euclidean")
    r_idx = []
    r_dist = []
    for row in De:
        hits = sorted([(float(row[j]), j) for j in range(len(row)) if row[j] <= 1.2])
        r_idx.append([j for _, j in hits])
        r_dist.append([d for d, _ in hits])
    results["range1_2"] = {"idx": r_idx, "dist": r_dist}

    return {"X": X, "Y": Y, "results": results}


def main():
    payload = {
        "meta": {
            "scipy": scipy.__version__,
            "numpy": np.__version__,
            "issue": 1689,
            "batch": "STAT-8",
            "generator": "python3 statistics/tests/spatial-clustering-1689-scipy-ref.py",
        },
        "groupA": build_group_a(),
        "groupB": build_group_b(),
        "groupC": build_group_c(),
        "groupD": build_group_d(),
    }
    out_path = Path(__file__).resolve().parent / "spatial-clustering-1689-scipy-ref.json"
    out_path.write_text(json.dumps(clean(payload), indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
