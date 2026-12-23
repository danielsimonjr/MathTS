/**
 * Geometry M-files for the MATLAB PDE Toolbox ({@link wgeom}).
 *
 * @packageDocumentation
 */

import { curvesToDL } from './csg.js';
import { PDEGeometry, buildAnalyticGeometryFromDL } from './geometry-base.js';
import { planarCurvesOf } from './planar-boolean.js';

/**
 * Source text of a geometry M-file (MATLAB `wgeom(dl, filename)`).
 *
 * The function in the file follows the convention of geometry functions: `ne = name`
 * is the number of edges, `d = name(bs)` the parameter range and the faces of edges,
 * and `[x, y] = name(bs, s)` the points at parameters `s` in `[0, 1]`. The text is
 * returned because this package also runs without a file system; write it to
 * `<name>.m`.
 *
 * @param dl - Decomposed geometry matrix (see `decsg`) or 2-D geometry
 * @param name - Name of the function
 */
export function wgeom(dl: number[][] | PDEGeometry, name = 'geom2d'): string {
  const fn = 'wgeom';
  if (typeof name !== 'string' || !/^[A-Za-z]\w{0,62}$/.test(name)) {
    throw new TypeError(`${fn}: name must be a valid MATLAB function name`);
  }
  let geometry: PDEGeometry;
  if (dl instanceof PDEGeometry) geometry = dl;
  else if (Array.isArray(dl)) geometry = buildAnalyticGeometryFromDL(dl);
  else throw new TypeError(`${fn}: dl must be a decomposed geometry matrix or a 2-D geometry`);
  if (geometry.Dimension !== 2) throw new TypeError(`${fn}: the geometry must be 2-D`);
  if (geometry.Edges.length === 0) throw new RangeError(`${fn}: the geometry has no edges`);

  const matrix = curvesToDL(planarCurvesOf(geometry));
  while (matrix.length < 12) matrix.push(new Array<number>(matrix[0].length).fill(0));
  const rows = matrix.map((row) => `  ${row.map(String).join(' ')}`).join('\n');
  return `function [x,y]=${name}(bs,s)
%${name.toUpperCase()} Geometry function with ${matrix[0].length} edges.
%   NE=${name} gives the number of edges.
%   D=${name}(BS) gives for each edge in BS the first and the last parameter
%   value and the faces on the left and on the right.
%   [X,Y]=${name}(BS,S) gives the points at the parameters S of the edges BS.
dl=[
${rows}
];
ne=size(dl,2);
if nargin==0
  x=ne;
  return
end
if any(bs(:)<1 | bs(:)>ne)
  error('${name}: edge number out of range');
end
if nargin==1
  d=[zeros(1,ne); ones(1,ne); dl(6:7,:)];
  x=d(:,bs);
  return
end
if numel(bs)==1
  bs=bs*ones(size(s));
end
x=zeros(size(s));
y=zeros(size(s));
for k=1:numel(s)
  g=dl(:,bs(k));
  if g(1)==2
    x(k)=g(2)+s(k)*(g(3)-g(2));
    y(k)=g(4)+s(k)*(g(5)-g(4));
  else
    a=g(10); b=a; phi=0;
    if g(1)==4
      b=g(11); phi=g(12);
    end
    dx=g(2:3)-g(8); dy=g(4:5)-g(9);
    th=atan2((dy*cos(phi)-dx*sin(phi))/b,(dx*cos(phi)+dy*sin(phi))/a);
    if th(2)<=th(1)+1e-10
      th(2)=th(2)+2*pi;
    end
    t=th(1)+s(k)*(th(2)-th(1));
    x(k)=g(8)+a*cos(t)*cos(phi)-b*sin(t)*sin(phi);
    y(k)=g(9)+a*cos(t)*sin(phi)+b*sin(t)*cos(phi);
  end
end
end
`;
}
