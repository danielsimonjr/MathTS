"""Reference values of the symbolic integral transforms (#1622).

Each case names a MathTS function and its arguments. The expected values come from the integral
that defines the transform, computed by mpmath quadrature at sample points, or from the inverse
integral. A case with `given` is a table pair: the script first checks that the forward integral of
the given function is the image, and then samples the given function.

    python transforms-1622-ref.py   # writes transforms-1622-ref.json
"""

import json
import os
import platform

import mpmath as mp
import sympy as sp

from oracle_names import INF, close, fn, pair

mp.mp.dps = 30
P = {'a': 0.7, 'b': 1.3}
CASES = []


def case(name, args, samples, engine):
    CASES.append({'fn': name, 'args': args, 'engine': engine, 'samples': samples})


def integral(f, points):
    return mp.quad(f, points, maxdegree=9)


# --- Laplace -------------------------------------------------------------------------------------
LAPLACE = [
    ('1', []), ('t^3', []), ('t*sin(t)', []), ('sinh(t)/2', []), ('sqrt(t)', []), ('1/sqrt(t)', []),
    ('t^2*exp(-a*t)*cos(b*t)', []), ('heaviside(t-2)*(t-2)', [2]), ('heaviside(t-a)*t^2', [P['a']]),
    ('sin(t)/t', []), ('(1-exp(-t))/t', []), ('(cos(a*t)-cos(b*t))/t', []), ('log(t)', []),
    ('t*log(t)', []), ('besselJ(0,a*t)', []), ('t*besselJ(1,t)', []), ('exp(-t^2)', []),
    ('rectangularPulse(1,2,t)', [1, 2]), ('triangularPulse(0,1,3,t)', [1, 3]), ('sin(t)^2', []),
    ('erf(sqrt(t))', []), ('(exp(-a*t)-exp(-b*t))/t', []), ('cosh(t)*sin(t)', []),
]


def drop_zero(f):
    return lambda t: f(t) if t != 0 else mp.mpf(0)


for text, breaks in LAPLACE:
    f = drop_zero(fn(text, 't', **P))
    samples = []
    for s in (1.75, 3.25):
        value = integral(lambda t: f(t) * mp.exp(-mp.mpf(s) * t), [0, *breaks, 4, 12, 40, INF])
        samples.append({'at': {'s': s, **P}, 'value': pair(value)})
    case('LaplaceTransform', [text, 't', 's'], samples, 'mpmath.quad')



def invert(F, t):
    """The Bromwich integral on the parabola `s = m (i u + 1)^2`, which encloses the poles."""
    m = mp.mpf(4)

    def along(u):
        s = m * (1j * u + 1) ** 2
        return mp.exp(s * t) * F(s) * 2 * m * (1j * u + 1)

    return integral(along, [-12, -6, -3, -1, 0, 1, 3, 6, 12]) / (2 * mp.pi)


INVERSE_LAPLACE = [
    '1/s^3', '1/(s^2+1)^2', '1/(s^2+a^2)', 's/(s^2+a^2)^2', '1/((s+a)*(s+b))', '(s+3)/(s^2+2*s+5)',
    '1/(s^4+1)', '1/(s^3+1)', '1/sqrt(s)', '1/sqrt(s+3)', '1/sqrt(s^2+a^2)', 'exp(-a*sqrt(s))',
    'exp(-a*sqrt(s))/s', 'exp(-1/s)/s', 'log((s+1)/(s+2))', '1/(s*(s+1)^3)', 's^(-5/2)', 'log(s)/s',
    '1/(sqrt(s)*(s+1))',
]
for text in INVERSE_LAPLACE:
    # The branch cuts of the split roots stay on the left of the contour.
    F = fn(text.replace('sqrt(s^2+a^2)', '(sqrt(s+i*a)*sqrt(s-i*a))'), 's', **P)
    samples = []
    for t in (0.625, 2.5):
        value = invert(F, mp.mpf(t))
        samples.append({'at': {'t': t, **P}, 'value': pair(mp.re(value))})
    case('InverseLaplaceTransform', [text, 's', 't'], samples, 'mpmath.quad')

