"""Generate NumPy 2.5.5 reference oracle values for functions/tests/typed/array-manipulation/array-manipulation-1611.test.ts.

Run: python3 functions/tests/typed/array-manipulation/array-manipulation-1611-numpy-ref.py
Writes array-manipulation-1611-numpy-ref.json next to this script.
"""
import json
import math
import os

import numpy as np

out = {"numpy": np.__version__}


def sanitize(obj):
    """Recursively encode NaN/Inf for deterministic JSON round-tripping."""
    if isinstance(obj, np.ndarray):
        return sanitize(obj.tolist())
    if isinstance(obj, (list, tuple)):
        return [sanitize(x) for x in obj]
    if isinstance(obj, (np.floating, float)):
        val = float(obj)
        if math.isnan(val):
            return "NaN"
        if math.isinf(val):
            return "Inf" if val > 0 else "-Inf"
        return val
    if isinstance(obj, (np.integer,)):
        return int(obj)
    if isinstance(obj, (np.bool_,)):
        return bool(obj)
    return obj


a1 = np.array([1, 2, 3])
b1 = np.array([4, 5])
a2 = np.array([[1, 2], [3, 4]])
b2 = np.array([[5, 6], [7, 8]])
c2 = np.array([[9, 10]])
a3 = np.arange(24).reshape(2, 3, 4)

# 1. concatenate (numpy.concat / numpy.concatenate)
out["concatenate"] = [
    {"arrays": [a1.tolist(), b1.tolist()], "axis": 0, "expected": sanitize(np.concatenate([a1, b1], axis=0))},
    {"arrays": [a2.tolist(), b2.tolist()], "axis": 0, "expected": sanitize(np.concatenate([a2, b2], axis=0))},
    {"arrays": [a2.tolist(), b2.tolist()], "axis": 1, "expected": sanitize(np.concatenate([a2, b2], axis=1))},
    {"arrays": [a2.tolist(), b2.tolist()], "axis": -1, "expected": sanitize(np.concatenate([a2, b2], axis=-1))},
    {"arrays": [a2.tolist(), c2.tolist()], "axis": 0, "expected": sanitize(np.concatenate([a2, c2], axis=0))},
    {"arrays": [a2.tolist(), b1.tolist()], "axis": None, "expected": sanitize(np.concatenate([a2, b1], axis=None))},
    {"arrays": [a3.tolist(), (a3 + 100).tolist()], "axis": -2, "expected": sanitize(np.concatenate([a3, a3 + 100], axis=-2))},
]

# 2. hstack / vstack / dstack / column_stack / stack
out["hstack"] = [
    {"arrays": [a1.tolist(), b1.tolist()], "expected": sanitize(np.hstack([a1, b1]))},
    {"arrays": [a2.tolist(), b2.tolist()], "expected": sanitize(np.hstack([a2, b2]))},
    {"arrays": [1, 2, 3], "expected": sanitize(np.hstack([1, 2, 3]))},
    {"arrays": [a3.tolist(), (a3 + 10).tolist()], "expected": sanitize(np.hstack([a3, a3 + 10]))},
]

out["vstack"] = [
    {"arrays": [a1.tolist(), [4, 5, 6]], "expected": sanitize(np.vstack([a1, [4, 5, 6]]))},
    {"arrays": [a2.tolist(), c2.tolist()], "expected": sanitize(np.vstack([a2, c2]))},
    {"arrays": [1, 2], "expected": sanitize(np.vstack([1, 2]))},
    {"arrays": [a3.tolist(), (a3 + 10).tolist()], "expected": sanitize(np.vstack([a3, a3 + 10]))},
]

out["dstack"] = [
    {"arrays": [a1.tolist(), [4, 5, 6]], "expected": sanitize(np.dstack([a1, [4, 5, 6]]))},
    {"arrays": [a2.tolist(), b2.tolist()], "expected": sanitize(np.dstack([a2, b2]))},
    {"arrays": [1, 2], "expected": sanitize(np.dstack([1, 2]))},
    {"arrays": [a3.tolist(), (a3 + 10).tolist()], "expected": sanitize(np.dstack([a3, a3 + 10]))},
]

