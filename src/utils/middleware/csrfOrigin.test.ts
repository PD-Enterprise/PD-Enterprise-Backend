import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import { csrfOrigin } from "./csrfOrigin";

function app() {
  const app = new Hono();
  app.use("*", csrfOrigin());
  app.get("/ok", (c) => c.text("ok"));
  app.post("/ok", (c) => c.text("ok"));
  app.put("/ok", (c) => c.text("ok"));
  app.patch("/ok", (c) => c.text("ok"));
  app.delete("/ok", (c) => c.text("ok"));
  app.options("/ok", (c) => c.text("ok"));
  return app;
}

describe("csrfOrigin", () => {
  test("allows safe methods without Origin", async () => {
    const res = await app().request("/ok", { method: "GET" });
    expect(res.status).toBe(200);
  });

  test("allows OPTIONS without Origin", async () => {
    const res = await app().request("/ok", { method: "OPTIONS" });
    expect(res.status).toBe(200);
  });

  test("allows unsafe method with trusted Origin", async () => {
    const res = await app().request("/ok", {
      method: "POST",
      headers: { Origin: "https://grade-ai.pages.dev" },
    });
    expect(res.status).toBe(200);
  });

  test("allows unsafe method with localhost trusted Origin", async () => {
    const res = await app().request("/ok", {
      method: "POST",
      headers: { Origin: "http://localhost:5173" },
    });
    expect(res.status).toBe(200);
  });

  test("rejects unsafe method with untrusted Origin", async () => {
    const res = await app().request("/ok", {
      method: "POST",
      headers: { Origin: "https://evil.example" },
    });
    expect(res.status).toBe(403);
    const body = (await res.json()) as { message: string };
    expect(body.message).toBe("Forbidden: invalid origin");
  });

  test("rejects unsafe method with missing Origin on cookie-auth route", async () => {
    const res = await app().request("/ok", { method: "POST" });
    expect(res.status).toBe(403);
  });

  test("rejects unsafe method with null Origin", async () => {
    const res = await app().request("/ok", {
      method: "POST",
      headers: { Origin: "null" },
    });
    expect(res.status).toBe(403);
  });

  test("sets Vary: Origin on rejection", async () => {
    const res = await app().request("/ok", {
      method: "POST",
      headers: { Origin: "https://evil.example" },
    });
    expect(res.status).toBe(403);
    expect(res.headers.get("Vary")).toContain("Origin");
  });

  test("applies to PUT, PATCH, DELETE", async () => {
    for (const method of ["PUT", "PATCH", "DELETE"]) {
      const res = await app().request("/ok", {
        method,
        headers: { Origin: "https://evil.example" },
      });
      expect(res.status).toBe(403);
    }
  });

  test("allows missing Origin for exempt internal-key path", async () => {
    const app = new Hono();
    app.use("*", csrfOrigin());
    app.post("/users/new-user", (c) => c.text("ok"));
    const res = await app.request("/users/new-user", { method: "POST" });
    expect(res.status).toBe(200);
  });

  test("rejects untrusted Origin even on exempt path", async () => {
    const app = new Hono();
    app.use("*", csrfOrigin());
    app.post("/users/new-user", (c) => c.text("ok"));
    const res = await app.request("/users/new-user", {
      method: "POST",
      headers: { Origin: "https://evil.example" },
    });
    expect(res.status).toBe(403);
  });
});
