import { createServerFn } from "@tanstack/react-start";

import { adminMiddleware } from "@/functions/admin-middleware";
import { createDatabase } from "@/server/services";
import { listUnsentTransfers } from "@/server/transfers";

export const getUnsentTransfers = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async () => await listUnsentTransfers(createDatabase(), new Date()));
