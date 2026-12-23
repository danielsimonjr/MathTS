## Reference values of the MATLAB geometry and projection functions (#1674 rows 19-21, 26, 38, 42,
## 44, 52; the MATLAB column) from GNU Octave with the image package.
##
## Run: cd functions/tests/image/parity-1674 && octave -q matlab-transform-ref.m
1;
source oracle_json.m
pkg load image

rand ("twister", 16743);
oracle_json ("open", struct ("octave", version (), "image", pkg ("list", "image"){1}.version));
add = @(varargin) oracle_json ("add", varargin{:});
v = @(x) struct ("vec", x);

img = round (rand (6, 7) * 40);
odd = round (rand (5, 7) * 40);

## imcrop: Octave counts from 1.
for rect = {[1 2 3 2], [0 0 6 5], [1.4 1.6 2.3 2.2], [4 3 9 9]}
  r = rect{1};
  add ("imcrop", mat2str (r), {img, v(r)}, imcrop (img, r + [1 1 0 0]));
endfor

## imresize. Octave does not smooth when it shrinks, so the shrinking cases switch that off, and it
## reads replicated samples outside the image, which MATLAB does too.
for method = {"nearest", "bilinear", "bicubic"}
  m = method{1};
  add ("imresize", [m " 2"], {img, 2, struct("method", m)}, imresize (img, 2, m), 1e-12);
  add ("imresize", [m " 3"], {img, 3, struct("method", m)}, imresize (img, 3, m), 1e-12);
endfor

add ("impyramid", "reduce", {odd, "reduce"}, impyramid (odd, "reduce"));
add ("impyramid", "reduce even", {img, "reduce"}, impyramid (img, "reduce"));

## No angle of 30 or 45 degrees: a sample point halfway between two pixels has no defined nearest one.
for angle = [0 90 180 -90 33 47 -20 113]
  for bbox = {"loose", "crop"}
    for method = {"nearest", "bilinear"}
      add ("imrotate", sprintf ("%d %s %s", angle, method{1}, bbox{1}), ...
           {odd, angle, method{1}, bbox{1}}, imrotate (odd, angle, method{1}, bbox{1}));
    endfor
  endfor
endfor

## Hough transform; Octave counts the peak indices and the points from 1.
bw = zeros (18, 22);
for k = 1:16
  bw(k, k + 4) = 1;
  bw(12, k + 3) = 1;
endfor
bw(3:16, 19) = 1;
bw(12, 9:12) = 0;
bw = double (bw | rand (size (bw)) < 0.02);
[H, theta, rho] = hough (logical (bw));
add ("hough", "default", {bw}, struct ("H", H, "theta", v (theta), "rho", v (rho)));
theta = -90:3:87;
[H, theta, rho] = hough (logical (bw), "Theta", theta);
angles = -45:7.5:44;
[h, t, r] = hough (logical (bw), "Theta", angles);
add ("hough", "theta", {bw, struct("theta", v (angles))}, ...
     struct ("H", h, "theta", v (t), "rho", v (r)));
## Octave has no RhoResolution: count the votes directly from rho = x cos (theta) + y sin (theta).
reach = ceil (norm (size (bw) - 1) / 1.5);
[y, x] = find (bw);
h = zeros (2 * reach + 1, numel (angles));
for k = 1:numel (angles)
  at = floor (((x - 1) * cosd (angles(k)) + (y - 1) * sind (angles(k))) / 1.5 + reach + 0.5) + 1;
  h(:,k) = accumarray (at, 1, [2 * reach + 1, 1]);
endfor
add ("hough", "coarse", {bw, struct("rhoResolution", 1.5, "theta", v (angles))}, ...
     struct ("H", h, "theta", v (angles), "rho", v ((-reach:reach) * 1.5)));
P = houghpeaks (H, 5);
rowsof = @(M) cellfun (@(x) v (x), num2cell (M, 2)', "UniformOutput", false);
add ("houghpeaks", "5", {H, 5}, rowsof (P - 1));
add ("houghpeaks", "options", ...
     {H, 6, struct("threshold", 8, "nHoodSize", v ([9 7]))}, ...
     rowsof (houghpeaks (H, 6, "Threshold", 8, "NHoodSize", [9 7]) - 1));
for gap = [2 9]
  lines = houghlines (logical (bw), theta, rho, P, "FillGap", gap, "MinLength", 6);
  out = arrayfun (@(l) struct ("point1", v (l.point1 - 1), "point2", v (l.point2 - 1), ...
                               "theta", l.theta, "rho", l.rho), lines, "UniformOutput", false);
  add ("houghlines", sprintf ("gap %d", gap), ...
       {bw, v(theta), v(rho), rowsof(P - 1), struct("fillGap", gap, "minLength", 6)}, out);
endfor

## radon. Octave uses its own number of positions, always odd and centred: cut or pad it to the
## length of MATLAB, 2 * (ceil (norm (size - floor ((size - 1) / 2) - 1)) + 1) + 1.
for image = {img, odd}
  a = image{1};
  angles = [0 30 45 90 117 135 180];
  [R, xp] = radon (a, angles);
  last = ceil (norm (size (a) - floor ((size (a) - 1) / 2) - 1)) + 1;
  want = zeros (2 * last + 1, numel (angles));
  [in, at] = ismember (-last:last, round (xp));
  want(in,:) = R(at(in),:);
  assert (abs (sum (want(:)) - sum (R(:))) < 1e-9);
  add ("radon", mat2str (size (a)), {a, v(angles)}, struct ("R", want, "xp", v (-last:last)));
endfor

oracle_json ("write", "matlab-transform-ref.json");
