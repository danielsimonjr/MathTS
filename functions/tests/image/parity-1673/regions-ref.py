#!/usr/bin/env python3
"""Pinned oracle values for the morphology, binarization and segmentation rows of #1672/#1673.

Wolfram Language cannot run here. The oracles are SciPy, scikit-image, GNU Octave (image
package, `bwmorph`) and NetworkX, each on the definition that the MathTS documentation states.

Run (SciPy 1.18.1, NumPy 2.5.5, scikit-image 0.26.0, NetworkX, Octave 8.4 + image 2.14.0):
    python3 functions/tests/image/parity-1673/regions-ref.py
"""
import json
import subprocess
import tempfile
from pathlib import Path

import networkx as nx
import numpy as np
import scipy
import skimage
from scipy import io
from scipy import ndimage as ndi
from skimage import filters, measure, morphology, segmentation

rng = np.random.default_rng(16731)
A = np.round(rng.uniform(0, 1, (9, 10)), 3)
BIN = (ndi.gaussian_filter(rng.normal(size=(22, 25)), 1.4) > 0.02).astype(int)
NOISE = (rng.random((16, 18)) > 0.55).astype(int)
E8, E4 = np.ones((3, 3), int), ndi.generate_binary_structure(2, 1)
cases = []


def plain(x):
    if isinstance(x, (list, tuple)):
        return [plain(v) for v in x]
    if isinstance(x, dict):
        return {k: plain(v) for k, v in x.items()}
    return np.asarray(x).tolist() if isinstance(x, (np.ndarray, np.generic)) else x


def case(row, fn, args, expected, tol=None):
    c = {"row": row, "fn": fn, "args": plain(args), "expected": plain(expected)}
    cases.append(c if tol is None else {**c, "tol": tol})


def raster_labels(lab):
    """Renumber labels 1..n by first appearance in raster order; 0 stays 0."""
    names, out = {}, np.zeros(lab.shape, int)
    for p, v in np.ndenumerate(lab):
        if v:
            out[p] = names.setdefault(v, len(names) + 1)
    return out


# Dilation, erosion and their combinations: outside pixels do not take part.
def dil(im, fp):
    return ndi.grey_dilation(im, footprint=fp, mode="constant", cval=-np.inf)


def ero(im, fp):
    return ndi.grey_erosion(im, footprint=fp, mode="constant", cval=np.inf)


KERNELS = [(1, np.ones((3, 3))), (2, np.ones((5, 5))),
           ([[0, 1, 0], [1, 1, 1], [0, 1, 0]],) * 2, ([[1, 1, 0], [0, 1, 0], [0, 0, 0]],) * 2]
for im in (A, NOISE.astype(float)):
    for k, fp in KERNELS:
        fp = np.array(fp)
        case("1672-27", "dilation", [im, k], dil(im, fp))
        case("1672-29", "erosion", [im, k], ero(im, fp))
        op, cl = dil(ero(im, fp), fp), ero(dil(im, fp), fp)
        case("1673-40", "opening", [im, k], op)
        case("1672-15", "closing", [im, k], cl)
        case("1673-76", "topHatTransform", [im, k], im - op)
        case("1672-7", "bottomHatTransform", [im, k], cl - im)

for k in ([[0, 1, 0], [1, 1, -1], [0, -1, -1]], [[-1, -1, -1], [0, 1, 0], [1, 1, 1]], [[1, -1, 1]]):
    k = np.array(k)
    # Outside pixels are background for both parts.
    p = np.pad(NOISE, 3)
    hit = ndi.binary_erosion(p, k == 1) & ndi.binary_erosion(1 - p, k == -1, border_value=1)
    case("1672-51", "hitMissTransform", [NOISE, k], hit[3:-3, 3:-3].astype(int))

case("1672-31", "fillingTransform", [BIN], ndi.binary_fill_holes(BIN).astype(int))
case("1672-31", "fillingTransform", [NOISE], ndi.binary_fill_holes(NOISE).astype(int))
case("1672-22", "fillingTransform", [NOISE, None, {"cornerNeighbors": True}],
     ndi.binary_fill_holes(NOISE, E8).astype(int))
