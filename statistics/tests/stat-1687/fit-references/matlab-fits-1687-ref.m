% Values of the Octave statistics package for the MATLAB fit and likelihood functions of #1687.
% Writes matlab-fits-1687-ref.json.  Run: octave --no-gui matlab-fits-1687-ref.m
% The iterative fits stop at a tolerance on the function value, so their estimates have about 8
% digits; likelihood-1687-ref.py has the same estimates to full precision.
pkg load statistics
r = struct ();
r.engines = struct ("octave", version (), "statistics", pkg ("list", "statistics"){1}.version);
life = [0.7 1.3 2.2 2.9 3.1 4.6 5.0 5.8 7.7 9.4 11.2 14.5];
cens = [0 0 1 0 0 0 1 0 0 1 0 1];
freq = [1 2 1 1 3 1 1 2 1 1 1 2];
real_x = [-3.1 -0.4 0.2 0.9 1.1 1.6 2.4 2.5 3.3 5.8];
heavy = [0.2 0.5 0.9 1.1 1.6 2.4 3.3 5.8 9.1 21.0];
shares = [0.12 0.35 0.41 0.2 0.55 0.63 0.48 0.77 0.3 0.09];
counts = [1 0 4 2 2 7 3 0 5];
r.life = life; r.cens = cens; r.freq = freq; r.real_x = real_x; r.shares = shares; r.heavy = heavy; r.counts = counts;
% evfit keeps its default options: it returns NaN for a tolerance this small.
o = struct ("Display", "off", "MaxFunEvals", 1e5, "MaxIter", 1e5, "TolX", 1e-12, ...
            "TolFun", 1e-14, "TolBnd", 1e-9);
a = 0.1;
function s = two (p, ci)
  s = struct ("hat", p, "ci", ci);
endfunction
[m, s, mci, sci] = normfit (life, a); r.exact.normfit = two ([m s], [mci sci]);
[m, s, mci, sci] = normfit (life, a, [], freq); r.exact.normfit_freq = two ([m s], [mci sci]);
[p, ci] = lognfit (life, a); r.exact.lognfit = two (p, ci);
[p, ci] = expfit (life, a); r.exact.exponentialFit = two (p, ci);
[p, ci] = expfit (life, a, cens, freq); r.exact.exponentialFit_cens = two (p, ci);
[p, ci] = raylfit (life, a); r.exact.raylfit = two (p, ci);
[p, ci] = raylfit (life, a, [], freq); r.exact.raylfit_freq = two (p, ci);
[p, ci] = poissfit (counts, a); r.exact.poissfit = two (p, ci);
[p, ci] = poissfit (counts * 9, a); r.exact.poissfit_large = two (p, ci);
[p, ci] = unifit (life, a); r.exact.unifit = two (p, ci);
[p, ci] = unifit (life, a, freq); r.exact.unifit_freq = two (p, ci);
[p, ci] = binofit ([0 3 7 10], 10, a); r.exact.binofit = two (p, ci);
[p, ci] = binofit ([3 40], [12 1000], a); r.exact.binofit_n = two (p, ci);
[p, ci] = betafit (shares, a, o); r.iterative.betafit = two (p, ci);
[p, ci] = evfit (real_x, a); r.iterative.evfit = two (p, ci);
[p, ci] = gamfit (life, a, [], [], o); r.iterative.gamfit = two (p, ci);
[p, ci] = gevfit (real_x, a, o); r.iterative.gevfit = two (p, ci);
[p, ci] = gpfit (heavy, a, o); r.iterative.gpfit = two (p, ci);
[p, ci] = nbinfit ([0 1 1 2 4 7 12 0 3 5], a, o); r.iterative.nbinfit = two (p, ci);
[p, ci] = wblfit (life, a, [], [], o); r.iterative.wblfit = two (p, ci);
function s = like (v, c)
  s = struct ("nlogL", v, "avar", c);
endfunction
[v, c] = normlike ([5 4.25], life, cens, freq); r.like.normlike = like (v, c);
[v, c] = lognlike ([1.5 0.75], life, cens, freq); r.like.lognlike = like (v, c);
[v, c] = explike (6.5, life, cens); r.like.explike = like (v, c);
[v, c] = evlike ([7.5 4.5], life, cens, freq); r.like.evlike = like (v, c);
[v, c] = wbllike ([6 1.375], life, cens, freq); r.like.wbllike = like (v, c);
% gamlike of this version stops on two or more censored values, so this one has none.
[v, c] = gamlike ([1.625 3.5], life, [], freq); r.like.gamlike = like (v, c);
[v, c] = gevlike ([0.25 3 3.5], life); r.like.gevlike = like (v, c);
[v, c] = gplike ([0.125 5], life); r.like.gplike = like (v, c);
[v, c] = betalike ([2 3.5], shares); r.like.betalike = like (v, c);
fid = fopen (fullfile (fileparts (mfilename ("fullpath")), "matlab-fits-1687-ref.json"), "w");
fputs (fid, [jsonencode(r, "ConvertInfAndNaN", false) "\n"]);
fclose (fid);
