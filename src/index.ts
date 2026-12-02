import { Hono } from "hono";
import { cors } from "hono/cors";
import { sentry } from "@sentry/hono/cloudflare";
import { validateRoute } from "@/utils/validateRoute";
import { returnJson } from "@/utils/returnJson";
import { rateLimiter } from "@/utils/middleware/ratelimiter";
import { csrfOrigin } from "@/src/utils/middleware/csrfOrigin";
import { Bindings } from "./types";

import root from "./routes";
import usersRouter from "./routes/user-management";
import pdEnterpriseRouter from "./routes/pd-enterprise";
import aiRouter from "./routes/grade-ai";
import notesRouter from "./routes/cnotes";
import ocrRouter from "./routes/beav-ocr";

const app = new Hono<{ Bindings: Bindings }>();

/*
  Sentry
*/
app.use(
  sentry(app, (env) => ({
    dsn: env.SENTRY_DSN,
    environment: env.ENVIRONMENT ?? "production",
    tracesSampleRate: 1.0,
  })),
);

/*
  Error Handling
*/
app.notFound((c) => {
  c.status(404);
  return c.json(returnJson(404, "Endpoint not defined", null, null));
});
app.onError((err, c) => {
  console.error(err);
  c.status(500);
  return c.json(returnJson(500, "Internal Server Error", null, null));
});

/*
  CSRF / Origin protection (unsafe methods only)
*/
app.use("*", csrfOrigin());

/*
  CORS setup
*/
app.use(
  "*",
  cors({
    origin: (origin) => {
      if (origin && validateRoute(origin)) {
        return origin;
      }
      return null;
    },
    credentials: true,
  }),
);

/*
  Rate Limits (coarse per-IP shield, keyed by non-spoofable cf-connecting-ip).
  Per-user limits run inside routers after authUser — see src/routes/grade-ai.
*/
app.use("/", rateLimiter());
app.use("/pd-enterprise/blog/posts", rateLimiter());
app.use("/pd-enterprise/blog/posts/:slug", rateLimiter());
app.use("/grade-ai/chat", rateLimiter(30));
app.use("/beav-ocr/*", rateLimiter(5));
app.use("*", rateLimiter(30));

/*
  Routes
*/
app.route("/", root);
app.route("/users", usersRouter);
app.route("/pd-enterprise", pdEnterpriseRouter);
app.route("/grade-ai", aiRouter);
app.route("/cnotes", notesRouter);
app.route("/beav-ocr", ocrRouter);

export default app;