# Delays: SymPy's own inverse transform, evaluated at both sides of each step.
s_, t_ = sp.symbols('s t', positive=True)
for text in ['exp(-2*s)/s', 'exp(-s)/(s+1)^2', '(1-exp(-s))/s^2', 'exp(-2*s)/(s^2+1)']:
    result = sp.inverse_laplace_transform(sp.sympify(text, locals={'s': s_}), s_, t_)
    samples = [
        {'at': {'t': t}, 'value': [float(result.subs(t_, sp.Rational(t)).evalf(25)), 0]}
        for t in (0.5, 1.5, 2.75)
    ]
    case('InverseLaplaceTransform', [text, 's', 't'], samples, 'sympy.inverse_laplace_transform')

BILATERAL = ['exp(-abs(t))', 'exp(-t^2)', 't*exp(-abs(t))', 't*exp(-a*t^2+t)', 'triangularPulse(-1,0,1,t)',
             'exp(-a*t)*heaviside(t)+exp(b*t)*heaviside(-t)']
for text in BILATERAL:
    f = fn(text, 't', **P)
    samples = []
    for s in (0.25, -0.375):
        value = integral(lambda t: f(t) * mp.exp(-mp.mpf(s) * t), [-INF, -8, -1, 0, 1, 8, INF])
        samples.append({'at': {'s': s, **P}, 'value': pair(value)})
    case('BilateralLaplaceTransform', [text, 't', 's'], samples, 'mpmath.quad')

INVERSE_BILATERAL = [
    ('1/(1-s^2)', None, 'exp(-abs(t))/2', 0.25),
    ('exp(s^2/4)', None, 'exp(-t^2)/sqrt(pi)', 0.25),
    ('1/(s-2)', None, '-exp(2*t)*heaviside(-t)', 0.25),
    ('1/(s+1)', [-float('inf'), -1], '-exp(-t)*heaviside(-t)', -2.5),
    ('exp(-2*s)/(s+3)', None, 'exp(-3*(t-2))*heaviside(t-2)', 0.25),
]
for text, region, given, s in INVERSE_BILATERAL:
    f, F = fn(given, 't'), fn(text, 's')
    assert close(integral(lambda t: f(t) * mp.exp(-mp.mpf(s) * t), [-INF, -5, 0, 2, 5, INF]), F(mp.mpf(s)))
    args = [text, 's', 't'] + ([{'region': ['-Infinity' if v == -float('inf') else v for v in region]}] if region else [])
    case('InverseBilateralLaplaceTransform', args,
         [{'at': {'t': t}, 'value': pair(f(mp.mpf(t)))} for t in (-1.25, 0.5, 2.75)], 'mpmath.quad')

# --- Fourier -------------------------------------------------------------------------------------
FOURIER = [
    ('exp(-t^2)', []), ('t*exp(-a*t^2)', []), ('exp(-a*abs(t))', []), ('exp(-t)*heaviside(t)', []),
    ('rectangularPulse(-1/2,1/2,t)', [-0.5, 0.5]), ('triangularPulse(-1,0,1,t)', [-1, 1]),
    ('exp(-t^2+i*b*t)', []), ('t^2*exp(-abs(t))', []), ('sech(t)', []), ('exp(-abs(t-a))', [P['a']]),
    ('t*exp(-t)*heaviside(t)', []), ('exp(-(t-1)^2)*cos(3*t)', []),
]
ROOT = 1 / mp.sqrt(2 * mp.pi)
for text, breaks in FOURIER:
    f = fn(text, 't', **P)
    points = [-INF, -10, -3, *sorted([0, *breaks]), 3, 10, INF]
    for name, c, sign in (('FourierTransform', ROOT, 1), ('symbolicFourier', 1, -1),
                          ('InverseFourierTransform', ROOT, -1)):
        samples = []
        for w in (0.375, -1.625):
            value = c * integral(lambda t: f(t) * mp.expj(sign * mp.mpf(w) * t), points)
            samples.append({'at': {'w': w, **P}, 'value': pair(value)})
        case(name, [text, 't', 'w'], samples, 'mpmath.quad')


def half_line(f, w, kind):
    trig = mp.cos if kind == 'cos' else mp.sin
    return mp.quadosc(lambda t: f(t) * trig(w * t), [0, INF], omega=w)


