"""The expression language of the #1622 oracle: MathTS expression text on top of mpmath."""

import re

import mpmath as mp

INF = mp.inf


def _step(at_zero):
    return lambda x: mp.mpf(0) if mp.re(x) < 0 else (mp.mpf(1) if mp.re(x) > 0 else at_zero)


def _rect(a, b, x):
    return mp.mpf(1) if a < x < b else (mp.mpf(1) / 2 if x in (a, b) else mp.mpf(0))


def _tri(a, b, c, x):
    if not a < x < c:
        return mp.mpf(0)
    return (x - a) / (b - a) if x < b else (c - x) / (c - b)


NAMES = {
    'pi': mp.pi, 'i': mp.j, 'e': mp.e, 'exp': mp.exp, 'log': mp.log, 'sqrt': mp.sqrt, 'abs': abs,
    'sin': mp.sin, 'cos': mp.cos, 'tan': mp.tan, 'sinh': mp.sinh, 'cosh': mp.cosh, 'tanh': mp.tanh,
    'sech': mp.sech, 'csch': mp.csch, 'coth': mp.coth, 'atan': mp.atan, 'erf': mp.erf,
    'erfc': mp.erfc, 'gamma': mp.gamma, 'zeta': mp.zeta, 'sign': mp.sign,
    'heaviside': _step(mp.mpf(1) / 2), 'unitStep': _step(mp.mpf(1)),
    'rectangularPulse': _rect, 'triangularPulse': _tri,
    'besselJ': mp.besselj, 'besselK': mp.besselk, 'factorial': mp.factorial,
    'expIntegralE1': mp.e1, 'harmonicNumber': mp.harmonic, 'fibonacci': mp.fib,
    'combinations': mp.binomial, 'binomial': mp.binomial, 'polylog': mp.polylog,
    'catalan': lambda n: mp.binomial(2 * n, n) / (n + 1),
    'kroneckerDelta': lambda a, b: mp.mpf(1) if a == b else mp.mpf(0),
}


def fn(text, *variables, **parameters):
    """The function of `variables` that the text denotes."""
    exact = re.sub(r'(?<![\w.])(\d+(?:\.\d+)?)', r"mpf('\1')", text)
    code = compile(exact.replace('^', '**'), text, 'eval')
    scope = {'mpf': mp.mpf, **NAMES, **{k: mp.mpf(v) for k, v in parameters.items()}}
    return lambda *xs: eval(code, scope, dict(zip(variables, xs)))


def pair(v):
    """A value as [re, im] in double precision."""
    v = mp.mpmathify(v)
    return [float(mp.re(v)), float(mp.im(v))]


def close(a, b, tol=mp.mpf(10) ** -12):
    return abs(a - b) <= tol * max(1, abs(b))
