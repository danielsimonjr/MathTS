#!/usr/bin/env python3
"""
Generate pinned reference fixtures for GitHub issue #1682 (STAT-3: Random Generator API & samplers).

Records exact NumPy 2.5.5 bit-generator & Generator outputs, MATLAB/MT19937ar & MRG32k3a
reference streams, and exact SciPy 1.18.1 theoretical moments / circular statistics into
`statistics/tests/random-gen-1682-ref.json`.
"""
import json
import math
from pathlib import Path
import numpy as np
import scipy
from scipy import special, stats
from numpy.random import (
    SeedSequence,
    PCG64,
    PCG64DXSM,
    MT19937,
    Philox,
    SFC64,
    Generator,
    RandomState,
    default_rng,
)


def mrg32k3a_ref():
    """Exact L'Ecuyer (1999) MRG32k3a with default seed [12345]*6 and substream 2 (2^76 jump)."""
    m1 = 4294967087
    m2 = 4294944443
    norm = 1.0 / 4294967088.0

    def step(s1, s2):
        p1 = (1403580 * s1[1] - 810728 * s1[0]) % m1
        p2 = (527612 * s2[2] - 1370589 * s2[0]) % m2
        s1 = [s1[1], s1[2], p1]
        s2 = [s2[1], s2[2], p2]
        z = p1 - p2
        if z <= 0:
            z += m1
        return s1, s2, z * norm

    s1 = [12345, 12345, 12345]
    s2 = [12345, 12345, 12345]
    draws = []
    for _ in range(6):
        s1, s2, u = step(s1, s2)
        draws.append(u)

    # Substream 2 via A1p76, A2p76
    a1p76 = [
        [82758667, 1871391091, 4127413238],
        [3672831523, 69195019, 1871391091],
        [3672091415, 3528743235, 69195019],
    ]
    a2p76 = [
        [1511326704, 3759209742, 1610795712],
        [4292754251, 1511326704, 3889917532],
        [3859662829, 4292754251, 3708466080],
    ]

    def mv(mat, vec, mod):
        return [sum(mat[i][j] * vec[j] for j in range(3)) % mod for i in range(3)]

    j1 = mv(a1p76, [12345, 12345, 12345], m1)
    j2 = mv(a2p76, [12345, 12345, 12345], m2)
    sub2 = []
    for _ in range(4):
        j1, j2, u = step(j1, j2)
        sub2.append(u)
    return {"default6": draws, "substream2_4": sub2}


