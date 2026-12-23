## Reference values of the MATLAB morphology functions (#1674 rows 3, 6, 8, 10, 11, 13-15, 23-25,
## 28-37, 39-41, 46, 49, 51, 54) from GNU Octave with the image package.
##
## Run: cd functions/tests/image/parity-1674 && octave -q matlab-morph-ref.m
##
## Octave puts the origin of a structuring element with an even side at size / 2 + 1, MATLAB at
## size / 2. `lead` adds a row or column of zeros in front of an even side, which moves the origin
## of Octave to the pixel of MATLAB.
1;
source oracle_json.m
pkg load image

function n = lead (n)
  n = [zeros(1 - mod (rows (n), 2), columns (n)); n];
  n = [zeros(rows (n), 1 - mod (columns (n), 2)), n];
endfunction

rand ("twister", 1674);
oracle_json ("open", struct ("octave", version (), "image", pkg ("list", "image"){1}.version));
add = @(varargin) oracle_json ("add", varargin{:});

img = round (rand (7, 8) * 40);
bw = double (rand (9, 10) < 0.7);
thin = double (rand (9, 10) < 0.4);
vol = round (rand (4, 5, 3) * 20);

## Structuring elements
se = {"odd", [0 1 0; 1 1 1; 0 1 1]; "even", [1 1 0 1; 0 1 1 0]; "row", [1 1 1 1]; ...
      "column", [1; 0; 1]};
morph = {"imdilate", @imdilate; "imerode", @imerode; "imopen", @imopen; "imclose", @imclose; ...
         "imtophat", @imtophat; "imbothat", @imbothat};
for k = 1:rows (morph)
  [name, f] = morph{k,:};
  for s = 1:rows (se)
    e = strel ("arbitrary", lead (se{s,2}));
    ## Octave's imclose, imtophat and imbothat pad the image; MATLAB erodes the dilated image.
    if (strcmp (name, "imclose"))
      f = @(a, e) imerode (imdilate (a, e), e);
    elseif (strcmp (name, "imbothat"))
      f = @(a, e) imerode (imdilate (a, e), e) - a;
    endif
    add (name, ["grey " se{s,1}], {img, se{s,2}}, f (img, e));
    add (name, ["binary " se{s,1}], {bw, struct("neighborhood", se{s,2})}, ...
         double (f (logical (bw), e)));
  endfor
endfor
heights = round (rand (3, 3) * 6 - 2);
nhood = [1 1 0; 1 1 1; 0 1 0];
offset = struct ("neighborhood", nhood, "height", heights);
add ("imdilate", "heights", {img, offset}, imdilate (img, strel ("arbitrary", nhood, heights)));
add ("imerode", "heights", {img, offset}, imerode (img, strel ("arbitrary", nhood, heights)));
add ("imdilate", "3-D", {vol, ones(3, 3, 3)}, imdilate (vol, ones (3, 3, 3)));
add ("imerode", "3-D", {vol, ones(3, 3, 3)}, imerode (vol, ones (3, 3, 3)));

hit = [0 1 0; 0 1 1; 0 0 0];
miss = [0 0 0; 1 0 0; 1 1 0];
add ("bwhitmiss", "two elements", {bw, hit, miss}, double (bwhitmiss (bw, hit, miss)));
add ("bwhitmiss", "interval", {thin, hit - miss}, double (bwhitmiss (thin, hit - miss)));

## strel
add ("strel", "diamond", {"diamond", 3}, struct ("neighborhood", getnhood (strel ("diamond", 3))));
add ("strel", "square", {"square", 4}, struct ("neighborhood", getnhood (strel ("square", 4))));
add ("strel", "rectangle", {"rectangle", struct("vec", [2 5])}, ...
     struct ("neighborhood", getnhood (strel ("rectangle", [2 5]))));
for r = [3 6]
  add ("strel", sprintf ("octagon %d", r), {"octagon", r}, ...
       struct ("neighborhood", getnhood (strel ("octagon", r))));
