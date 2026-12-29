/** Scaffold template for `mtsw new`. `<NAME>` is replaced with the bare name. */
const BASIC_TEMPLATE = `version: "1.0"
metadata:
  title: "<NAME>"
runtime:
  engine: mathts
  execution: reactive
cells:
  - markdown: |
      # <NAME>

      Review the cells first. From the workbook directory, run in <SHELL>:

          mtsw run <NAME>.mtsw
    id: intro

  - code: "1 + 1"
    id: example

  - test: "example == 2"
    id: checkExample
    depends_on: [example]
`;

const EMPTY_TEMPLATE = `version: "1.0"
metadata:
  title: "<NAME>"
runtime:
  engine: mathts
  execution: reactive
cells: []
`;

const CHART_TEMPLATE = `version: "1.0"
metadata:
  title: "<NAME>"
runtime:
  engine: mathts
  execution: reactive
cells:
  - data: "[1, 2, 3, 4]"
    id: xs

  - data: "[1, 4, 9, 16]"
    id: ys

  - visualization: |
      type: line
      title: "Sample chart"
      x: { label: "x", data: xs }
      y: { label: "y", data: ys }
    id: chart
    depends_on: [xs, ys]
`;

export const TEMPLATES: Record<string, { content: string; description: string }> = {
  basic: {
    content: BASIC_TEMPLATE,
    description: 'Markdown intro + a code cell + a passing test cell',
  },
  empty: { content: EMPTY_TEMPLATE, description: 'A blank workbook (no cells)' },
  chart: {
    content: CHART_TEMPLATE,
    description: 'A line chart over two data cells (visualization example)',
  },
};
