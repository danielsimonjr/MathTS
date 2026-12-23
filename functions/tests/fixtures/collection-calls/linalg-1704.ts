/** Calls of the linear algebra exports of #1704 that take a collection. */
const calls: Record<string, unknown[][]> = {
  diagonal: [
    [
      [
        [1, 2, 3],
        [4, 5, 6],
      ],
    ],
    [
      [
        [1, 2],
        [3, 4],
      ],
      1,
    ],
  ],
};

export default calls;
