// Lets TypeScript accept stylesheet imports. Next writes the same declarations into next-env.d.ts, but that file is
// git-ignored and missing when `pnpm check` runs, so they are declared here.

declare module "*.module.css" {
  const classes: { readonly [name: string]: string };
  export default classes;
}

declare module "*.css";