def main():
    ss0 = SeedSequence(0)
    ss0_children = ss0.spawn(3)

    pcg0 = PCG64(0)
    pcg0_adv = PCG64(0)
    pcg0_adv.advance(5)
    pcg0_j1 = PCG64(0).jumped(1)
    pcg0_j2 = PCG64(0).jumped(2)
    pcg0_sp = PCG64(0).spawn(2)

    dx0 = PCG64DXSM(0)
    dx0_adv = PCG64DXSM(0)
    dx0_adv.advance(5)
    dx0_j1 = PCG64DXSM(0).jumped(1)
    dx0_j2 = PCG64DXSM(0).jumped(2)
    dx0_sp = PCG64DXSM(0).spawn(2)

    mt0 = MT19937(0)
    mt0_j1 = MT19937(0).jumped(1)
    mt0_sp = MT19937(0).spawn(2)

    ph0 = Philox(0)
    ph0_adv = Philox(0)
    ph0_adv.advance(3)
    ph0_j1 = Philox(0).jumped(1)
    ph0_sp = Philox(0).spawn(2)
    ph_custom = Philox(key=12345, counter=7)

    sf0 = SFC64(0)
    sf0_sp = SFC64(0).spawn(2)

    # Shuffles & permutations
    g_shuf = default_rng(0)
    arr_shuf = list(range(10))
    g_shuf.shuffle(arr_shuf)

    g_shuf2 = default_rng(0)
    mat_shuf0 = np.arange(12).reshape(4, 3)
    g_shuf2.shuffle(mat_shuf0, axis=0)

    g_shuf3 = default_rng(0)
    mat_shuf1 = np.arange(12).reshape(3, 4)
    g_shuf3.shuffle(mat_shuf1, axis=1)

    m_perm = np.arange(12).reshape(3, 4)

    # MATLAB twister seed=0 (5489) column-major 2x3
    rs_def = RandomState(5489)
    matlab_def6 = rs_def.rand(6).tolist()
    matlab_2x3 = [
        [matlab_def6[0], matlab_def6[2], matlab_def6[4]],
        [matlab_def6[1], matlab_def6[3], matlab_def6[5]],
    ]

    # Theoretical moments from SciPy 1.18.1
    moments = {
        "normal_3_2": {"mean": 3.0, "var": 4.0},
        "uniform_m2_5": {"mean": float(stats.uniform.mean(-2, 7)), "var": float(stats.uniform.var(-2, 7))},
        "beta_2_5": {"mean": float(stats.beta.mean(2, 5)), "var": float(stats.beta.var(2, 5))},
        "beta_0p5_0p5": {"mean": float(stats.beta.mean(0.5, 0.5)), "var": float(stats.beta.var(0.5, 0.5))},
        "binomial_20_0p3": {"mean": float(stats.binom.mean(20, 0.3)), "var": float(stats.binom.var(20, 0.3))},
        "binomial_1000_0p4": {"mean": float(stats.binom.mean(1000, 0.4)), "var": float(stats.binom.var(1000, 0.4))},
        "chisquare_2p5": {"mean": float(stats.chi2.mean(2.5)), "var": float(stats.chi2.var(2.5))},
        "exponential_scale3": {"mean": float(stats.expon.mean(scale=3.0)), "var": float(stats.expon.var(scale=3.0))},
        "gamma_2p5_scale4": {"mean": float(stats.gamma.mean(2.5, scale=4.0)), "var": float(stats.gamma.var(2.5, scale=4.0))},
        "gamma_0p5_scale2": {"mean": float(stats.gamma.mean(0.5, scale=2.0)), "var": float(stats.gamma.var(0.5, scale=2.0))},
        "lognormal_0p2_0p5": {
            "mean": float(stats.lognorm.mean(0.5, scale=math.exp(0.2))),
            "var": float(stats.lognorm.var(0.5, scale=math.exp(0.2))),
        },
        "poisson_3p5": {"mean": float(stats.poisson.mean(3.5)), "var": float(stats.poisson.var(3.5))},
        "poisson_150": {"mean": float(stats.poisson.mean(150.0)), "var": float(stats.poisson.var(150.0))},
        "standard_t_6": {"mean": float(stats.t.mean(6)), "var": float(stats.t.var(6))},
        "f_5_12": {"mean": float(stats.f.mean(5, 12)), "var": float(stats.f.var(5, 12))},
        "geometric_0p6": {"mean": float(stats.geom.mean(0.6)), "var": float(stats.geom.var(0.6))},
        "geometric_0p15": {"mean": float(stats.geom.mean(0.15)), "var": float(stats.geom.var(0.15))},
        "gumbel_1_2": {"mean": float(stats.gumbel_r.mean(loc=1, scale=2)), "var": float(stats.gumbel_r.var(loc=1, scale=2))},
        "hypergeom_small": {
            "mean": float(stats.hypergeom.mean(20, 7, 5)),
            "var": float(stats.hypergeom.var(20, 7, 5)),
        },
        "hypergeom_large": {
            "mean": float(stats.hypergeom.mean(200, 80, 50)),
            "var": float(stats.hypergeom.var(200, 80, 50)),
        },
        "laplace_1_2": {"mean": float(stats.laplace.mean(loc=1, scale=2)), "var": float(stats.laplace.var(loc=1, scale=2))},
        "logistic_1_2": {"mean": float(stats.logistic.mean(loc=1, scale=2)), "var": float(stats.logistic.var(loc=1, scale=2))},
        "logseries_0p7": {"mean": float(stats.logser.mean(0.7)), "var": float(stats.logser.var(0.7))},
        "nbinom_3p5_0p4": {"mean": float(stats.nbinom.mean(3.5, 0.4)), "var": float(stats.nbinom.var(3.5, 0.4))},
        "ncx2_4_3": {"mean": float(stats.ncx2.mean(4, 3)), "var": float(stats.ncx2.var(4, 3))},
        "ncx2_0p5_2": {"mean": float(stats.ncx2.mean(0.5, 2)), "var": float(stats.ncx2.var(0.5, 2))},
        "ncf_5_12_3": {"mean": float(stats.ncf.mean(5, 12, 3)), "var": float(stats.ncf.var(5, 12, 3))},
        "pareto_lomax_3": {"mean": float(stats.lomax.mean(3)), "var": float(stats.lomax.var(3))},
        "power_3": {"mean": float(stats.powerlaw.mean(3)), "var": float(stats.powerlaw.var(3))},
        "rayleigh_2": {"mean": float(stats.rayleigh.mean(scale=2)), "var": float(stats.rayleigh.var(scale=2))},
        "triangular_1_2_5": {
            "mean": float(stats.triang.mean(0.25, loc=1, scale=4)),
            "var": float(stats.triang.var(0.25, loc=1, scale=4)),
        },
        "vonmises_0p5_3": {
            "mu": 0.5,
            "kappa": 3.0,
            "resultantLength": float(special.i1(3.0) / special.i0(3.0)),
        },
        "wald_2_3": {
            "mean": 2.0,
            "var": 2.0**3 / 3.0,
        },
        "weibull_2": {
            "mean": float(stats.weibull_min.mean(2)),
            "var": float(stats.weibull_min.var(2)),
        },
        "zipf_3p5": {
            "mean": float(stats.zipf.mean(3.5)),
            "var": float(stats.zipf.var(3.5)),
        },
    }

    payload = {
        "meta": {
            "numpy": np.__version__,
            "scipy": scipy.__version__,
            "issue": 1682,
            "batch": "STAT-3",
        },
        "seedSequence": {
            "s0_pool": ss0.pool.tolist(),
            "s0_u32_8": ss0.generate_state(8, dtype=np.uint32).tolist(),
            "s0_u64_4": [str(int(x)) for x in ss0.generate_state(4, dtype=np.uint64)],
            "s0_spawn3": [
                {
                    "spawnKey": list(c.spawn_key),
                    "u32_4": c.generate_state(4, dtype=np.uint32).tolist(),
                }
                for c in ss0_children
            ],
            "s42_u32_4": SeedSequence(42).generate_state(4).tolist(),
            "sBig_u32_4": SeedSequence(2**64 + 7).generate_state(4).tolist(),
            "sArr123_u32_4": SeedSequence([1, 2, 3]).generate_state(4).tolist(),
            "sArr01_u32_4": SeedSequence([0, 1]).generate_state(4).tolist(),
            "sArrBig_u32_4": SeedSequence([1, 2**40 + 5]).generate_state(4).tolist(),
            "s42_sk12_u32_4": SeedSequence(42, spawn_key=(1, 2)).generate_state(4).tolist(),
            "s42_pool8_u32_4": SeedSequence(42, pool_size=8).generate_state(4).tolist(),
        },
        "bitGenerators": {
            "pcg64": {
                "seed0_init_state": str(PCG64(0).state["state"]["state"]),
                "seed0_init_inc": str(PCG64(0).state["state"]["inc"]),
                "seed0_raw10": [str(int(pcg0.random_raw())) for _ in range(10)],
                "seed0_adv5_raw3": [str(int(pcg0_adv.random_raw())) for _ in range(3)],
                "seed0_j1_raw3": [str(int(pcg0_j1.random_raw())) for _ in range(3)],
                "seed0_j2_raw3": [str(int(pcg0_j2.random_raw())) for _ in range(3)],
                "seed0_spawn2_raw3": [[str(int(c.random_raw())) for _ in range(3)] for c in pcg0_sp],
                "seed42_raw5": [str(int(x)) for x in PCG64(42).random_raw(5)],
            },
            "pcg64dxsm": {
                "seed0_init_state": str(PCG64DXSM(0).state["state"]["state"]),
                "seed0_init_inc": str(PCG64DXSM(0).state["state"]["inc"]),
                "seed0_raw10": [str(int(dx0.random_raw())) for _ in range(10)],
                "seed0_adv5_raw3": [str(int(dx0_adv.random_raw())) for _ in range(3)],
                "seed0_j1_raw3": [str(int(dx0_j1.random_raw())) for _ in range(3)],
                "seed0_j2_raw3": [str(int(dx0_j2.random_raw())) for _ in range(3)],
                "seed0_spawn2_raw3": [[str(int(c.random_raw())) for _ in range(3)] for c in dx0_sp],
                "seed42_raw5": [str(int(x)) for x in PCG64DXSM(42).random_raw(5)],
            },
            "mt19937": {
                "seed0_raw10": [int(mt0.random_raw()) for _ in range(10)],
                "seed0_random5": Generator(MT19937(0)).random(5).tolist(),
                "seed0_j1_raw5": [int(mt0_j1.random_raw()) for _ in range(5)],
                "seed0_spawn2_raw3": [[int(c.random_raw()) for _ in range(3)] for c in mt0_sp],
                "seed42_raw5": [int(x) for x in MT19937(42).random_raw(5)],
            },
            "philox": {
                "seed0_raw10": [str(int(ph0.random_raw())) for _ in range(10)],
                "seed0_adv3_raw4": [str(int(ph0_adv.random_raw())) for _ in range(4)],
                "seed0_j1_raw4": [str(int(ph0_j1.random_raw())) for _ in range(4)],
                "seed0_spawn2_raw3": [[str(int(c.random_raw())) for _ in range(3)] for c in ph0_sp],
                "custom_raw4": [str(int(ph_custom.random_raw())) for _ in range(4)],
                "seed42_raw5": [str(int(x)) for x in Philox(42).random_raw(5)],
            },
            "sfc64": {
                "seed0_raw10": [str(int(sf0.random_raw())) for _ in range(10)],
                "seed0_spawn2_raw3": [[str(int(c.random_raw())) for _ in range(3)] for c in sf0_sp],
                "seed42_raw5": [str(int(x)) for x in SFC64(42).random_raw(5)],
            },
        },
        "generatorCore": {
            "random_f64_10": default_rng(0).random(10).tolist(),
            "random_f32_8": [float(x) for x in default_rng(0).random(8, dtype=np.float32)],
            "bytes_17": list(default_rng(0).bytes(17)),
            "integers_0_10_6": default_rng(0).integers(0, 10, 6).tolist(),
            "integers_0_10_6_endpoint": default_rng(0).integers(0, 10, 6, endpoint=True).tolist(),
            "integers_neg_6": default_rng(0).integers(-50, 50, 6).tolist(),
            "integers_large64_4": [str(int(x)) for x in default_rng(0).integers(0, 10**15, 4, dtype=np.int64)],
            "integers_int8_8": default_rng(0).integers(-10, 10, 8, dtype=np.int8).tolist(),
            "integers_uint8_8": default_rng(0).integers(0, 20, 8, dtype=np.uint8).tolist(),
            "integers_int16_6": default_rng(0).integers(-100, 100, 6, dtype=np.int16).tolist(),
            "integers_uint16_6": default_rng(0).integers(0, 1000, 6, dtype=np.uint16).tolist(),
            "integers_int32_6": default_rng(0).integers(0, 10, 6, dtype=np.int32).tolist(),
            "integers_uint32_6": default_rng(0).integers(0, 10, 6, dtype=np.uint32).tolist(),
            "integers_bool_10": default_rng(0).integers(0, 2, 10, dtype=np.bool_).tolist(),
            "shuffle_10": arr_shuf,
            "shuffle_2d_axis0": mat_shuf0.tolist(),
            "shuffle_2d_axis1": mat_shuf1.tolist(),
            "permutation_10": default_rng(0).permutation(10).tolist(),
            "permuted_axis1": default_rng(0).permuted(m_perm, axis=1).tolist(),
            "permuted_axis0": default_rng(0).permuted(m_perm, axis=0).tolist(),
            "standard_normal_10": default_rng(0).standard_normal(10).tolist(),
            "standard_exponential_10": default_rng(0).standard_exponential(10).tolist(),
            "spawn3_random5": [c.random(5).tolist() for c in default_rng(0).spawn(3)],
        },
        "matlab": {
            "twister_default_6": matlab_def6,
            "twister_default_2x3": matlab_2x3,
            "twister_seed1_5": RandomState(1).rand(5).tolist(),
            "mrg32k3a": mrg32k3a_ref(),
        },
        "moments": moments,
    }

    out_path = Path(__file__).resolve().parent / "random-gen-1682-ref.json"
    out_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out_path} ({out_path.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