out["columnStack"] = [
    {"arrays": [[1, 2, 3], [4, 5, 6]], "expected": sanitize(np.column_stack(([1, 2, 3], [4, 5, 6])))},
    {"arrays": [[10, 20], a2.tolist()], "expected": sanitize(np.column_stack(([10, 20], a2)))},
    {"arrays": [a2.tolist(), b2.tolist()], "expected": sanitize(np.column_stack((a2, b2)))},
    {"arrays": [1, 2], "expected": sanitize(np.column_stack((1, 2)))},
]

out["stack"] = [
    {"arrays": [a1.tolist(), [4, 5, 6]], "axis": 0, "expected": sanitize(np.stack([a1, [4, 5, 6]], axis=0))},
    {"arrays": [a1.tolist(), [4, 5, 6]], "axis": 1, "expected": sanitize(np.stack([a1, [4, 5, 6]], axis=1))},
    {"arrays": [a1.tolist(), [4, 5, 6]], "axis": -1, "expected": sanitize(np.stack([a1, [4, 5, 6]], axis=-1))},
    {"arrays": [a2.tolist(), b2.tolist()], "axis": 0, "expected": sanitize(np.stack([a2, b2], axis=0))},
    {"arrays": [a2.tolist(), b2.tolist()], "axis": 1, "expected": sanitize(np.stack([a2, b2], axis=1))},
    {"arrays": [a2.tolist(), b2.tolist()], "axis": -1, "expected": sanitize(np.stack([a2, b2], axis=-1))},
    {"arrays": [10, 20, 30], "axis": 0, "expected": sanitize(np.stack([10, 20, 30], axis=0))},
]

# 3. array_split / split / hsplit / vsplit / dsplit / unstack
arr8 = np.arange(8)
mat46 = np.arange(24).reshape(4, 6)
cube246 = np.arange(48).reshape(2, 4, 6)

out["arraySplit"] = [
    {"ary": arr8.tolist(), "spec": 3, "axis": 0, "expected": [sanitize(x) for x in np.array_split(arr8, 3)]},
    {"ary": arr8.tolist(), "spec": 5, "axis": 0, "expected": [sanitize(x) for x in np.array_split(arr8, 5)]},
    {"ary": [1, 2], "spec": 4, "axis": 0, "expected": [sanitize(x) for x in np.array_split([1, 2], 4)]},
    {"ary": arr8.tolist(), "spec": [2, 5, 7], "axis": 0, "expected": [sanitize(x) for x in np.array_split(arr8, [2, 5, 7])]},
    {"ary": [0, 1, 2, 3, 4], "spec": [-2, 1, 10], "axis": 0, "expected": [sanitize(x) for x in np.array_split([0, 1, 2, 3, 4], [-2, 1, 10])]},
    {"ary": mat46.tolist(), "spec": 4, "axis": 1, "expected": [sanitize(x) for x in np.array_split(mat46, 4, axis=1)]},
    {"ary": mat46.tolist(), "spec": 3, "axis": -2, "expected": [sanitize(x) for x in np.array_split(mat46, 3, axis=-2)]},
]

out["split"] = [
    {"ary": arr8.tolist(), "spec": 4, "axis": 0, "expected": [sanitize(x) for x in np.split(arr8, 4)]},
    {"ary": mat46.tolist(), "spec": 3, "axis": 1, "expected": [sanitize(x) for x in np.split(mat46, 3, axis=1)]},
    {"ary": mat46.tolist(), "spec": [1, 3], "axis": 0, "expected": [sanitize(x) for x in np.split(mat46, [1, 3], axis=0)]},
]

out["hsplit"] = [
    {"ary": arr8.tolist(), "spec": 2, "expected": [sanitize(x) for x in np.hsplit(arr8, 2)]},
    {"ary": mat46.tolist(), "spec": 3, "expected": [sanitize(x) for x in np.hsplit(mat46, 3)]},
    {"ary": mat46.tolist(), "spec": [2, 5], "expected": [sanitize(x) for x in np.hsplit(mat46, [2, 5])]},
]

out["vsplit"] = [
    {"ary": mat46.tolist(), "spec": 2, "expected": [sanitize(x) for x in np.vsplit(mat46, 2)]},
    {"ary": mat46.tolist(), "spec": [1, 3], "expected": [sanitize(x) for x in np.vsplit(mat46, [1, 3])]},
]

out["dsplit"] = [
    {"ary": cube246.tolist(), "spec": 3, "expected": [sanitize(x) for x in np.dsplit(cube246, 3)]},
    {"ary": cube246.tolist(), "spec": [2, 5], "expected": [sanitize(x) for x in np.dsplit(cube246, [2, 5])]},
]