endfor
for r = [1 2 5 9]
  add ("strel", sprintf ("disk %d", r), {"disk", r, 0}, ...
       struct ("neighborhood", getnhood (strel ("disk", r, 0))));
endfor
for angle = [0 45 90 135]
  add ("strel", sprintf ("line 5 %d", angle), {"line", 5, angle}, ...
       struct ("neighborhood", getnhood (strel ("line", 5, angle))));
endfor
## Other angles: the digital line between the two rounded end points, drawn from the centre. Octave
## uses another rounding for some of them.
for q = [9 30; 7 15; 12 60; 6 20; 13 110; 9 165]'
  dx = round ((q(1) - 1) / 2 * cosd (q(2)));
  dy = -round ((q(1) - 1) / 2 * sind (q(2)));
  m = max (abs ([dx dy]));
  half = (0:m)' * [dy dx] / m;
  half = sign (half) .* floor (abs (half) + 0.5);
  nhood = zeros (2 * abs (dy) + 1, 2 * abs (dx) + 1);
  for p = [half; -half]'
    nhood(p(1) + abs (dy) + 1, p(2) + abs (dx) + 1) = 1;
  endfor
  add ("strel", sprintf ("line %d %d", q), {"line", q(1), q(2)}, struct ("neighborhood", nhood));
endfor

## conndef: minimal and maximal of rank 2 and 3, and the numeric names
for rank = [2 3]
  add ("conndef", sprintf ("%d minimal", rank), {rank, "minimal"}, conndef (rank, "minimal"));
  add ("conndef", sprintf ("%d maximal", rank), {rank, "maximal"}, conndef (rank, "maximal"));
endfor
for conn = [4 8 6 18 26]
  add ("conndef", num2str (conn), {conn}, conndef (conn));
endfor

## Lookup tables. The index of a neighbourhood is that of MATLAB: column by column, the first
## element is the lowest bit. Octave uses another order, so its result is compared as an image.
rules = {"sum", @(x) sum (x(:)); "corner", @(x) x(1,1) * 4 + x(end,1) * 2 + x(1,end)};
for n = [2 3]
  for k = 1:rows (rules)
    f = rules{k,2};
    lut = arrayfun (@(i) f (double (reshape (bitget (i, 1:n^2), n, n))), 0:2^(n^2)-1);
    own = makelut (f, n);
    add ("applylut", sprintf ("%s %d", rules{k,1}, n), {bw, struct("vec", lut)}, ...
         applylut (logical (bw), own));
    add ("bwlookup", sprintf ("%s %d", rules{k,1}, n), {thin, struct("vec", lut)}, ...
         applylut (logical (thin), own));
  endfor
endfor

## bwmorph. `skel` runs on an image without the pattern 010/111/001: the table of Octave lacks this
## one rotation of a pattern that it holds in the other seven orientations.
ops = {"bothat", "bridge", "clean", "close", "diag", "dilate", "endpoints", "erode", "fill", ...
       "hbreak", "majority", "open", "remove", "shrink", "spur", "thicken", "thin", "tophat"};
for k = 1:numel (ops)
  for n = [1 2 Inf]
    if (isinf (n) && ! any (strcmp (ops{k}, {"shrink", "thin", "spur", "thicken", "majority"})))
      continue;
    endif
    add ("bwmorph", sprintf ("%s %d", ops{k}, n), {bw, ops{k}, n}, ...
         double (bwmorph (logical (bw), ops{k}, n)));
    add ("bwmorph", sprintf ("%s thin image %d", ops{k}, n), {thin, ops{k}, n}, ...
         double (bwmorph (logical (thin), ops{k}, n)));
  endfor
endfor
blocks = zeros (11, 12);
blocks(2:6,2:11) = 1;
blocks(6:10,5:8) = 1;
for n = [1 2 Inf]
  add ("bwmorph", sprintf ("skel %d", n), {blocks, "skel", n}, ...
       double (bwmorph (logical (blocks), "skel", n)));
endfor

