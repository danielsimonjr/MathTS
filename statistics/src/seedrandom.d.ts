declare module 'seedrandom' {
  /** Create a seeded pseudo-random number generator returning floats in [0, 1). */
  const seedrandom: (seed?: string | number, options?: object) => () => number;
  export default seedrandom;
}
