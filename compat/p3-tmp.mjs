import { create, all } from './dist/index.js';
import * as mj from 'mathjs';
const cfg = { predictable: true };
const c = create(all, cfg), o = mj.create(mj.all, cfg);
for (const L of [o,c]) { const u=L.pow(L.unit('5 cm'), L.bignumber(2.5)); console.log(String(u.value), u.units.map(x=>x.prefix.name+':'+String(x.prefix.value)+':'+x.power).join(), String(L.unit('5 cm').value), typeof L.unit('5 cm').value); }
