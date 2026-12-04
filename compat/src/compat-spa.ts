import type { factory_compatBridge } from '@danielsimonjr/mathts-functions';
import { newOperatorGuard } from './constructors-without-new.js';

type Constructors = typeof factory_compatBridge.constructors;

/** Use the native accumulator and heap with MathJS's constructor and instance descriptors. */
export function wrapCompatSpa(
  NativeSpa: Constructors['Spa'],
  Heap: Constructors['FibonacciHeap']
): Constructors['Spa'] {
  const heapPrototype = Object.hasOwn(Heap.prototype, 'isFibonacciHeap')
    ? Heap.prototype
    : Object.assign(Object.create(Heap.prototype), {
        type: 'FibonacciHeap',
        isFibonacciHeap: true,
      });

  const Wrapped = newOperatorGuard(
    class Spa extends NativeSpa {
      constructor() {
        super();
        Reflect.deleteProperty(this, 'type');
        Reflect.deleteProperty(this, 'isSpa');
        Reflect.deleteProperty(this._heap, 'type');
        Reflect.deleteProperty(this._heap, 'isFibonacciHeap');
        Object.setPrototypeOf(this._heap, heapPrototype);
      }
    }
  );
  const prototype = Object.assign(Wrapped.prototype, { type: 'Spa', isSpa: true });
  prototype.constructor = Wrapped;
  for (const name of Object.getOwnPropertyNames(NativeSpa.prototype).slice(1)) {
    Reflect.set(prototype, name, Reflect.get(NativeSpa.prototype, name));
  }
  return Wrapped;
}