out["unstack"] = [
    {"x": [1, 2, 3], "axis": 0, "expected": [sanitize(v) for v in np.unstack(np.array([1, 2, 3]), axis=0)]},
    {"x": a2.tolist(), "axis": 0, "expected": [sanitize(v) for v in np.unstack(a2, axis=0)]},
    {"x": a2.tolist(), "axis": 1, "expected": [sanitize(v) for v in np.unstack(a2, axis=1)]},
    {"x": a3.tolist(), "axis": -1, "expected": [sanitize(v) for v in np.unstack(a3, axis=-1)]},
]

# 4. expand_dims / squeeze / atleast_1d/2d/3d / ravel / permute_dims / matrix_transpose / swapaxes / moveaxis / rollaxis
out["expandDims"] = [
    {"a": 5, "axis": 0, "expected": sanitize(np.expand_dims(5, 0))},
    {"a": 5, "axis": [0, 1], "expected": sanitize(np.expand_dims(5, (0, 1)))},
    {"a": [1, 2, 3], "axis": 0, "expected": sanitize(np.expand_dims([1, 2, 3], 0))},
    {"a": [1, 2, 3], "axis": 1, "expected": sanitize(np.expand_dims([1, 2, 3], 1))},
    {"a": [1, 2, 3], "axis": -1, "expected": sanitize(np.expand_dims([1, 2, 3], -1))},
    {"a": a2.tolist(), "axis": [0, 2, -1], "expected": sanitize(np.expand_dims(a2, (0, 2, -1)))},
]

sq3 = np.arange(6).reshape(1, 2, 1, 3, 1)
out["squeezeAxis"] = [
    {"a": sq3.tolist(), "axis": None, "expected": sanitize(np.squeeze(sq3))},
    {"a": sq3.tolist(), "axis": 0, "expected": sanitize(np.squeeze(sq3, axis=0))},
    {"a": sq3.tolist(), "axis": [0, -1], "expected": sanitize(np.squeeze(sq3, axis=(0, -1)))},
    {"a": [[[42]]], "axis": None, "expected": sanitize(np.squeeze([[[42]]]))},
    {"a": 42, "axis": 0, "expected": sanitize(np.squeeze(np.array(42), axis=0))},
    {"a": 42, "axis": -1, "expected": sanitize(np.squeeze(np.array(42), axis=-1))},
]

out["atleast"] = {
    "1d_single": [sanitize(np.atleast_1d(5)), sanitize(np.atleast_1d([1, 2])), sanitize(np.atleast_1d(a2))],
    "1d_multi": [sanitize(v) for v in np.atleast_1d(1, [2, 3], a2)],
    "2d_single": [sanitize(np.atleast_2d(5)), sanitize(np.atleast_2d([1, 2])), sanitize(np.atleast_2d(a2)), sanitize(np.atleast_2d(a3))],
    "2d_multi": [sanitize(v) for v in np.atleast_2d(1, [2, 3], a2)],
    "3d_single": [sanitize(np.atleast_3d(5)), sanitize(np.atleast_3d([1, 2])), sanitize(np.atleast_3d(a2)), sanitize(np.atleast_3d(a3))],
    "3d_multi": [sanitize(v) for v in np.atleast_3d(1, [2, 3], a2)],
}

out["ravel"] = [
    {"a": 7, "order": "C", "expected": sanitize(np.ravel(7, order="C"))},
    {"a": a2.tolist(), "order": "C", "expected": sanitize(np.ravel(a2, order="C"))},
    {"a": a2.tolist(), "order": "F", "expected": sanitize(np.ravel(a2, order="F"))},
    {"a": a3.tolist(), "order": "C", "expected": sanitize(np.ravel(a3, order="C"))},
    {"a": a3.tolist(), "order": "F", "expected": sanitize(np.ravel(a3, order="F"))},
]

out["permuteDims"] = [
    {"a": a2.tolist(), "axes": None, "expected": sanitize(np.permute_dims(a2))},
    {"a": a3.tolist(), "axes": None, "expected": sanitize(np.permute_dims(a3))},
    {"a": a3.tolist(), "axes": [2, 0, 1], "expected": sanitize(np.permute_dims(a3, (2, 0, 1)))},
    {"a": a3.tolist(), "axes": [-1, -3, -2], "expected": sanitize(np.permute_dims(a3, (-1, -3, -2)))},
]

