#!/usr/bin/env python3
"""Reference values of labels, distance transforms and the watershed (#1674 rows 1, 18, 66, 67,
73; #1675 rows 2, 17, 21, 23) from scipy.ndimage.

scipy.ndimage.watershed_ift has two defects. (1) Its bounds test looks at the flat index only, so
the flood wraps from the end of a row to the start of the next one; a frame of pixels of the value
65535 around the image stops that. (2) It reads freed queue slots: it does not clear `last[cost]` when it takes
the last element of a queue, and it does not take an element out of its queue when that element is
the only one there. A later insertion at that cost can then hang on a dead element and the flood
loses pixels. `flood` below is an independent implementation of the published algorithm (Falcao,
Stolfi and Lotufo 2004, with the queue order of scipy's source). With `stale=True` it reproduces
defect (2) and must equal scipy with the frame on every case, which proves the port; the pinned value comes from
`stale=False`, and the label says whether scipy agrees.

Run: python3 functions/tests/image/parity-1674/nd-labels-ref.py
"""
from pathlib import Path

import numpy as np
import scipy
from scipy import ndimage as ndi

from refcases import Cases, Flag

rng = np.random.default_rng(16741)
c = Cases({"scipy": scipy.__version__, "numpy": np.__version__})

arrays = {
    "line": (rng.random(17) < 0.6).astype(int),
    "sparse": (rng.random((9, 11)) < 0.4).astype(int),
    "dense": (rng.random((9, 11)) < 0.75).astype(int),
    "volume": (rng.random((4, 5, 6)) < 0.45).astype(int),
}
refs = {k: c.input(k, v) for k, v in arrays.items()}

# Labels
for name, a in arrays.items():
    labels, count = ndi.label(a)
    c.add("ndLabel", name, [refs[name]], {"labels": labels, "count": count})
    full = np.ones((3,) * a.ndim, int)
    many, n2 = ndi.label(a, full)
    c.add("ndLabel", f"{name} full", [refs[name], full], {"labels": many, "count": n2})
    objects = [[[s.start, s.stop] for s in o] for o in ndi.find_objects(labels)]
    c.add("findObjects", name, [labels], objects)
    values = rng.integers(0, 40, a.shape).astype(float)
    V, L = c.input(f"{name}Values", values), c.input(f"{name}Labels", labels)
    index = list(range(0, count + 2))
    c.add("sumLabels", f"{name} index", [V, L, index], ndi.sum_labels(values, labels, index))
    c.add("sumLabels", f"{name} one", [V, L, 1], ndi.sum_labels(values, labels, 1))
    c.add("sumLabels", f"{name} positive", [V, L], ndi.sum_labels(values, labels))
    c.add("sumLabels", f"{name} all", [V], ndi.sum_labels(values))
gap = np.array([[0, 3, 3, 0], [1, 0, 3, 0]])
c.add("findObjects", "missing label",
      [gap], [None if o is None else [[s.start, s.stop] for s in o] for o in ndi.find_objects(gap)])
c.add("findObjects", "max label", [gap, 1],
      [[[s.start, s.stop] for s in o] for o in ndi.find_objects(gap, 1)])
c.add("findObjects", "max label above", [gap, 4],
      [None if o is None else [[s.start, s.stop] for s in o] for o in ndi.find_objects(gap, 4)])
c.add("ndLabel", "asymmetric rank 2 structure",
      [refs["sparse"], [[1, 0, 0], [0, 1, 0], [0, 0, 1]]],
      dict(zip(("labels", "count"),
               ndi.label(arrays["sparse"], [[1, 0, 0], [0, 1, 0], [0, 0, 1]]))))

# Distances: the closest zero element is not unique, so the test checks indices by their distance.
for name, a in arrays.items():
    c.add("distanceTransformEdt", name, [refs[name]], ndi.distance_transform_edt(a))
    step = [0.5, 2, 1.25][: a.ndim]
    c.add("distanceTransformEdt", f"{name} sampling", [refs[name], {"sampling": step}],
          ndi.distance_transform_edt(a, sampling=step))
    for metric in ("euclidean", "taxicab", "chessboard"):
        c.add("distanceTransformBf", f"{name} {metric}", [refs[name], {"metric": metric}],
              ndi.distance_transform_bf(a, metric))
    c.add("distanceTransformBf", f"{name} sampling", [refs[name], {"sampling": step}],
          ndi.distance_transform_bf(a, sampling=step))
    for metric in ("taxicab", "chessboard"):
        c.add("distanceTransformCdt", f"{name} {metric}", [refs[name], {"metric": metric}],
              ndi.distance_transform_cdt(a, metric))