# Rational functions decay slowly, so the oscillation needs its own quadrature rule.
for text, parity in [('1/(t^2+1)', 'cos'), ('1/(t^2+1)^2', 'cos'), ('t/(t^2+a^2)', 'sin'), ('sin(t)/t', None)]:
    f = drop_zero(fn(text, 't', **P)) if parity else None
    samples = []
    for w in (0.375, -1.625):
        if parity is None:
            value = mp.pi if abs(w) < 1 else mp.mpf(0)
        else:
            half = half_line(f, mp.mpf(abs(w)), parity)
            value = 2 * half if parity == 'cos' else -2j * half * mp.sign(w)
        samples.append({'at': {'w': w, **P}, 'value': pair(value)})
    case('symbolicFourier', [text, 't', 'w'], samples, 'mpmath.quadosc')

IFOURIER = [('exp(-w^2)', []), ('exp(-abs(w))', []), ('1/(1+w^2)', None), ('rectangularPulse(-1,1,w)', [-1, 1])]
for text, breaks in IFOURIER:
    F = fn(text, 'w', **P)
    samples = []
    for t in (0.375, -1.625):
        if breaks is None:
            value = half_line(F, mp.mpf(abs(t)), 'cos') / mp.pi
        else:
            value = integral(lambda w: F(w) * mp.expj(w * mp.mpf(t)), [-INF, -10, *sorted([0, *breaks]), 10, INF]) / (2 * mp.pi)
        samples.append({'at': {'t': t, **P}, 'value': pair(value)})
    case('ifourier', [text, 'w', 't'], samples, 'mpmath.quad')

COS = ['exp(-a*t)', 'exp(-t^2)', 'rectangularPulse(0,1,t)', 't*exp(-t)', '1/(t^2+a^2)', '1/sqrt(t)', 't^(-1/3)']
SIN = ['exp(-a*t)', 't*exp(-t^2)', 'rectangularPulse(0,1,t)', 't*exp(-t)', 't/(t^2+a^2)', '1/sqrt(t)', 'exp(-t)/t']
for kind, texts in (('cos', COS), ('sin', SIN)):
    trig = mp.cos if kind == 'cos' else mp.sin
    for text in texts:
        f = drop_zero(fn(text, 't', **P))
        samples = []
        for w in (0.625, 2.25):
            if 'exp' in text or 'Pulse' in text:
                value = integral(lambda t: f(t) * trig(mp.mpf(w) * t), [0, 1, 5, 20, INF])
            elif text in ('1/sqrt(t)', 't^(-1/3)'):
                p = mp.mpf(1) / 2 if text == '1/sqrt(t)' else mp.mpf(2) / 3
                value = mp.gamma(p) * trig(p * mp.pi / 2) / mp.mpf(w) ** p  # DLMF 5.9.6, 5.9.7
            else:
                value = half_line(f, mp.mpf(w), kind)
            samples.append({'at': {'w': w, **P}, 'value': pair(mp.sqrt(2 / mp.pi) * value)})
        title = kind.capitalize()
        case(f'Fourier{title}Transform', [text, 't', 'w'], samples, 'mpmath.quad')
        case(f'InverseFourier{title}Transform', [text, 't', 'w'], samples, 'mpmath.quad')

# --- Hilbert: (1/pi) PV integral f(t)/(x - t) dt = (1/pi) integral over u > 0 of (f(x-u)-f(x+u))/u ---
HILBERT = [
    ('exp(-t^2)', []), ('t*exp(-t^2)', []), ('1/(t^2+1)', []), ('t/(t^2+a^2)', []), ('1/(t^2+1)^2', []),
    ('rectangularPulse(-1,1,t)', [-1, 1]), ('triangularPulse(-1,0,1,t)', [-1, 0, 1]),
]
for text, corners in HILBERT:
    f = fn(text, 't', **P)
    samples = []
    for x in (0.375, 1.75):
        X = mp.mpf(x)
        cuts = sorted({abs(X - c) for c in corners})
        value = integral(lambda u: (f(X - u) - f(X + u)) / u, [0, *cuts, 5, 50, INF]) / mp.pi
        samples.append({'at': {'x': x, **P}, 'value': pair(value)})
    case('htrans', [text, 't', 'x'], samples, 'mpmath.quad')
    # The inverse has the other sign.
    for name in ('ihtrans', 'InverseHilbertTransform'):
        case(name, [text, 't', 'x'],
             [{'at': s['at'], 'value': [-v for v in s['value']]} for s in samples], 'mpmath.quad')

