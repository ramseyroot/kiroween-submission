import { defineConfig } from "vite";

// Storybook's own Vite config. The app's vite.config.ts adds the vinext and Cloudflare plugins, which run the
// preview inside a Worker and break the Storybook build. Stories need neither.
export default defineConfig({});
