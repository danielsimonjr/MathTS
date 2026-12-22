"""Generate NumPy 2.5.5 reference fixtures for tensor/tests/dtype-1707.test.ts (#1707).

Run: python3 tensor/tests/dtype-fixtures/dtype-1707-numpy-ref.py
Writes dtype-1707-numpy-ref.json (pinned oracle values; no live Python at test time).
"""

import json
import math
import os
import numpy as np

DTYPES = [
    "bool",
    "int8",
    "int16",
    "int32",
    "int64",
    "uint8",
    "uint16",
    "uint32",
    "uint64",
    "float16",
    "float32",
    "float64",
    "complex64",
    "complex128",
]

finfo_ref = {}
for dt in ["float16", "float32", "float64", "complex64", "complex128"]:
    fi = np.finfo(np.dtype(dt))
    finfo_ref[dt] = {
        "dtype": str(fi.dtype),
        "bits": int(fi.bits),
        "eps": float(fi.eps),
        "epsneg": float(fi.epsneg),
        "max": float(fi.max),
        "min": float(fi.min),
        "tiny": float(fi.tiny),
        "smallestNormal": float(fi.smallest_normal),
        "smallestSubnormal": float(fi.smallest_subnormal),
        "maxexp": int(fi.maxexp),
        "minexp": int(fi.minexp),
        "machep": int(fi.machep),
        "negep": int(fi.negep),
        "nexp": int(fi.nexp),
        "nmant": int(fi.nmant),
        "precision": int(fi.precision),
        "resolution": float(fi.resolution),
    }

iinfo_ref = {}
for dt in ["int8", "int16", "int32", "int64", "uint8", "uint16", "uint32", "uint64", "intp", "uintp"]:
    ii = np.iinfo(np.dtype(dt))
    iinfo_ref[dt] = {
        "dtype": str(ii.dtype),
        "bits": int(ii.bits),
        "min": str(ii.min),
        "max": str(ii.max),
        "kind": ii.kind,
    }

dtype_meta = {}
for dt in DTYPES:
    d = np.dtype(dt)
    dtype_meta[dt] = {
        "itemsize": int(d.itemsize),
        "kind": d.kind,
        "bits": int(d.itemsize * 8),
    }

promote_types_ref = {
    a: {b: str(np.promote_types(a, b)) for b in DTYPES}
    for a in DTYPES
}

can_cast_safe_ref = {
    a: {b: bool(np.can_cast(a, b, "safe")) for b in DTYPES}
    for a in DTYPES
}

can_cast_same_kind_ref = {
    a: {b: bool(np.can_cast(a, b, "same_kind")) for b in DTYPES}
    for a in DTYPES
}

result_type_triples = [
    ["int8", "uint8", "float16"],
    ["bool", "int8", "uint8"],
    ["int16", "uint16", "float16"],
    ["int16", "uint16", "float32"],
    ["int32", "float32", "complex64"],
    ["int8", "uint8", "complex64"],
    ["uint32", "int32", "float32"],
    ["uint64", "int64", "float16"],
    ["float16", "float32", "complex64"],
    ["float64", "complex64", "int8"],
    ["bool", "bool", "bool"],
]
result_type_triples_ref = [
    {"inputs": triple, "result": str(np.result_type(*triple))}
    for triple in result_type_triples
]

numeric_dtypes = [d for d in DTYPES if d != "bool"]
common_type_single_ref = {
    a: np.common_type(np.zeros(1, dtype=a)).__name__
    for a in numeric_dtypes
}
common_type_pairs = [
    ["float16", "float32"],
    ["float16", "float64"],
    ["float32", "float64"],
    ["int32", "float32"],
    ["int32", "float16"],
    ["int8", "float16"],
    ["int8", "complex64"],
    ["int32", "complex64"],
    ["float16", "complex64"],
    ["float32", "complex64"],
    ["float64", "complex64"],
    ["float32", "complex128"],
    ["int64", "int32"],
    ["uint8", "uint16"],
]
common_type_pairs_ref = [
    {
        "inputs": pair,
        "result": np.common_type(np.zeros(1, dtype=pair[0]), np.zeros(1, dtype=pair[1])).__name__,
    }
    for pair in common_type_pairs
]


def encode_float_json(v: float):
    if math.isnan(v):
        return "NaN"
    if math.isinf(v):
        return "Infinity" if v > 0 else "-Infinity"
    if v == 0.0 and math.copysign(1.0, v) < 0:
        return "-0"
    return v