# --- Mellin --------------------------------------------------------------------------------------
MELLIN = [
    ('exp(-x)', 1.25), ('exp(-a*x^2)', 1.25), ('x^2*heaviside(1-x)', 1.25), ('1/(1+x)', 0.375),
    ('1/(1+x)^2', 1.25), ('log(1+x)', -0.375), ('besselK(1,x)', 2.25), ('1/(exp(x)-1)', 2.25),
    ('1/(exp(x)+1)', 1.25), ('exp(-x)*log(x)', 1.25), ('(1-x)^2*heaviside(1-x)', 1.25),
    ('erfc(x)', 1.25), ('atan(x)', -0.375), ('expIntegralE1(x)', 1.25),
]
for text, s in MELLIN:
    f = fn(text, 'x', **P)
    value = integral(lambda x: f(x) * x ** (mp.mpf(s) - 1) if x > 0 else mp.mpf(0), [0, 1, 5, 20, INF])
    case('MellinTransform', [text, 'x', 's'], [{'at': {'s': s, **P}, 'value': pair(value)}], 'mpmath.quad')

INVERSE_MELLIN = [
    ('gamma(s)', 1), ('gamma(s+2)', 1), ('3^(-s)*gamma(s)', 1), ('gamma(s)*gamma(1-s)', 0.5),
    ('pi/sin(pi*s)', 0.5), ('gamma(s/2)', 1), ('s*gamma(s)', 1), ('gamma(s)*zeta(s)', 2),
]
for text, c in INVERSE_MELLIN:
    F = fn(text, 's', **P)
    samples = []
    for x in (0.5, 1.75):
        g = lambda y: F(mp.mpc(c, y)) * mp.mpf(x) ** -mp.mpc(c, y)
        value = integral(g, [-80, -30, -10, -3, 0, 3, 10, 30, 80]) / (2 * mp.pi)
        samples.append({'at': {'x': x, **P}, 'value': pair(mp.re(value))})
    case('InverseMellinTransform', [text, 's', 'x'], samples, 'mpmath.quad')
for text, region, given, s in [('1/(s+1)', None, 'x*heaviside(1-x)', 0.5),
                               ('1/s', ['-Infinity', 0], '-heaviside(x-1)', -0.5),
                               ('1/(s+1)^2', None, '-x*log(x)*heaviside(1-x)', 0.5)]:
    f, F = fn(given, 'x'), fn(text, 's')
    assert close(integral(lambda x: f(x) * x ** (mp.mpf(s) - 1) if x > 0 else mp.mpf(0), [0, 1, 20, INF]), F(mp.mpf(s)))
    case('InverseMellinTransform', [text, 's', 'x'] + ([{'region': region}] if region else []),
         [{'at': {'x': x}, 'value': pair(f(mp.mpf(x)))} for x in (0.5, 1.75)], 'mpmath.quad')

for f_text, g_text in [('x^2*exp(-x)', 'x^3*exp(-x)'), ('heaviside(1-x)', 'x*heaviside(1-x)'),
                       ('heaviside(1-x)', 'heaviside(x-1)/x')]:
    f, g = fn(f_text, 'x'), fn(g_text, 'x')
    samples = []
    for y in (0.5, 2.75):
        cuts = sorted({mp.mpf(y), mp.mpf(1)})
        value = integral(lambda x: f(x) * g(mp.mpf(y) / x) / x if x > 0 else mp.mpf(0), [0, *cuts, 6, 20, INF])
        samples.append({'at': {'y': y}, 'value': pair(value)})
    case('MellinConvolve', [f_text, g_text, 'x', 'y'], samples, 'mpmath.quad')

