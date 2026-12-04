import { connection } from "next/server.js";
import type { Principal } from "../../lib/principal.ts";
import { runStrip } from "../../lib/strip.ts";
import { toPublicResult, viewStateOf } from "../../shared/ui/view-state.ts";
import { getRuntime } from "../../app/runtime.ts";
import { listApiKeys } from "./strips/keys.list.strip.ts";
import { KeysEditor } from "./ui/KeysEditor.tsx";
import { AccountMenu } from "../../shared/ui/AccountMenu/AccountMenu.tsx";

/** The keys portal. The route stub passes the principal, so the feature does not need to know about sessions. */
export async function KeysPage({ principal }: { principal: Principal }) {
  await connection();
  const runtime = await getRuntime();
  const result = await runStrip(listApiKeys, runtime.ports, { principal });
  return (
    <div className="wrap">
      <div className="split aside" style={{ padding: "32px 0 0" }}>
        <AccountMenu active="/keys" />
        <div className="stack" style={{ gap: 24, minWidth: 0 }}>
          <div className="stack-sm">
            <h1>API keys</h1>
            <p className="muted">One key works for every PharmaDB API. Send it as <code className="chipcode">Authorization: Bearer sk_…</code>.</p>
          </div>
          <KeysEditor keys={viewStateOf(toPublicResult(result), (v) => v.keys.length === 0)} />
        </div>
      </div>
    </div>
  );
}
