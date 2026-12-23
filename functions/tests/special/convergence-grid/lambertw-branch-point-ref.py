"""References for lambertw-branch-point.test.ts (mpmath at 60 digits)."""
import json
import math
from pathlib import Path

import mpmath as mp

mp.mp.dps = 60
r={'w0':[], 'wm1':[], 'omega':[], 'omegam':[]}
h=-0.36787944117144233
xs=[]
x=h
for i in range(1,5): x=math.nextafter(x,0); xs.append(x)
xs+=[h+10.0**-k for k in range(2,16)]+[h+.0073,h+.0074,h+.0075,-.31,-.3,-.299]
for x in xs:
    r['w0'].append([x,float(mp.lambertw(mp.mpf(x)).real)]); r['wm1'].append([x,float(mp.lambertw(mp.mpf(x),-1).real)])
for x in [-1-1e-14,-1-1e-10,-1-1e-6,-1.001,-1.02,-1.0202,-1.03,-1.2,-1.9,-3,-20,-50,-700]:
    r['omega'].append([x,float(mp.lambertw(-mp.exp(mp.mpf(x))).real)]); r['omegam'].append([x,float(mp.lambertw(-mp.exp(mp.mpf(x)),-1).real)])
for x in [-800.,-1e5,-1e300]:
    t=mp.mpf(x); w=t-mp.log(-t)
    for _ in range(60): w-=(w+mp.log(-w)-t)*w/(w+1)
    r['omegam'].append([x,float(w)])
json.dump(r,Path(__file__).with_name('lambertw-branch-point-ref.json').open('w'), indent=1)