for f_text, g_text, cuts in [('exp(-x)', 'sin(x)', []), ('x', 'x^2', []), ('heaviside(x-1)', 'exp(-x)', [1]),
                             ('1/sqrt(x)', '1/sqrt(x)', []), ('exp(-a*x)', 'x*exp(-b*x)', [])]:
    f, g = fn(f_text, 'x', **P), fn(g_text, 'x', **P)
    samples = []
    for y in (0.5, 2.75):
        Y = mp.mpf(y)
        # x = y sin(u)^2 takes square-root singularities at the ends away.
        end = mp.pi / 2
        marks = [mp.asin(mp.sqrt(c / Y)) for c in cuts if c < Y]
        h = lambda u: f(Y * mp.sin(u) ** 2) * g(Y * mp.cos(u) ** 2) * 2 * Y * mp.sin(u) * mp.cos(u) if 0 < u < end else mp.mpf(0)
        samples.append({'at': {'y': y, **P}, 'value': pair(integral(h, [0, *marks, end]))})
    case('UnilateralConvolve', [f_text, g_text, 'x', 'y'], samples, 'mpmath.quad')

# --- Hankel --------------------------------------------------------------------------------------
HANKEL = [
    ('exp(-r^2)', 0, []), ('exp(-a*r)', 0, []), ('exp(-r)/r', 0, []), ('heaviside(2-r)', 0, [2]),
    ('r^2*exp(-r^2)', 0, []), ('sqrt(1-r^2)*heaviside(1-r)', 0, [1]), ('r^2*heaviside(1-r)', 0, [1]),
    ('r*exp(-r^2)', 1, []), ('r*heaviside(1-r)', 1, [1]), ('exp(-r)/r', 1, []), ('r*exp(-r)', 1, []),
    ('exp(-r^2)*r^2', 2, []),
]
for text, order, cuts in HANKEL:
    f = fn(text, 'r', **P)
    samples = []
    for s in (0.625, 2.25):
        end = cuts if cuts else [2, 10, 40, INF]
        value = integral(lambda r: f(r) * mp.besselj(order, r * mp.mpf(s)) * r if r != 0 else mp.mpf(0), [0, *end])
        samples.append({'at': {'s': s, **P}, 'value': pair(mp.re(value))})
    options = [{'order': order}] if order else []
    case('HankelTransform', [text, 'r', 's', *options], samples, 'mpmath.quad')
    case('InverseHankelTransform', [text, 'r', 's', *options], samples, 'mpmath.quad')
for text in ['1/(r^2+1)', '1/sqrt(r^2+4)', '1/(r^2+1)^2', '1/(r^2+1)^(3/2)']:
    f = fn(text, 'r')
    samples = []
    for s in (0.625, 2.25):
        zeros = lambda n: mp.besseljzero(0, n) / s
        samples.append({'at': {'s': s}, 'value': pair(mp.quadosc(lambda r: f(r) * mp.besselj(0, r * mp.mpf(s)) * r, [0, INF], zeros=zeros))})
    case('HankelTransform', [text, 'r', 's'], samples, 'mpmath.quadosc')

# --- Radon ---------------------------------------------------------------------------------------
RADON = ['exp(-x^2-y^2)', 'x*exp(-x^2-y^2)', 'x^2*exp(-x^2-y^2)', 'exp(-(x-1)^2-(y-2)^2)', '1/(1+x^2+y^2)^2',
         '1/(1+x^2+y^2)', 'x*y*exp(-x^2-y^2)', 'exp(-2*x^2-y^2)', 'heaviside(1-x^2-y^2)', '(1-x^2-y^2)*heaviside(1-x^2-y^2)']


def line_integral(f, p, phi):
    p, c, s = mp.mpf(p), mp.cos(mp.mpf(phi)), mp.sin(mp.mpf(phi))
    cuts = [-mp.sqrt(1 - p * p), mp.sqrt(1 - p * p)] if abs(p) < 1 else []
    return integral(lambda u: f(p * c - u * s, p * s + u * c), [-INF, -8, -2, *cuts, 2, 8, INF])


for text in RADON:
    f = fn(text, 'x', 'y')
    case('RadonTransform', [text, ['x', 'y'], ['p', 'phi']],
         [{'at': {'p': p, 'phi': phi}, 'value': pair(line_integral(f, p, phi))} for p, phi in ((0.375, 0.5), (-0.625, 2.25))],
         'mpmath.quad')
