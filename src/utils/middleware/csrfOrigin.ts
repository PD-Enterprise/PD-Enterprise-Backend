import { MiddlewareHandler } from "hono";
import { returnJson } from "@/utils/returnJson";
import { validateRoute } from "@/utils/validateRoute";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// Paths that authenticate via non-cookie mechanisms (e.g. internal bearer key)
// and may legitimately omit Origin. Untrusted Origin is still rejected.
const MISSING_ORIGIN_EXEMPT_PATHS = new Set(["/users/new-user"]);

function forbidden(c: any) {
  c.header("Vary", "Origin", { append: true });
  return c.json(returnJson(403, "Forbidden: invalid origin", null, null), 403);
}

export function csrfOrigin(): MiddlewareHandler {
  return async (c, next) => {
    if (SAFE_METHODS.has(c.req.method.toUpperCase())) {
      await next();
      return;
    }

    const origin = c.req.header("Origin");

    if (origin !== undefined) {
      if (!validateRoute(origin)) {
        return forbidden(c);
      }
      await next();
      return;
    }

    if (MISSING_ORIGIN_EXEMPT_PATHS.has(c.req.path)) {
      await next();
      return;
    }

    return forbidden(c);
  };
}
