import type { StorybookConfig } from "@storybook/nextjs-vite";

// Stories run without the database, the cache or any network call. Telemetry is off so Storybook also starts offline.
const config: StorybookConfig = {
  stories: ["../src/**/*.stories.@(ts|tsx)"],
  addons: [],
  // The Plex fonts in public/fonts load in stories the same way they load on the site.
  staticDirs: ["../public"],
  framework: { name: "@storybook/nextjs-vite", options: { builder: { viteConfigPath: ".storybook/vite.config.ts" } } },
  core: { disableTelemetry: true },
};
export default config;
