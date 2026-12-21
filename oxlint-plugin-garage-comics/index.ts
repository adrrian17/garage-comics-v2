import { definePlugin } from "@oxlint/plugins";

import noEmDashCopy from "./rules/no-em-dash-copy.ts";
import noForwardRef from "./rules/no-forward-ref.ts";
import noLowValueComments from "./rules/no-low-value-comments.ts";
import noSilentCatchFallback from "./rules/no-silent-catch-fallback.ts";
import noUnreasonedStateSync from "./rules/no-unreasoned-state-sync.ts";
import requireSuppressionReason from "./rules/require-suppression-reason.ts";

export default definePlugin({
  meta: { name: "garage-comics" },
  rules: {
    "no-em-dash-copy": noEmDashCopy,
    "no-forward-ref": noForwardRef,
    "no-low-value-comments": noLowValueComments,
    "no-silent-catch-fallback": noSilentCatchFallback,
    "no-unreasoned-state-sync": noUnreasonedStateSync,
    "require-suppression-reason": requireSuppressionReason,
  },
});
