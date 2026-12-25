import { readFileSync } from 'node:fs';
const src = readFileSync('tools/function-pages/generate-function-pages.mjs', 'utf8');
const i = src.indexOf('/^-');
console.log('source regex: ' + JSON.stringify(src.slice(i, i + 30)));
const backtick = src.charCodeAt(i + 8);
console.log('char after /^-\\s+ : ' + backtick);