for text, given in [('sqrt(pi)*exp(-p^2)', 'exp(-x^2-y^2)'),
                    ('sqrt(pi)*p*cos(phi)*exp(-p^2)', 'x*exp(-x^2-y^2)'),
                    ('sqrt(pi)*exp(-(p-a*cos(phi)-b*sin(phi))^2)', 'exp(-(x-a)^2-(y-b)^2)'),
                    ('pi/(2*(1+p^2)^(3/2))', '1/(1+x^2+y^2)^2')]:
    f, g = fn(given, 'x', 'y', **P), fn(text, 'p', 'phi', **P)
    for p, phi in ((0.375, 0.5), (-0.625, 2.25)):
        assert close(line_integral(f, p, phi), g(mp.mpf(p), mp.mpf(phi)))
    case('InverseRadonTransform', [text, ['p', 'phi'], ['x', 'y']],
         [{'at': {'x': x, 'y': y, **P}, 'value': pair(f(mp.mpf(x), mp.mpf(y)))} for x, y in ((0.375, 0.5), (-0.625, 1.25))],
         'mpmath.quad')

# --- Fourier series ------------------------------------------------------------------------------
SERIES = [('t', []), ('t^2', []), ('1', []), ('exp(t)', []), ('abs(t-1)', [1]), ('heaviside(t-1)', [1]), ('t*sin(t/2)', [])]
for text, cuts in SERIES:
    f = fn(text, 't')
    for period in (None, 3):
        half = mp.pi if period is None else mp.mpf(period) / 2
        rate = mp.pi / half
        marks = [c for c in cuts if c < half]
        a = lambda n: (2 if n else 1) / half * integral(lambda t: f(t) * mp.cos(n * rate * t), [0, *marks, half])
        b = lambda n: 2 / half * integral(lambda t: f(t) * mp.sin(n * rate * t), [0, *marks, half])
        full_a = lambda n: (1 if n else mp.mpf(1) / 2) / half * integral(lambda t: f(t) * mp.cos(n * rate * t), [-half, *marks, half])
        full_b = lambda n: 1 / half * integral(lambda t: f(t) * mp.sin(n * rate * t), [-half, *marks, half])
        options = [] if period is None else [{'period': period}]
        case('FourierCosCoefficient', [text, 't', 'n', *options],
             [{'at': {'n': n}, 'value': pair(a(n))} for n in (1, 2, 5)], 'mpmath.quad')
        case('FourierCosCoefficient', [text, 't', 0, *options], [{'at': {}, 'value': pair(a(0))}], 'mpmath.quad')
        case('FourierSinCoefficient', [text, 't', 'n', *options],
             [{'at': {'n': n}, 'value': pair(b(n))} for n in (1, 2, 5)], 'mpmath.quad')
        A, B = [a(n) for n in range(4)], [b(n) for n in range(4)]
        FA, FB = [full_a(n) for n in range(4)], [full_b(n) for n in range(4)]
        x = mp.mpf(0.625)
        cos_sum = lambda c: sum(c[n] * mp.cos(n * rate * x) for n in range(4))
        sin_sum = lambda c: sum(c[n] * mp.sin(n * rate * x) for n in range(4))
        for name, value in (('FourierCosSeries', cos_sum(A)), ('FourierSinSeries', sin_sum(B)),
                            ('FourierTrigSeries', cos_sum(FA) + sin_sum(FB))):
            case(name, [text, 't', 3, *options], [{'at': {'t': 0.625}, 'value': pair(value)}], 'mpmath.quad')

out = {
    'versions': {'python': platform.python_version(), 'mpmath': mp.__version__, 'sympy': sp.__version__},
    'cases': CASES,
}
path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'transforms-1622-ref.json')
with open(path, 'w') as file:
    file.write('{\n"versions": ' + json.dumps(out['versions']) + ',\n"cases": [\n')
    file.write(',\n'.join(json.dumps(c) for c in CASES))
    file.write('\n]\n}\n')
print(len(CASES), 'cases')
