% Reference values for issue #1666 (control: estimation, reduction, discretisation).
%
% Engine: GNU Octave with the control and signal packages; versions are written to the file.
% Run from the repository root:
%   octave-cli functions/tests/control/parity-1666/gen-control-1666-ref.m
1;
pkg load control
pkg load signal
warning ('off', 'all');

function out = resp (sys, s)
  % Transfer matrix at the points s: out.re(k,:) and out.im(k,:) are column-major channels.
  [a, b, c, d, e] = dssdata (sys, []);
  if (isempty (e)) e = eye (rows (a)); end
  re = []; im = [];
  for k = 1:numel (s)
    if (isempty (a)) H = d; else H = d + c * ((s(k)*e - a) \ b); end
    re = [re; real(H(:)).']; im = [im; imag(H(:)).'];
  end
  out.re = re; out.im = im;
end
function out = cz (z)
  z = z(:); [~, i] = sortrows (round ([real(z), imag(z)] * 1e8)); z = z(i);
  out.re = real (z).'; out.im = imag (z).';
end
function out = mats (sys)
  [a, b, c, d] = ssdata (sys); out.a = a; out.b = b; out.c = c; out.d = d;
end

s = [0.1i, 1i, 3i, 0.5+2i];          % sample points, continuous time
z = exp (1i * [0.05, 0.4, 1.3, 2.9]);  % sample points, discrete time
R.versions.octave = OCTAVE_VERSION;
R.versions.control = ver ('control').Version;
R.versions.signal = ver ('signal').Version;
R.s.re = real (s); R.s.im = imag (s); R.z.re = real (z); R.z.im = imag (z);

% Plants ---------------------------------------------------------------------------------
M.a = [-1 0.5 0 0.2; -0.3 -2 1 0; 0 -1 -0.5 0.4; 0.1 0 -0.6 -3];
M.b = [1 0; 0 1; 0.5 -1; 0 2]; M.c = [1 0 0 1; 0 1 -1 0]; M.d = [0 0; 0.1 0];
MD.a = [0.5 0.2 0 0.1; -0.1 0.3 0.4 0; 0 -0.3 0.6 0.1; 0.2 0 -0.2 0.45];
MD.b = M.b; MD.c = M.c; MD.d = M.d; MD.dt = 0.1;
W.a = [1 2 0; 0 -1 1; 0 0 -3]; W.b = [0; 1; 2]; W.c = [1 0 1]; W.d = 0;   % one unstable pole
R.plants.M = M; R.plants.MD = MD; R.plants.W = W;
m = ss (M.a, M.b, M.c, M.d); md = ss (MD.a, MD.b, MD.c, MD.d, MD.dt); w = ss (W.a, W.b, W.c, W.d);
g = tf ([2 5], [1 4 6 4]); R.plants.G.num = [2 5]; R.plants.G.den = [1 4 6 4];

% Conversion -----------------------------------------------------------------------------
R.c2d.zoh = resp (c2d (m, 0.2, 'zoh'), z); R.c2d.foh = resp (c2d (m, 0.2, 'foh'), z);
R.c2d.tustin = resp (c2d (m, 0.2, 'tustin'), z);
R.c2d.prewarp = resp (c2d (m, 0.2, 'prewarp', 2), z);
R.c2d.matched = resp (c2d (g, 0.2, 'matched'), z);
R.d2c.zoh = resp (d2c (md, 'zoh'), s); R.d2c.tustin = resp (d2c (md, 'tustin'), s);
R.d2c.prewarp = resp (d2c (md, 'prewarp', 3), s);
R.d2d.zoh = resp (d2d (md, 0.25, 'zoh'), z);
R.d2d.tustin = resp (d2d (md, 0.25, 'tustin'), z);

% Block operations -----------------------------------------------------------------------
R.append = resp (append (m, w), s);
R.augstate = resp (augstate (m), s);
mg = ss ([-1 0.3; 0 -2], [1 0.2; 0 1], [0.5 0; 0.1 1], [0 0; 0 0.1]); R.lftSys2 = mats (mg);
R.lft.lower = resp (lft (m, ss (-4, 1, 0.5, 0.2)), s);
R.lft.upper = resp (lft (ss (-4, 1, 0.5, 0.2), m), s);
R.lft.star = resp (lft (m, mg, 1, 1), s);
R.xperm = mats (xperm (m, [3 1 4 2]));