f16_samples = [
    0.0,
    -0.0,
    1.0,
    -1.0,
    0.5,
    1.5,
    3.141592653589793,
    65504.0,
    65519.0,
    65520.0,
    -65520.0,
    1e10,
    6.103515625e-5,
    6.097555160522461e-5,
    5.960464477539063e-8,
    2.9802322387695312e-8,
    3e-8,
    1e-10,
    -1e-10,
    float("inf"),
    float("-inf"),
    float("nan"),
]
float16_ref = []
for v in f16_samples:
    h = np.float16(v)
    float16_ref.append(
        {
            "in": encode_float_json(v),
            "bits": int(h.view(np.uint16)),
            "out": encode_float_json(float(h)),
        }
    )

spacing_f64_inputs = [
    0.0,
    5e-324,
    2.2250738585072014e-308,
    1e-309,
    0.5,
    1.0,
    2.0,
    3.0,
    10.0,
    1e10,
    1e-100,
    1e100,
]
spacing_f64_ref = [
    {"x": x, "eps": float(np.spacing(np.float64(x)))}
    for x in spacing_f64_inputs
]

spacing_f32_inputs = [
    0.0,
    1.401298464324817e-45,
    1.1754943508222875e-38,
    0.5,
    1.0,
    2.0,
    10.0,
    1e10,
]
spacing_f32_ref = [
    {"x": x, "eps": float(np.spacing(np.float32(x)))}
    for x in spacing_f32_inputs
]

spacing_f16_inputs = [
    0.0,
    5.960464477539063e-8,
    6.103515625e-5,
    0.5,
    1.0,
    2.0,
    10.0,
]
spacing_f16_ref = [
    {"x": x, "eps": float(np.spacing(np.float16(x)))}
    for x in spacing_f16_inputs
]

astype_wrap_ref = {
    "int32_to_int8": {
        "in": [127, 128, -128, -129, 256, -256, 300],
        "out": np.array([127, 128, -128, -129, 256, -256, 300], dtype=np.int32).astype(np.int8).tolist(),
    },
    "int32_to_uint8": {
        "in": [0, 255, 256, -1, -256, 300],
        "out": np.array([0, 255, 256, -1, -256, 300], dtype=np.int32).astype(np.uint8).tolist(),
    },
    "int64_to_uint64": {
        "in": ["-1", "0", "1", str(-(2**63))],
        "out": [str(v) for v in np.array([-1, 0, 1, -(2**63)], dtype=np.int64).astype(np.uint64).tolist()],
    },
    "uint64_to_int64": {
        "in": ["0", str(2**63 - 1), str(2**63), str(2**64 - 1)],
        "out": [str(v) for v in np.array([0, 2**63 - 1, 2**63, 2**64 - 1], dtype=np.uint64).astype(np.int64).tolist()],
    },
    "float64_to_int32": {
        "in": [1.9, -1.9, 0.0, -0.0, 2147483647.0, -2147483648.0],
        "out": np.array([1.9, -1.9, 0.0, -0.0, 2147483647.0, -2147483648.0], dtype=np.float64).astype(np.int32).tolist(),
    },
}

typecast_ref = {
    "f32_to_u32": {
        "in": [1.0, -2.0, 0.0],
        "out": np.array([1.0, -2.0, 0.0], dtype=np.float32).view(np.uint32).tolist(),
    },
    "u16_to_u8": {
        "in": [0x0102, 0x0304],
        "out": np.array([0x0102, 0x0304], dtype=np.uint16).view(np.uint8).tolist(),
    },
    "u8_to_u16": {
        "in": [2, 1, 4, 3],
        "out": np.array([2, 1, 4, 3], dtype=np.uint8).view(np.uint16).tolist(),
    },
    "f64_to_u32": {
        "in": [1.0, -2.5],
        "out": np.array([1.0, -2.5], dtype=np.float64).view(np.uint32).tolist(),
    },
    "f16_to_u16": {
        "in": [1.0, -2.0, 0.5],
        "out": np.array([1.0, -2.0, 0.5], dtype=np.float16).view(np.uint16).tolist(),
    },
}

payload = {
    "numpy": np.__version__,
    "dtypes": DTYPES,
    "dtypeMeta": dtype_meta,
    "finfo": finfo_ref,
    "iinfo": iinfo_ref,
    "promoteTypes": promote_types_ref,
    "canCastSafe": can_cast_safe_ref,
    "canCastSameKind": can_cast_same_kind_ref,
    "resultTypeTriples": result_type_triples_ref,
    "commonTypeSingle": common_type_single_ref,
    "commonTypePairs": common_type_pairs_ref,
    "float16": float16_ref,
    "spacingFloat64": spacing_f64_ref,
    "spacingFloat32": spacing_f32_ref,
    "spacingFloat16": spacing_f16_ref,
    "astypeWrap": astype_wrap_ref,
    "typecast": typecast_ref,
}

out_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dtype-1707-numpy-ref.json")
with open(out_path, "w", encoding="utf-8") as f:
    json.dump(payload, f, indent=2)
    f.write("\n")
print(f"Wrote {out_path} (NumPy {np.__version__})")