out["matrixTranspose"] = [
    {"a": a2.tolist(), "expected": sanitize(np.matrix_transpose(a2))},
    {"a": a3.tolist(), "expected": sanitize(np.matrix_transpose(a3))},
    {"a": np.arange(24).reshape(2, 2, 2, 3).tolist(), "expected": sanitize(np.matrix_transpose(np.arange(24).reshape(2, 2, 2, 3)))},
]

out["swapaxes"] = [
    {"a": a2.tolist(), "axis1": 0, "axis2": 1, "expected": sanitize(np.swapaxes(a2, 0, 1))},
    {"a": a3.tolist(), "axis1": 0, "axis2": 2, "expected": sanitize(np.swapaxes(a3, 0, 2))},
    {"a": a3.tolist(), "axis1": -1, "axis2": -2, "expected": sanitize(np.swapaxes(a3, -1, -2))},
    {"a": a3.tolist(), "axis1": 1, "axis2": 1, "expected": sanitize(np.swapaxes(a3, 1, 1))},
]

out["moveaxis"] = [
    {"a": a3.tolist(), "source": 0, "dest": -1, "expected": sanitize(np.moveaxis(a3, 0, -1))},
    {"a": a3.tolist(), "source": -1, "dest": 0, "expected": sanitize(np.moveaxis(a3, -1, 0))},
    {"a": a3.tolist(), "source": [0, 1], "dest": [-1, -2], "expected": sanitize(np.moveaxis(a3, [0, 1], [-1, -2]))},
    {"a": a3.tolist(), "source": [2, 0], "dest": [0, 2], "expected": sanitize(np.moveaxis(a3, [2, 0], [0, 2]))},
]

out["rollaxis"] = [
    {"a": a3.tolist(), "axis": 2, "start": 0, "expected": sanitize(np.rollaxis(a3, 2, 0))},
    {"a": a3.tolist(), "axis": 0, "start": 3, "expected": sanitize(np.rollaxis(a3, 0, 3))},
    {"a": a3.tolist(), "axis": 0, "start": 2, "expected": sanitize(np.rollaxis(a3, 0, 2))},
    {"a": a3.tolist(), "axis": 1, "start": 2, "expected": sanitize(np.rollaxis(a3, 1, 2))},
    {"a": a3.tolist(), "axis": -1, "start": -2, "expected": sanitize(np.rollaxis(a3, -1, -2))},
]

# 5. broadcast_shapes / broadcast_to / broadcast_arrays / copyto
out["broadcastShapes"] = [
    {"shapes": [], "expected": list(np.broadcast_shapes())},
    {"shapes": [[2, 1], [1, 3]], "expected": list(np.broadcast_shapes((2, 1), (1, 3)))},
    {"shapes": [[1, 2], [3, 1], [3, 2]], "expected": list(np.broadcast_shapes((1, 2), (3, 1), (3, 2)))},
    {"shapes": [3, [2, 1], [4, 1, 3]], "expected": list(np.broadcast_shapes(3, (2, 1), (4, 1, 3)))},
    {"shapes": [[0], [1]], "expected": list(np.broadcast_shapes((0,), (1,)))},
    {"shapes": [[2, 0, 1], [1, 3]], "expected": list(np.broadcast_shapes((2, 0, 1), (1, 3)))},
]

out["broadcastTo"] = [
    {"a": 5, "shape": [2, 3], "expected": sanitize(np.broadcast_to(5, (2, 3)))},
    {"a": [1, 2, 3], "shape": [2, 3], "expected": sanitize(np.broadcast_to([1, 2, 3], (2, 3)))},
    {"a": [[1], [2]], "shape": [2, 3], "expected": sanitize(np.broadcast_to([[1], [2]], (2, 3)))},
    {"a": [1], "shape": [0], "expected": sanitize(np.broadcast_to([1], (0,)))},
]

out["broadcastArrays"] = [
    {"arrays": [[1, 2, 3], [[10], [20]]], "expected": [sanitize(v) for v in np.broadcast_arrays([1, 2, 3], [[10], [20]])]},
    {"arrays": [5, [1, 2], [[10], [20], [30]]], "expected": [sanitize(v) for v in np.broadcast_arrays(5, [1, 2], [[10], [20], [30]])]},
]

