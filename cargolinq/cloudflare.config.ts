import { bindings, defineConfig, defineWorker } from "cf/config";

// CargoLinQ on Cloudflare Workers (spec cloudflare-deploy). The `workers` profile: D1 for the database, fake payments
// and the canned model. APP_SEED adds the demo companies and the demo account at the first start; the seeds are
// idempotent, so later starts add nothing.
export default defineConfig({
  worker: defineWorker({
    name: "cargolinq",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-04",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      DB: bindings.d1({ name: "cargolinq-db" }),
      APP_ENV: bindings.text("workers"),
      APP_NAME: bindings.text("cargolinq"),
      APP_SEED: bindings.text("1"),
    },
  }),
});
