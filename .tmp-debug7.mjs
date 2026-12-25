const l = '- [`bernoulliPMF`](statistics.md) \u00b7 function \u00b7 sig';
console.log('/^-/: ' + /^-/.test(l));
console.log('/^-\\s/: ' + /^-\s/.test(l));
console.log('/^-\\s+`/: ' + /^-\s+`/.test(l));
console.log('/`([^`]+)`/: ' + /`([^`]+)`/.test(l));
