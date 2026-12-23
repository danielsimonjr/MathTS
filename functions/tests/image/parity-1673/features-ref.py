#!/usr/bin/env python3
"""Pinned oracle values for the feature rows of issue #1672 (and Masking, #1673 row 22).

Wolfram Language cannot run here. The oracles are scikit-image (corner response and peaks,
blob_log, Hough transform, Lucas-Kanade flow) and zxing-cpp, which draws the barcodes.

Run (SciPy 1.18.1, NumPy 2.5.5, scikit-image 0.26.0, zxing-cpp 3.2.2):
    python3 functions/tests/image/parity-1673/features-ref.py
"""
import importlib.metadata
import json
from pathlib import Path

import numpy as np
import scipy
import skimage
import zxingcpp
from scipy import ndimage as ndi
from skimage import draw, feature, registration, transform

rng = np.random.default_rng(16733)

# Corners
yy, xx = np.mgrid[0:40, 0:44]
CORNERS = np.full((40, 44), 0.2)
CORNERS[8:22, 6:19] = 0.8
CORNERS[24:35, 25:40] = 0.6
CORNERS = np.round(ndi.gaussian_filter(CORNERS, 0.6) + rng.normal(0, 0.004, CORNERS.shape), 4)
MASK = (xx > 21).astype(int)
corners = []
for sigma, method, dist in ((1, "shiTomasi", 1), (1.5, "harris", 3)):
    rr, rc, cc = feature.structure_tensor(CORNERS, sigma, mode="nearest", order="rc")
    if method == "harris":
        resp = rr * cc - rc**2 - 0.05 * (rr + cc) ** 2
    else:
        resp = (rr + cc - np.sqrt((rr - cc) ** 2 + 4 * rc**2)) / 2
    for mask in (None, MASK):
        # A masked response is 0, so the threshold follows the largest response in the mask.
        labels = None if mask is None else mask
        r = resp if mask is None else np.where(mask, resp, resp.min())
        p = feature.peak_local_max(resp, min_distance=dist, threshold_abs=0.3 * r.max(), exclude_border=False)
        if mask is not None:
            p = p[mask[tuple(p.T)] > 0]
        corners.append({"options": {"sigma": sigma, "method": method, "minDistance": dist, "threshold": 0.3},
                        "masked": mask is not None, "points": sorted(p.tolist())})

# Blobs
BLOBS = np.zeros((50, 60))
for y, x, s, a in ((14, 15, 2.5, 1), (30, 40, 5, 0.8), (36, 12, 1.5, 0.7), (12, 45, 3.5, 0.9)):
    g = np.mgrid[0:50, 0:60]
    BLOBS += a * np.exp(-((g[0] - y) ** 2 + (g[1] - x) ** 2) / (2 * s * s))
BLOBS = np.round(BLOBS, 5)
blobs = feature.blob_log(BLOBS, min_sigma=1, max_sigma=8, num_sigma=8, threshold=0.05, overlap=1,
                         log_scale=True, exclude_border=False)

# Lines
LINES = np.zeros((60, 70), int)
for a in ((5, 3, 50, 66), (10, 60, 55, 20), (40, 0, 40, 69)):
    r, c = draw.line(*a)
    LINES[r, c] = 1
theta = np.linspace(-np.pi / 2, np.pi / 2, 180, endpoint=False)
acc, ang, dist = transform.hough_line(LINES, theta=theta)
h, a, d = transform.hough_line_peaks(acc, ang, dist, min_distance=9, min_angle=10, threshold=0.5 * acc.max())
lines = [{"votes": int(v), "angle": float(t), "distance": float(q)} for v, t, q in zip(h, a, d)]

# Dense flow; scikit-image adds pyramid levels above 32 pixels, so the images stay below that.
BASE = ndi.gaussian_filter(rng.normal(size=(30, 31)), 2.2)
BASE = np.round((BASE - BASE.min()) / np.ptp(BASE), 5)
gy, gx = np.mgrid[0:30, 0:31]
MOVED = np.round(ndi.map_coordinates(BASE, [gy - 0.4 + 0.01 * gx, gx + 0.7], order=3, mode="nearest"), 5)
flow = registration.optical_flow_ilk(BASE, MOVED, radius=5, num_warp=10, dtype=np.float64)

codes = []
for name, text in (("EAN13", "4006381333931"), ("EAN8", "96385074"), ("UPCA", "036000291452"),
                   ("Code39", "MATHTS-39"), ("Code128", "MathTS 128 0123456789"), ("ITF", "12345670")):
    b = zxingcpp.create_barcode(text, getattr(zxingcpp.BarcodeFormat, name))
    im = np.array(zxingcpp.write_barcode_to_image(b))
    codes.append({"format": name, "text": text, "row": (im[im.shape[0] // 2] < 128).astype(int).tolist()})

# A smooth random texture for the registration tests
SCENE = ndi.gaussian_filter(rng.normal(size=(90, 150)), 2.5)
SCENE = np.round((SCENE - SCENE.min()) / np.ptp(SCENE), 4)

out = {
    "_meta": {"scipy": scipy.__version__, "numpy": np.__version__, "skimage": skimage.__version__,
              "zxing-cpp": importlib.metadata.version("zxing-cpp"), "generator": Path(__file__).name},
    "corners": {"image": CORNERS.tolist(), "mask": MASK.tolist(), "cases": corners},
    "blobs": {"image": BLOBS.tolist(), "expected": sorted(blobs.tolist())},
    "lines": {"image": LINES.tolist(), "expected": lines},
    "flow": {"first": BASE.tolist(), "second": MOVED.tolist(), "expected": flow.tolist()},
    "barcodes": codes,
    "scene": SCENE.tolist(),
}
Path(__file__).with_name("features-ref.json").write_text(json.dumps(out) + "\n")
print(corners, lines, len(blobs))
