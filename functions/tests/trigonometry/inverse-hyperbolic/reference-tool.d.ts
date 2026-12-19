declare module '*generate-functions-reference.mjs' {
  export function preflightPackage(
    dir: string
  ): Promise<{ ok: boolean; errors: { message: string }[] }>;
}