SMOOTH = np.round(ndi.gaussian_filter(rng.uniform(0, 1, (12, 13)), 0.7), 4)


def fill(im, seed, fp):
    s = np.where(seed, im, im.max())
    return morphology.reconstruction(s, im, method="erosion", footprint=fp)


frame = np.ones(SMOOTH.shape, bool)
frame[1:-1, 1:-1] = False
FILLED = fill(SMOOTH, frame, E4)
case("1672-31", "fillingTransform", [SMOOTH], FILLED)
case("1672-22", "fillingTransform", [SMOOTH, None, {"cornerNeighbors": True}], fill(SMOOTH, frame, E8))
MARK = np.zeros(SMOOTH.shape, int)
MARK[3:6, 3:6] = 1
lab, _ = ndi.label(FILLED > SMOOTH, E4)
hit = np.isin(lab, np.setdiff1d(lab[MARK > 0], [0]))
case("1672-31", "fillingTransform", [SMOOTH, MARK], np.where(hit, FILLED, SMOOTH))
for h in (0, 0.05, 0.15):
    # Basins deeper than h keep their bottom: the minima of the h-minima transform are the seeds.
    rec = morphology.reconstruction(SMOOTH + h, SMOOTH, method="erosion", footprint=E4)
    lab, n = ndi.label(np.ones(rec.shape), E4)
    seeds = morphology.local_minima(rec, footprint=E4, allow_borders=True)
    sl, m = ndi.label(seeds, E4)
    bottom = np.zeros(rec.shape, bool)
    for t in range(1, m + 1):
        inside = sl == t
        bottom |= inside & (SMOOTH == SMOOTH[inside].min())
    case("1672-31", "fillingTransform", [SMOOTH, h], fill(SMOOTH, bottom, E4))

# Binarization
for t in ([0.4, 0.8], [0.2, 0.9]):
    # scikit-image connects edge neighbours only; SciPy labels give the 8-connected form.
    case("1673-33", "morphologicalBinarize", [A, t, {"cornerNeighbors": False}],
         filters.apply_hysteresis_threshold(A, t[0], t[1]).astype(int))
    lab, _ = ndi.label(A > t[0], E8)
    case("1673-33", "morphologicalBinarize", [A, t],
         np.isin(lab, np.setdiff1d(lab[A > t[1]], [0])).astype(int))
lab, _ = ndi.label(A > 0.3, E4)
case("1672-22", "morphologicalBinarize", [A, [0.3, 0.9], {"cornerNeighbors": False}],
     np.isin(lab, np.setdiff1d(lab[A > 0.9], [0])).astype(int))
w = np.ones((5, 5))
cnt = ndi.correlate(np.ones(A.shape), w, mode="constant")
mean = ndi.correlate(A, w, mode="constant") / cnt
sd = ndi.generic_filter(A, lambda v: np.nanstd(v, ddof=1), size=5, mode="constant", cval=np.nan)
case("1673-20", "localAdaptiveBinarize", [A, 2], (A > mean).astype(int))
case("1673-20", "localAdaptiveBinarize", [A, 2, [0.9, 0.3, -0.05]], (A > 0.9 * mean + 0.3 * sd - 0.05).astype(int))
seed = np.zeros(SMOOTH.shape, int)
seed[4, 5:7] = 1
for d in (0.05, 0.12):
    ok = (abs(SMOOTH - SMOOTH[seed > 0].mean()) <= d) | (seed > 0)
    case("1673-52", "regionBinarize", [SMOOTH, seed, d], ndi.binary_propagation(seed, E8, ok).astype(int))
cv_in = np.round(np.where(BIN > 0, 0.8, 0.3) + rng.normal(0, 0.05, BIN.shape), 3)
case("1672-13", "chanVeseBinarize", [cv_in], segmentation.chan_vese(cv_in).astype(int))
case("1672-13", "chanVeseBinarize", [cv_in, {"mu": 0.1, "lambda1": 1.5, "maxIterations": 60}],
     segmentation.chan_vese(cv_in, mu=0.1, lambda1=1.5, max_num_iter=60).astype(int))