% Gramians and reduction ------------------------------------------------------------------
R.gram.c = gram (m, 'c'); R.gram.o = gram (m, 'o'); R.gram.dc = gram (md, 'c'); R.gram.do = gram (md, 'o');
R.hsvd.c = hsvd (m)'; R.hsvd.d = hsvd (md)';
[P, Q] = covar (ss (M.a, M.b, M.c, zeros (2)), [2 0.5; 0.5 1]); R.covar.P = P; R.covar.Q = Q;
[P, Q] = covar (md, 3); R.covar.dP = P; R.covar.dQ = Q;
u = lyapchol (M.a, M.b); R.lyapchol = u' * u; u = dlyapchol (MD.a, MD.b); R.dlyapchol = u' * u;
E = [2 0.3 0 0; 0 1 0.2 0; 0 0 1.5 0; 0.1 0 0 1]; R.E = E;
u = lyapchol (M.a, M.b, E); R.lyapcholE = u' * u; u = dlyapchol (MD.a, MD.b, E); R.dlyapcholE = u' * u;
[sr, info] = btamodred (m, 2, 'method', 'bfsr'); R.balred.truncate = resp (sr, s);
[sr, info] = spamodred (m, 2, 'method', 'bfsr'); R.balred.matchdc = resp (sr, s);
A = [1 1 0; 0 -2 0; 1 0 3]; B = [0; 0; 1]; C = [1 1 0]; R.stair.a = A; R.stair.b = B; R.stair.c = C;
[Ab, Bb, Cb, T, k] = ctrbf (A, B, C); R.ctrbf.nc = sum (k); R.ctrbf.unc = cz (eig (Ab(sum(k)+1:3,sum(k)+1:3)));
[Ab, Bb, Cb, T, k] = obsvf (A, B, C); R.obsvf.no = sum (k); R.obsvf.uno = cz (eig (Ab(sum(k)+1:3,sum(k)+1:3)));
nm = ss (blkdiag (M.a, -5), [M.b; 0 0], [M.c, [1; 2]], M.d); mr = minreal (nm); R.minreal.order = rows (mr.a);
R.minreal.resp = resp (mr, s);
R.prescale.plant = struct ('a', [-1 1e6 0; 1e-6 -2 1e5; 0 1e-5 -3], 'b', [1; 0; 1e-5], 'c', [1 0 1e5]);
p = prescale (ss (R.prescale.plant.a, R.prescale.plant.b, R.prescale.plant.c, 0));
R.prescale.resp = resp (p, s);
% Octave sorts by modulus for complex input only.
R.dsort.in = [0.5 -0.9 1.2 0.1]; R.dsort.out = real (dsort (R.dsort.in + 1e-300i));
R.esort.in = [-3 0.5 -1 2]; R.esort.out = esort (R.esort.in);