# scipy reads the structure as booleans without a conversion, so it must have that type.
for name in ("sparse", "dense"):
    for label, s in {"diagonal": [[1, 0, 1], [0, 1, 0], [1, 0, 1]],
                     "horizontal": [[0, 0, 0], [1, 1, 1], [0, 0, 0]]}.items():
        c.add("distanceTransformCdt", f"{name} {label}", [refs[name], {"metric": s}],
              ndi.distance_transform_cdt(arrays[name], np.array(s, bool)))
ones = np.ones((2, 3), int)
c.add("distanceTransformCdt", "no zero element", [ones], ndi.distance_transform_cdt(ones))
c.add("distanceTransformBf", "no zero element", [ones], np.full((2, 3), np.inf))


def flood(a, m, s, stale):
    """Image-foresting transform with doubly linked queues, one per cost."""
    top = 65535
    img = np.pad(np.asarray(a, int), 1, constant_values=top).ravel()
    lab = np.pad(np.asarray(m, int), 1).ravel()
    # scipy skips neighbours outside the image; the frame of done elements does the same.
    done = (np.pad(np.zeros(np.shape(a), int), 1, constant_values=1)).ravel()
    width = np.shape(a)[1] + 2
    near = [(i - 1) * width + j - 1
            for i in range(3) for j in range(3) if s[i][j] and (i, j) != (1, 1)]
    cost = np.full(img.size, top + 1)
    head, tail = {}, {}
    after, prior = [None] * img.size, [None] * img.size

    def put(p, k, front):
        if front:
            after[p], prior[p] = head.get(k), None
            if head.get(k) is not None:
                prior[head[k]] = p
            head[k] = p
            if tail.get(k) is None:
                tail[k] = p
        else:
            prior[p], after[p] = tail.get(k), None
            if tail.get(k) is not None:
                after[tail[k]] = p
            tail[k] = p
            if head.get(k) is None:
                head[k] = p

    for p in range(img.size):
        if lab[p]:
            cost[p] = 0
            put(p, 0, lab[p] > 0)
    for k in range(int(img.max()) + 1):
        while head.get(k) is not None:
            v = head[k]
            head[k] = after[v]
            if after[v] is not None:
                prior[after[v]] = None
            elif not stale:
                tail[k] = None
            after[v] = prior[v] = None
            done[v] = 1
            for h in near:
                p = v + h
                if done[p]:
                    continue
                q = max(cost[v], abs(img[p] - img[v]))
                if q >= cost[p]:
                    continue
                old, cost[p], lab[p] = cost[p], q, lab[v]
                if after[p] is not None or prior[p] is not None or (not stale and old <= top):
                    b, n = prior[p], after[p]
                    if head.get(old) == p:
                        head[old] = n
                    if tail.get(old) == p:
                        tail[old] = b
                    if b is not None:
                        after[b] = n
                    if n is not None:
                        prior[n] = b
                put(p, q, lab[p] >= 0)
    return lab.reshape(np.shape(a)[0] + 2, width)[1:-1, 1:-1]


def framed(run, a, m, s):
    """Result of `run` for an image inside a frame that the flood crosses last of all."""
    out = run(np.pad(np.asarray(a, np.uint16), 1, constant_values=65535),
                            np.pad(m, 1), s)
    return out[(slice(1, -1),) * np.ndim(a)]


cross = ndi.generate_binary_structure(2, 1).astype(int)
agree = 0
for i in range(24):
    shape = (int(rng.integers(4, 9)), int(rng.integers(4, 9)))
    a = rng.integers(0, [6, 60, 255][i % 3], shape).astype(np.uint8)
    m = np.zeros(shape, np.int16)
    for label in range(1, 4):
        m[int(rng.integers(shape[0])), int(rng.integers(shape[1]))] = label if i % 2 else label - 2
    s = cross if i % 4 < 2 else np.ones((3, 3), int)
    ref = framed(ndi.watershed_ift, a, m, s)
    np.testing.assert_array_equal(framed(lambda *x: flood(*x, True), a, m, s), ref)
    fixed = flood(a, m, s, False)
    same = bool((fixed == ref).all())
    agree += same
    args = [a, m] if i % 4 < 2 else [a, m, s]
    c.add("watershedIft", f"{i} {'scipy agrees' if same else 'scipy loses pixels'}", args, fixed)
print(f"watershed: scipy agrees on {agree} of 24")
assert agree >= 15
v3 = rng.integers(0, 40, (3, 4, 5)).astype(np.uint8)
m3 = np.zeros((3, 4, 5), np.int16)
m3[0, 0, 0], m3[2, 3, 4] = 1, 2
c.add("watershedIft", "3-D", [v3, m3], framed(ndi.watershed_ift, v3, m3, None))

c.write(Path(__file__).with_name("nd-labels-ref.json"))
