declare module 'escape-latex' {
  export default function escapeLatex(
    input: string,
    options?: { preserveFormatting?: boolean }
  ): string;
}
