function [x,y]=ref_geometry(bs,s)
%REF_GEOMETRY Geometry function with 4 edges.
%   NE=ref_geometry gives the number of edges.
%   D=ref_geometry(BS) gives for each edge in BS the first and the last parameter
%   value and the faces on the left and on the right.
%   [X,Y]=ref_geometry(BS,S) gives the points at the parameters S of the edges BS.
dl=[
  2 4 4 4
  1 2.7551651237807455 1 1.4794255386042026
  1 1 1.4794255386042026 2.7551651237807455
  1.0992241274438563 0.958851077208406 -1.099224127443856 -0.877582561890373
  -1.099224127443856 1.0992241274438563 -0.877582561890373 0.958851077208406
  1 1 1 1
  0 0 0 0
  0 1 1 1
  0 0 0 0
  0 2 2 2
  0 1 1 1
  0 0.5 0.5 0.5
];
ne=size(dl,2);
if nargin==0
  x=ne;
  return
end
if any(bs(:)<1 | bs(:)>ne)
  error('ref_geometry: edge number out of range');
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
