import { fileURLToPath } from 'node:url';
import { runLake } from '../src/node.js';

const project = fileURLToPath(new URL('../lake/', import.meta.url));
if (process.argv[2] === 'build') runLake(project, ['build', '--wfail']);
if (process.argv[2] === 'test') runLake(project, ['check']);