% Riccati and Lyapunov equations -----------------------------------------------------------
Aa = [0 1; 2 -1]; Bb = [0; 1]; Qq = [3 0.5; 0.5 1]; Rr = 2; Ss = [0.2; 0.1]; Ee = [2 0.1; 0 1];
R.ric.A = Aa; R.ric.B = Bb; R.ric.Q = Qq; R.ric.R = Rr; R.ric.S = Ss; R.ric.E = Ee;
[X, L, G] = care (Aa, Bb, Qq, Rr, Ss); R.care.S.X = X; R.care.S.L = cz (L); R.care.S.K = G;
[X, L, G] = care (Aa, Bb, Qq, Rr, Ss, Ee); R.care.SE.X = X; R.care.SE.L = cz (L); R.care.SE.K = G;
[X, L, G] = dare (Aa, Bb, Qq, Rr, Ss); R.dare.S.X = X; R.dare.S.L = cz (L); R.dare.S.K = G;
[X, L, G] = dare (Aa, Bb, Qq, Rr, Ss, Ee); R.dare.SE.X = X; R.dare.SE.L = cz (L); R.dare.SE.K = G;
R.dlyap.X = dlyap (MD.a, M.b*M.b'); R.dlyap.sylv = dlyap (MD.a, [0.5 0.1; 0 -0.3], M.b);
R.dlyap.gen = dlyap (MD.a, M.b*M.b', [], E);

% Estimation ------------------------------------------------------------------------------
np = ss (M.a, [M.b, [1; 0; 1; 0]], M.c, [M.d, [0; 0]]);
[est, L, X] = kalman (np, 2, [1 0.1; 0.1 0.5], [], [], [1 2]); R.kalman.L = L; R.kalman.X = X;
R.kalman.resp = resp (est, s);
npd = ss (MD.a, [MD.b, [1; 0; 1; 0]], MD.c, [MD.d, [0; 0]], 0.1);
[est, L, X] = kalman (npd, 2, [1 0.1; 0.1 0.5], [], [], [1 2]); R.kalman.dL = L; R.kalman.dX = X;
Lg = [1 0; 0 1; 0.5 0.5; 0.2 0]; R.estim.L = Lg; R.estim.resp = resp (estim (m, Lg, 1:2, 1), s);

% Model data ------------------------------------------------------------------------------
[num, den] = tfdata (tf (m)); R.tfdata.num = num; R.tfdata.den = den;
[zz, pp, kk] = zpkdata (g, 'v'); R.zpkdata.z = cz (zz); R.zpkdata.p = cz (pp); R.zpkdata.k = kk;
R.filt = resp (filt ([1 0.5], [1 -0.7 0.12], 0.1), z);
[u, t] = gensig ('sin', 5, 12, 0.5); R.gensig.sin = u'; R.gensig.t = t';
u = gensig ('square', 5, 12, 0.5); R.gensig.square = u';
u = gensig ('pulse', 5, 12, 0.5); R.gensig.pulse = u';
th = thiran (2.7e-1, 0.1); [num, den] = tfdata (th, 'v'); R.thiran.num = num; R.thiran.den = den;
R.db2mag = db2mag ([-20 0 6]); R.mag2db = mag2db ([0.1 1 3]);
ds = dss (M.a, M.b, M.c, M.d, E); R.dss = resp (ds, s);
R.pid.full = resp (pid (2, 3, 0.5, 0.1), s); R.pid.std = resp (pidstd (2, 1.5, 0.4, 8), s);

% Frequency response ----------------------------------------------------------------------
wv = [0.1 0.7 2 9]; R.w = wv;
R.sigma.plain = sigma (m, wv);
Hw = freqresp (m, wv);   % the variants inv(H), I + H and I + inv(H)
for k = 1:4
  R.sigma.inv(:,k) = svd (inv (Hw(:,:,k))); R.sigma.one(:,k) = svd (eye (2) + Hw(:,:,k));
  R.sigma.oneInv(:,k) = svd (eye (2) + inv (Hw(:,:,k)));
end
[re, im] = nyquist (g, wv); R.nyquist.re = re(:)'; R.nyquist.im = im(:)';
[mag, pha] = nichols (g, wv); R.nichols.mag = 20*log10 (mag(:)'); R.nichols.pha = pha(:)';
[H] = freqresp (m, wv); R.freqresp.re = reshape (permute (real (H), [2 1 3]), 4, [])'; R.freqresp.im = reshape (permute (imag (H), [2 1 3]), 4, [])';
[gp, fp] = norm (ss (tf (4, [1 0.4 4])), inf); R.peak.g = gp; R.peak.f = fp;
[gp, fp] = norm (m, inf); R.peak.mg = gp; R.peak.mf = fp;
% norm (md, inf) of SLICOT misses the discrete peak, so this one is a dense grid.
f = @(w) norm (MD.d + MD.c * ((exp (1i*w*MD.dt)*eye (4) - MD.a) \ MD.b));
wg = linspace (0, pi/MD.dt, 20001); [~, i] = max (arrayfun (f, wg));
[x, v] = fminbnd (@(w) -f (w), wg(max (i-1, 1)), wg(min (i+1, end)), optimset ('TolX', 1e-10)); R.peak.dg = -v; R.peak.df = x;
% Invariant zeros of a system with a decoupling zero and a transmission zero.
Z.a = [-1 1 0; 0 -2 1; 0 0 -3]; Z.b = [1 0; 0 1; 1 1]; Z.c = [1 0 1; 0 1 0]; Z.d = [0 0; 0 1];
R.tzero.plant = Z; zz = zero (ss (Z.a, Z.b, Z.c, Z.d), 'invariant'); R.tzero.z = cz (zz); 
R.tzero.rank = rank (Z.d + Z.c * ((1.234*eye (3) - Z.a) \ Z.b));

fid = fopen (fullfile (fileparts (mfilename ('fullpath')), 'control-1666-octave.json'), 'w');
fprintf (fid, '%s\n', jsonencode (R, 'PrettyPrint', true)); fclose (fid);
