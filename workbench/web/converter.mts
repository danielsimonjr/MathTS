import { convertUnit } from '../conversion.mjs';
import { serve } from './worker-channel.mjs';

serve<Parameters<typeof convertUnit>, number>((args) => ({ value: convertUnit(...args) }));
