import { DOMParser } from '@xmldom/xmldom';

if (!globalThis.DOMParser) {
  Object.assign(globalThis, { DOMParser });
}
