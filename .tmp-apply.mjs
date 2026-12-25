/**
 * Scratch: apply hand-written prose into a scaffold page, after the END GENERATED marker.
 * Usage: node .tmp-apply.mjs <jobs.json>
 * jobs.json = [{ path: 'docs/reference/functions/...', prose: '...' }]
 */
import { readFileSync, writeFileSync } from 'node:fs';
const END = '<!-- END GENERATED -->';
const jobs = JSON.parse(readFileSync(process.argv[2], 'utf8'));
for (const { path: rel, prose } of jobs) {
  const abs = rel;
  let md = readFileSync(abs, 'utf8');
  const end = md.indexOf(END);
  if (end === -1) throw new Error('no marker in ' + rel);
  const marker = END + (md[end + END.length] === '\r' ? '\r\n' : '\n');
  const tail = md.slice(end + END.length).replace(/^\r?\n/, '');
  // Overwrite an existing prose tail: prose jobs always carry the complete prose block.
  md = md.slice(0, end + END.length) + '\n' + prose.replace(/^\n+/, '').replace(/\s+$/, '\n') + tail.replace(/^[\s\S]*$/, '');
  writeFileSync(abs, md);
}
console.log('applied ' + jobs.length + ' pages');