dst1 = np.array([[1, 2, 3], [4, 5, 6]])
np.copyto(dst1, [10, 20, 30], where=[[True, False, True], [False, True, False]])
out["copyto"] = {
    "masked2d": sanitize(dst1),
}

# 6. flip / fliplr / flipud / rot90 / roll / repeat / tile
out["flip"] = [
    {"m": 7, "axis": None, "expected": sanitize(np.flip(7))},
    {"m": [1, 2, 3, 4], "axis": None, "expected": sanitize(np.flip([1, 2, 3, 4]))},
    {"m": a2.tolist(), "axis": None, "expected": sanitize(np.flip(a2))},
    {"m": a2.tolist(), "axis": 0, "expected": sanitize(np.flip(a2, axis=0))},
    {"m": a2.tolist(), "axis": 1, "expected": sanitize(np.flip(a2, axis=1))},
    {"m": a3.tolist(), "axis": [0, -1], "expected": sanitize(np.flip(a3, axis=(0, -1)))},
]

out["fliplr"] = [
    {"m": a2.tolist(), "expected": sanitize(np.fliplr(a2))},
    {"m": a3.tolist(), "expected": sanitize(np.fliplr(a3))},
]

out["flipud"] = [
    {"m": [1, 2, 3], "expected": sanitize(np.flipud([1, 2, 3]))},
    {"m": a2.tolist(), "expected": sanitize(np.flipud(a2))},
    {"m": a3.tolist(), "expected": sanitize(np.flipud(a3))},
]

out["rot90"] = [
    {"m": a2.tolist(), "k": 0, "axes": [0, 1], "expected": sanitize(np.rot90(a2, 0))},
    {"m": a2.tolist(), "k": 1, "axes": [0, 1], "expected": sanitize(np.rot90(a2, 1))},
    {"m": a2.tolist(), "k": 2, "axes": [0, 1], "expected": sanitize(np.rot90(a2, 2))},
    {"m": a2.tolist(), "k": 3, "axes": [0, 1], "expected": sanitize(np.rot90(a2, 3))},
    {"m": a2.tolist(), "k": -1, "axes": [0, 1], "expected": sanitize(np.rot90(a2, -1))},
    {"m": a2.tolist(), "k": 5, "axes": [0, 1], "expected": sanitize(np.rot90(a2, 5))},
    {"m": a3.tolist(), "k": 1, "axes": [1, 2], "expected": sanitize(np.rot90(a3, 1, axes=(1, 2)))},
    {"m": a3.tolist(), "k": 1, "axes": [-1, 0], "expected": sanitize(np.rot90(a3, 1, axes=(-1, 0)))},
]

out["roll"] = [
    {"a": [0, 1, 2, 3, 4], "shift": 2, "axis": None, "expected": sanitize(np.roll([0, 1, 2, 3, 4], 2))},
    {"a": [0, 1, 2, 3, 4], "shift": -2, "axis": None, "expected": sanitize(np.roll([0, 1, 2, 3, 4], -2))},
    {"a": a2.tolist(), "shift": 1, "axis": None, "expected": sanitize(np.roll(a2, 1))},
    {"a": a2.tolist(), "shift": [1, 2], "axis": None, "expected": sanitize(np.roll(a2, (1, 2)))},
    {"a": mat46.tolist(), "shift": 1, "axis": 0, "expected": sanitize(np.roll(mat46, 1, axis=0))},
    {"a": mat46.tolist(), "shift": -2, "axis": 1, "expected": sanitize(np.roll(mat46, -2, axis=1))},
    {"a": mat46.tolist(), "shift": [1, -1], "axis": [0, 1], "expected": sanitize(np.roll(mat46, (1, -1), axis=(0, 1)))},
    {"a": mat46.tolist(), "shift": [1, 2], "axis": [1, 1], "expected": sanitize(np.roll(mat46, (1, 2), axis=(1, 1)))},
]

out["repeat"] = [
    {"a": 3, "repeats": 4, "axis": None, "expected": sanitize(np.repeat(3, 4))},
    {"a": a2.tolist(), "repeats": 2, "axis": None, "expected": sanitize(np.repeat(a2, 2))},
    {"a": a2.tolist(), "repeats": 3, "axis": 1, "expected": sanitize(np.repeat(a2, 3, axis=1))},
    {"a": a2.tolist(), "repeats": [1, 2], "axis": 0, "expected": sanitize(np.repeat(a2, [1, 2], axis=0))},
    {"a": a2.tolist(), "repeats": [2, 0], "axis": -1, "expected": sanitize(np.repeat(a2, [2, 0], axis=-1))},
    {"a": a1.tolist(), "repeats": [2], "axis": 0, "expected": sanitize(np.repeat(a1, [2], axis=0))},
]

