import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "nafdac-fda-api",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-03",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({ name: "nafdac-fda-db" }),
      APP_ENV: bindings.text("workers"),
      APP_NAME: bindings.text("nafdac-fda-api"),
    },
  }),
});