init = np.where(seed_big := (np.indices(BIN.shape).sum(0) < 20), 1.0, -1.0)
case("1672-13", "chanVeseBinarize", [cv_in, {"marker": seed_big.astype(int), "tolerance": 0.01}],
     segmentation.chan_vese(cv_in, tol=0.01, init_level_set=init).astype(int))

# Regions
case("1673-35", "morphologicalComponents", [NOISE], raster_labels(ndi.label(NOISE, E8)[0]))
case("1673-35", "morphologicalComponents", [NOISE, None, {"cornerNeighbors": False}],
     raster_labels(ndi.label(NOISE, E4)[0]))
case("1673-35", "morphologicalComponents", [A, 0.6], raster_labels(ndi.label(A > 0.6, E8)[0]))


def merged(im, fill_one):
    """Replace regions by their filled form and merge until no two overlap."""
    regions = [ndi.label(im, E8)[0] == k for k in range(1, ndi.label(im, E8)[1] + 1)]
    regions = [fill_one(r) for r in regions]
    done = False
    while not done:
        done = True
        for i in range(len(regions)):
            for j in range(i + 1, len(regions)):
                if (regions[i] & regions[j]).any():
                    regions[i] = fill_one(regions[i] | regions[j])
                    del regions[j]
                    done = False
                    break
            if not done:
                break
    out = np.zeros(im.shape, int)
    for k, r in enumerate(regions):
        out[r] = k + 1
    return raster_labels(out)


def box(r):
    y, x = np.nonzero(r)
    o = np.zeros_like(r)
    o[y.min(): y.max() + 1, x.min(): x.max() + 1] = True
    return o


SPARSE = (rng.random((20, 22)) > 0.9).astype(int)
SPARSE = ndi.binary_dilation(SPARSE & (rng.random(SPARSE.shape) > 0.4), E4).astype(int)
case("1673-35", "morphologicalComponents", [SPARSE, None, {"method": "boundingBox"}], merged(SPARSE, box))
hull = lambda r: morphology.convex_hull_image(r, offset_coordinates=False) if r.sum() > 1 else r
case("1673-35", "morphologicalComponents", [SPARSE, None, {"method": "convexHull"}], merged(SPARSE, hull))
for im in (BIN, NOISE):
    case("1673-36", "morphologicalEulerNumber", [im], measure.euler_number(im, connectivity=2))
    case("1673-36", "morphologicalEulerNumber", [im, None, {"cornerNeighbors": False}],
         measure.euler_number(im, connectivity=1))
    case("1673-37", "morphologicalPerimeter", [im], im - ndi.binary_erosion(im, E8))
    case("1673-37", "morphologicalPerimeter", [im, None, {"cornerNeighbors": False}], im - ndi.binary_erosion(im, E4))
    case("1673-74", "thinning", [im], morphology.thin(im).astype(int))
    case("1673-74", "thinning", [im, 1], morphology.thin(im, max_num_iter=1).astype(int))
inner = ndi.distance_transform_edt(BIN)
case("1673-11", "inverseDistanceTransform", [inner], BIN)

# Volumes
VOL = (rng.random((7, 8, 9)) > 0.72).astype(int)
INT = np.round(rng.random(VOL.shape), 3)
for conn, st in ((26, 3), (18, 2), (6, 1)):
    lab, n = ndi.label(VOL, ndi.generate_binary_structure(3, st))
    size = np.bincount(lab.ravel())
    keep = [k for k in range(1, n + 1) if 3 <= size[k] <= 12]
    case("1672-10", "bwvolumefilt", [VOL, [3, 12], {"connectivity": conn}], np.isin(lab, keep).astype(int))
lab, n = ndi.label(VOL, ndi.generate_binary_structure(3, 1))
props = measure.regionprops(lab, INT)
for name, key, rng_ in (("Extent", "extent", [0.3, 0.9]), ("EquivDiameter", "equivalent_diameter_area", [1.5, 2.6]),
                        ("MeanIntensity", "intensity_mean", [0.4, 0.6]), ("MaxIntensity", "intensity_max", [0.8, 0.95]),
                        ("MinIntensity", "intensity_min", [0.1, 0.4]), ("Volume", "area", [2, 4])):
    keep = [p.label for p in props if rng_[0] <= p[key] <= rng_[1]]
    case("1672-9", "bwpropfilt3", [VOL, name, rng_, {"connectivity": 6, "intensityVolume": INT}],
         np.isin(lab, keep).astype(int))