out["tile"] = [
    {"a": 5, "reps": 3, "expected": sanitize(np.tile(5, 3))},
    {"a": 5, "reps": [], "expected": sanitize(np.tile(5, ()))},
    {"a": [0, 1, 2], "reps": 2, "expected": sanitize(np.tile([0, 1, 2], 2))},
    {"a": [0, 1, 2], "reps": [2, 2], "expected": sanitize(np.tile([0, 1, 2], (2, 2)))},
    {"a": [0, 1, 2], "reps": [2, 1, 2], "expected": sanitize(np.tile([0, 1, 2], (2, 1, 2)))},
    {"a": a2.tolist(), "reps": 2, "expected": sanitize(np.tile(a2, 2))},
    {"a": a2.tolist(), "reps": [2, 3], "expected": sanitize(np.tile(a2, (2, 3)))},
    {"a": a2.tolist(), "reps": [2, 0], "expected": sanitize(np.tile(a2, (2, 0)))},
]

# 7. append / insert / delete / resize / trim_zeros / pad
out["append"] = [
    {"arr": [1, 2, 3], "values": [[4, 5, 6], [7, 8, 9]], "axis": None, "expected": sanitize(np.append([1, 2, 3], [[4, 5, 6], [7, 8, 9]]))},
    {"arr": [[1, 2, 3], [4, 5, 6]], "values": [[7, 8, 9]], "axis": 0, "expected": sanitize(np.append([[1, 2, 3], [4, 5, 6]], [[7, 8, 9]], axis=0))},
    {"arr": a2.tolist(), "values": [[10], [20]], "axis": 1, "expected": sanitize(np.append(a2, [[10], [20]], axis=1))},
]

ins_a = np.array([[1, 2], [3, 4], [5, 6]])
out["insert"] = [
    {"arr": ins_a.tolist(), "obj": 1, "values": 5, "axis": None, "expected": sanitize(np.insert(ins_a, 1, 5))},
    {"arr": ins_a.tolist(), "obj": 1, "values": 5, "axis": 0, "expected": sanitize(np.insert(ins_a, 1, 5, axis=0))},
    {"arr": ins_a.tolist(), "obj": 1, "values": [10, 20], "axis": 0, "expected": sanitize(np.insert(ins_a, 1, [10, 20], axis=0))},
    {"arr": ins_a.tolist(), "obj": 1, "values": [[10, 20], [30, 40]], "axis": 0, "expected": sanitize(np.insert(ins_a, 1, [[10, 20], [30, 40]], axis=0))},
    {"arr": ins_a.tolist(), "obj": 1, "values": [10, 20, 30], "axis": 1, "expected": sanitize(np.insert(ins_a, 1, [10, 20, 30], axis=1))},
    {"arr": ins_a.tolist(), "obj": 1, "values": [[10, 20, 30], [11, 21, 31]], "axis": 1, "expected": sanitize(np.insert(ins_a, 1, [[10, 20, 30], [11, 21, 31]], axis=1))},
    {"arr": ins_a.tolist(), "obj": [1], "values": [[10, 11], [20, 21], [30, 31]], "axis": 1, "expected": sanitize(np.insert(ins_a, [1], [[10, 11], [20, 21], [30, 31]], axis=1))},
    {"arr": ins_a.tolist(), "obj": [0, 2], "values": 9, "axis": 1, "expected": sanitize(np.insert(ins_a, [0, 2], 9, axis=1))},
    {"arr": ins_a.tolist(), "obj": [0, 2], "values": [[10, 11], [20, 21], [30, 31]], "axis": 1, "expected": sanitize(np.insert(ins_a, [0, 2], [[10, 11], [20, 21], [30, 31]], axis=1))},
    {"arr": ins_a.tolist(), "obj": [1, 1], "values": [[10, 11], [20, 21]], "axis": 0, "expected": sanitize(np.insert(ins_a, [1, 1], [[10, 11], [20, 21]], axis=0))},
    {"arr": [10, 20, 30], "obj": [True, False, True], "values": [99, 88], "axis": None, "expected": sanitize(np.insert([10, 20, 30], np.array([True, False, True]), [99, 88]))},
    {"arr": [10, 20, 30], "obj": [2, 0], "values": [88, 99], "axis": None, "expected": sanitize(np.insert([10, 20, 30], [2, 0], [88, 99]))},
    {"arr": [10, 20, 30], "obj": -1, "values": 99, "axis": None, "expected": sanitize(np.insert([10, 20, 30], -1, 99))},
    {"arr": [10, 20, 30], "obj": 3, "values": 99, "axis": None, "expected": sanitize(np.insert([10, 20, 30], 3, 99))},
]