add ("bwperim", "4", {bw}, double (bwperim (bw)));
add ("bwperim", "8", {bw, 8}, double (bwperim (bw, 8)));
## Ultimate erosion: the regional maxima of the distance to the background (MATLAB's definition).
add ("bwulterode", "euclidean", {bw}, double (imregionalmax (bwdist (! bw), 8)));
add ("bwulterode", "chessboard", {bw, "chessboard", 4}, ...
     double (imregionalmax (bwdist (! bw, "chessboard"), 4)));
add ("bwulterode", "cityblock", {thin, "cityblock"}, ...
     double (imregionalmax (bwdist (! thin, "cityblock"), 8)));
add ("bwulterode", "quasi-euclidean", {bw, "quasi-euclidean"}, ...
     double (imregionalmax (bwdist (! bw, "quasi-euclidean"), 8)));
tall = double (rand (45, 3) < 0.5);
add ("bwpack", "45 rows", {tall}, bwpack (logical (tall)));
add ("bwunpack", "45 rows", {double(bwpack (logical (tall))), 45}, tall);

## Reconstruction
marker = max (img - 8, 0);
add ("imreconstruct", "8", {marker, img}, imreconstruct (marker, img));
add ("imreconstruct", "4", {marker, img, 4}, imreconstruct (marker, img, 4));
few = bw .* (rand (size (bw)) < 0.1);
add ("imreconstruct", "binary", {few, bw}, double (imreconstruct (logical (few), logical (bw))));
add ("imreconstruct", "3-D", {max(vol - 4, 0), vol, 6}, imreconstruct (max (vol - 4, 0), vol, 6));
add ("imfill", "holes", {bw, "holes"}, double (imfill (logical (bw), "holes")));
add ("imfill", "holes 8", {bw, "holes", 8}, double (imfill (logical (bw), 8, "holes")));
add ("imfill", "grey holes", {img}, imfill (img, "holes"));
seeds = zeros (0, 2);
[r, c] = find (thin == 0);
at = [r(3) c(3); r(17) c(17)];
points = {struct("vec", at(1,:) - 1), struct("vec", at(2,:) - 1)};
add ("imfill", "locations", {thin, points}, double (imfill (logical (thin), at)));
for h = [3 9.5]
  add ("imhmax", num2str (h), {img, h}, imhmax (img, h));
  add ("imhmin", num2str (h), {img, h, 4}, imhmin (img, h, 4));
  add ("imextendedmax", num2str (h), {img, h}, double (imextendedmax (img, h)));
  add ("imextendedmin", num2str (h), {img, h, 4}, double (imextendedmin (img, h, 4)));
endfor
for conn = [4 8]
  add ("imregionalmax", num2str (conn), {img, conn}, double (imregionalmax (img, conn)));
  add ("imregionalmin", num2str (conn), {img, conn}, double (imregionalmin (img, conn)));
endfor
spots = double (img == img(3,4) | img == img(6,2));
add ("imimposemin", "8", {img, spots}, imimposemin (img, logical (spots)));
add ("imimposemin", "4", {img / 7, spots, 4}, imimposemin (img / 7, logical (spots), 4));
add ("imclearborder", "binary", {thin}, double (imclearborder (logical (thin))));
add ("imclearborder", "binary 4", {bw, struct("connectivity", 4)}, ...
     double (imclearborder (logical (bw), 4)));
## imkeepborder: the reconstruction of the border pixels under the image.
frame = true (size (thin));
frame(2:end-1,2:end-1) = false;
add ("imkeepborder", "binary", {thin}, ...
     double (imreconstruct (frame & thin, logical (thin))));
frame = true (size (img));
frame(2:end-1,2:end-1) = false;
kept = imreconstruct (frame .* img, img, 4);
add ("imkeepborder", "grey 4", {img, struct("connectivity", 4)}, kept);
add ("imclearborder", "grey 4", {img, struct("connectivity", 4)}, img - kept);

oracle_json ("write", "matlab-morph-ref.json");