# Segmentation
SEG = np.round(ndi.gaussian_filter(rng.uniform(0, 1, (18, 20)), 1), 5)
SEGC = np.round(rng.uniform(0, 1, (12, 14, 3)), 5)
for im, o in ((SEG, dict(scale=1, sigma=0.8, min_size=20)), (SEG, dict(scale=20, sigma=0.5, min_size=5)),
              (SEGC, dict(scale=100, sigma=0.8, min_size=3))):
    s = segmentation.felzenszwalb(im, channel_axis=-1 if im.ndim == 3 else None, **o)
    case("1672-87", "imageSegmentationComponents",
         [im, {"scale": o["scale"], "sigma": o["sigma"], "minSize": o["min_size"]}], raster_labels(s + 1))
MRK = np.zeros(SEG.shape, int)
MRK[2, 3], MRK[10:12, 15], MRK[15, 2], MRK[8, 8] = 4, 2, 7, 1
g = nx.Graph()
for (y, x), v in np.ndenumerate(SEG):
    for dy, dx in ((0, 1), (1, -1), (1, 0), (1, 1)):
        if y + dy < SEG.shape[0] and 0 <= x + dx < SEG.shape[1]:
            g.add_edge((y, x), (y + dy, x + dx), weight=abs(v - SEG[y + dy, x + dx]))
# A root joined to every marker pixel at a negative cost: without the root, the minimum
# spanning tree falls apart into the minimax path forest of the markers.
for p in np.argwhere(MRK > 0):
    g.add_edge("root", tuple(map(int, p)), weight=-1.0)
tree = nx.minimum_spanning_tree(g)
tree.remove_node("root")
expected = np.zeros(SEG.shape, int)
for part in nx.connected_components(tree):
    label = max(MRK[p] for p in part)
    for p in part:
        expected[p] = label
case("1672-73", "imageForestingComponents", [SEG, MRK], expected)

# Octave: named neighbourhood rules
NAMES = {"bridge": "bridge", "clean": "clean", "diagonal": "diag", "endPoints": "endpoints",
         "fill": "fill", "majority": "majority", "remove": "remove"}
skel = morphology.thin(BIN).astype(int)
with tempfile.TemporaryDirectory() as tmp:
    io.savemat(f"{tmp}/in.mat", {"bin": BIN, "noise": NOISE, "skel": skel})
    body = "".join(f"o.{k}_{n}=double(bwmorph(logical({n}),'{v}'));" for k, v in NAMES.items() for n in ("bin", "noise", "skel"))
    ver = "o.ver=version();o.image=pkg('list','image'){1}.version;"
    subprocess.run(["octave", "--quiet", "--eval", f"pkg load image; load('{tmp}/in.mat'); {body}{ver} save('-v7','{tmp}/out.mat','-struct','o');"], check=True, capture_output=True)
    m = io.loadmat(f"{tmp}/out.mat")
for k in NAMES:
    for n, im in (("bin", BIN), ("noise", NOISE), ("skel", skel)):
        case("1673-38", "morphologicalTransform", [im, k], m[f"{k}_{n}"].astype(int))

out = {
    "_meta": {"scipy": scipy.__version__, "numpy": np.__version__, "skimage": skimage.__version__,
              "networkx": nx.__version__, "octave": str(m["ver"][0]), "octaveImage": str(m["image"][0]),
              "generator": Path(__file__).name},
    "cases": cases,
    "images": plain({"BIN": BIN, "NOISE": NOISE, "SKEL": skel, "SMOOTH": SMOOTH, "A": A, "SEG": SEG,
                     "contours": measure.find_contours(np.pad(NOISE, 1).astype(float), 0.5)}),
}
Path(__file__).with_name("regions-ref.json").write_text(json.dumps(out) + "\n")
print(len(cases), "cases")
