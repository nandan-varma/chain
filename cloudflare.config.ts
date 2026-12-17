import type { CloudflareConfig } from "cf/config";

export default {
  worker: {
    name: "chain",
    compatibilityDate: "2026-12-17",
    assets: {
      notFoundHandling: "single-page-application",
    },
    domains: ["chain.nandanvarma.com"],
  },
} satisfies CloudflareConfig;