out["deleteElements"] = [
    {"arr": ins_a.tolist(), "obj": [1, 3], "axis": None, "expected": sanitize(np.delete(ins_a, [1, 3]))},
    {"arr": ins_a.tolist(), "obj": 1, "axis": 0, "expected": sanitize(np.delete(ins_a, 1, axis=0))},
    {"arr": ins_a.tolist(), "obj": [0], "axis": 1, "expected": sanitize(np.delete(ins_a, [0], axis=1))},
    {"arr": ins_a.tolist(), "obj": [True, False, True], "axis": 0, "expected": sanitize(np.delete(ins_a, np.array([True, False, True]), axis=0))},
    {"arr": [10, 20, 30, 40], "obj": [1, 1, -1], "axis": None, "expected": sanitize(np.delete([10, 20, 30, 40], [1, 1, -1]))},
]

out["resizeArray"] = [
    {"a": [[0, 1], [2, 3]], "shape": [2, 3], "expected": sanitize(np.resize([[0, 1], [2, 3]], (2, 3)))},
    {"a": [[0, 1], [2, 3]], "shape": [1, 4], "expected": sanitize(np.resize([[0, 1], [2, 3]], (1, 4)))},
    {"a": [[0, 1], [2, 3]], "shape": [2, 4], "expected": sanitize(np.resize([[0, 1], [2, 3]], (2, 4)))},
    {"a": [], "shape": [2, 3], "expected": sanitize(np.resize([], (2, 3)))},
    {"a": 5, "shape": [2, 2], "expected": sanitize(np.resize(5, (2, 2)))},
    {"a": [1, 2, 3], "shape": [], "expected": sanitize(np.resize([1, 2, 3], ()))},
]

tz2 = np.array([[0, 0, 0], [0, 1, 2], [0, 3, 0], [0, 0, 0]])
out["trimZeros"] = [
    {"filt": [0, 0, 1, 2, 0, 3, 0, 0], "trim": "fb", "axis": None, "expected": sanitize(np.trim_zeros([0, 0, 1, 2, 0, 3, 0, 0], "fb"))},
    {"filt": [0, 0, 1, 2, 0, 3, 0, 0], "trim": "f", "axis": None, "expected": sanitize(np.trim_zeros([0, 0, 1, 2, 0, 3, 0, 0], "f"))},
    {"filt": [0, 0, 1, 2, 0, 3, 0, 0], "trim": "b", "axis": None, "expected": sanitize(np.trim_zeros([0, 0, 1, 2, 0, 3, 0, 0], "b"))},
    {"filt": [0, 0, 0], "trim": "fb", "axis": None, "expected": sanitize(np.trim_zeros([0, 0, 0], "fb"))},
    {"filt": tz2.tolist(), "trim": "fb", "axis": None, "expected": sanitize(np.trim_zeros(tz2))},
    {"filt": tz2.tolist(), "trim": "fb", "axis": 0, "expected": sanitize(np.trim_zeros(tz2, axis=0))},
    {"filt": tz2.tolist(), "trim": "fb", "axis": 1, "expected": sanitize(np.trim_zeros(tz2, axis=1))},
    {"filt": tz2.tolist(), "trim": "f", "axis": [0, 1], "expected": sanitize(np.trim_zeros(tz2, trim="f", axis=(0, 1)))},
]

