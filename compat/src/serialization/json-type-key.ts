import type { JsonTypeTag } from '@danielsimonjr/mathts-core/internal';

/** Write a known native serializer's fields with the MathJS type key first. */
export function compatJsonTag<T extends JsonTypeTag>(json: T) {
  const { mathts, mathjs, ...fields } = json;
  const tag = (mathts ?? mathjs) as NonNullable<T['mathts'] | T['mathjs']>;
  return { mathjs: tag, ...fields };
}