out["pad"] = [
    {"a": [1, 2, 3], "w": [2, 3], "mode": "constant", "opts": {"constantValues": [4, 6]}, "expected": sanitize(np.pad([1, 2, 3], (2, 3), "constant", constant_values=(4, 6)))},
    {"a": [1, 2, 3], "w": [2, 3], "mode": "edge", "opts": {}, "expected": sanitize(np.pad([1, 2, 3], (2, 3), "edge"))},
    {"a": [1.0, 2.0, 3.0], "w": [2, 3], "mode": "linear_ramp", "opts": {"endValues": [5.0, -4.0]}, "expected": sanitize(np.pad([1.0, 2.0, 3.0], (2, 3), "linear_ramp", end_values=(5.0, -4.0)))},
    {"a": [1, 5, 2, 9], "w": [1, 2], "mode": "maximum", "opts": {}, "expected": sanitize(np.pad([1, 5, 2, 9], (1, 2), "maximum"))},
    {"a": [1, 5, 2, 9], "w": [1, 2], "mode": "minimum", "opts": {}, "expected": sanitize(np.pad([1, 5, 2, 9], (1, 2), "minimum"))},
    {"a": [1.0, 2.0, 3.0, 4.0], "w": [2, 2], "mode": "mean", "opts": {"statLength": [2, 3]}, "expected": sanitize(np.pad([1.0, 2.0, 3.0, 4.0], (2, 2), "mean", stat_length=(2, 3)))},
    {"a": [1.0, 5.0, 2.0, 9.0], "w": [1, 2], "mode": "median", "opts": {}, "expected": sanitize(np.pad([1.0, 5.0, 2.0, 9.0], (1, 2), "median"))},
    {"a": [1, 2, 3], "w": 5, "mode": "reflect", "opts": {}, "expected": sanitize(np.pad([1, 2, 3], 5, "reflect"))},
    {"a": [1, 2, 3], "w": [2, 5], "mode": "reflect", "opts": {"reflectType": "odd"}, "expected": sanitize(np.pad([1, 2, 3], (2, 5), "reflect", reflect_type="odd"))},
    {"a": [1, 4], "w": 4, "mode": "reflect", "opts": {"reflectType": "odd"}, "expected": sanitize(np.pad([1, 4], 4, "reflect", reflect_type="odd"))},
    {"a": [1, 2, 3], "w": [2, 5], "mode": "symmetric", "opts": {}, "expected": sanitize(np.pad([1, 2, 3], (2, 5), "symmetric"))},
    {"a": [1, 2, 3], "w": [2, 5], "mode": "symmetric", "opts": {"reflectType": "odd"}, "expected": sanitize(np.pad([1, 2, 3], (2, 5), "symmetric", reflect_type="odd"))},
    {"a": [1, 4], "w": 4, "mode": "symmetric", "opts": {"reflectType": "odd"}, "expected": sanitize(np.pad([1, 4], 4, "symmetric", reflect_type="odd"))},
    {"a": [7], "w": 2, "mode": "reflect", "opts": {}, "expected": sanitize(np.pad([7], 2, "reflect"))},
    {"a": [1, 2, 3], "w": [2, 4], "mode": "wrap", "opts": {}, "expected": sanitize(np.pad([1, 2, 3], (2, 4), "wrap"))},
    {"a": [[1.0, 2.0], [3.0, 4.0]], "w": [[1, 1], [1, 1]], "mode": "mean", "opts": {}, "expected": sanitize(np.pad([[1.0, 2.0], [3.0, 4.0]], ((1, 1), (1, 1)), "mean"))},
    {"a": [[1.0, 2.0], [3.0, 4.0]], "w": [[1, 1], [1, 1]], "mode": "linear_ramp", "opts": {"endValues": 0.0}, "expected": sanitize(np.pad([[1.0, 2.0], [3.0, 4.0]], ((1, 1), (1, 1)), "linear_ramp", end_values=0.0))},
    {"a": [[1, 2], [3, 4]], "w": [1, 2], "mode": "constant", "opts": {"constantValues": 9}, "expected": sanitize(np.pad([[1, 2], [3, 4]], (1, 2), "constant", constant_values=9))},
    {"a": [[1, 2], [3, 4]], "w": [[1, 0], [0, 2]], "mode": "constant", "opts": {"constantValues": [[-1, -2], [-3, -4]]}, "expected": sanitize(np.pad([[1, 2], [3, 4]], ((1, 0), (0, 2)), "constant", constant_values=((-1, -2), (-3, -4))))},
]

out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "array-manipulation-1611-numpy-ref.json")
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(out, f, indent=2)
    f.write("\n")
print(f"Wrote {out_path} (NumPy {np.__version__})")
