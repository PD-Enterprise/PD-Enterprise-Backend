import { convexTest } from "convex-test";
import { describe, expect, test } from "bun:test";
import schema from "./schema";
import { internal } from "./_generated/api";

const modules = {
  "/convex/conversations.ts": async () => await import("./conversations"),
  "/convex/llmUsage.ts": async () => await import("./llmUsage"),
  "/convex/messages.ts": async () => await import("./messages"),
  "/convex/schema.ts": async () => await import("./schema"),
  "/convex/users.ts": async () => await import("./users"),
  "/convex/utils/isExistingUser.ts": async () => await import("./utils/isExistingUser"),
  "/convex/_generated/api.js": async () => await import("./_generated/api.js"),
  "/convex/_generated/server.js": async () => await import("./_generated/server.js"),
};

describe("convex ownership", () => {
  test("user cannot read another user's messages", async () => {
    const t = convexTest(schema, modules);
    const [userA, userB] = await t.run(async (ctx) => {
      const a = await ctx.db.insert("users", {
        email: "a@test.com",
        name: "A",
        createdAt: Date.now(),
      });
      const b = await ctx.db.insert("users", {
        email: "b@test.com",
        name: "B",
        createdAt: Date.now(),
      });
      return [a, b];
    });

    const conversationId = await t.mutation(
      internal.conversations.createConversation,
      { userId: userA, title: "A thread", clientUUID: "thread-a" },
    );
    await t.mutation(internal.messages.createMessage, {
      userId: userA,
      conversationId,
      clientUUID: "msg-a",
      role: "user",
      content: "secret",
    });

    await expect(
      t.query(internal.messages.getMessagesByConversation, {
        conversationId,
        userId: userB,
      }),
    ).rejects.toThrow();
  });

  test("user cannot create message in another user's conversation", async () => {
    const t = convexTest(schema, modules);
    const [userA, userB] = await t.run(async (ctx) => {
      const a = await ctx.db.insert("users", {
        email: "a@test.com",
        name: "A",
        createdAt: Date.now(),
      });
      const b = await ctx.db.insert("users", {
        email: "b@test.com",
        name: "B",
        createdAt: Date.now(),
      });
      return [a, b];
    });
    const conversationId = await t.mutation(
      internal.conversations.createConversation,
      { userId: userA, title: "A thread", clientUUID: "thread-a" },
    );

    await expect(
      t.mutation(internal.messages.createMessage, {
        userId: userB,
        conversationId,
        clientUUID: "msg-b",
        role: "user",
        content: "intrusion",
      }),
    ).rejects.toThrow();
  });

  test("user cannot update or delete another user's conversation", async () => {
    const t = convexTest(schema, modules);
    const [userA, userB] = await t.run(async (ctx) => {
      const a = await ctx.db.insert("users", {
        email: "a@test.com",
        name: "A",
        createdAt: Date.now(),
      });
      const b = await ctx.db.insert("users", {
        email: "b@test.com",
        name: "B",
        createdAt: Date.now(),
      });
      return [a, b];
    });
    const conversationId = await t.mutation(
      internal.conversations.createConversation,
      { userId: userA, title: "A thread", clientUUID: "thread-a" },
    );

    await expect(
      t.mutation(internal.conversations.updateConversationTitle, {
        conversationId,
        userId: userB,
        title: "stolen",
      }),
    ).rejects.toThrow();

    await expect(
      t.mutation(internal.conversations.deleteConversation, {
        conversationId,
        userId: userB,
      }),
    ).rejects.toThrow();
  });

  test("createConversation rejects reusing clientUUID for different user", async () => {
    const t = convexTest(schema, modules);
    const [userA, userB] = await t.run(async (ctx) => {
      const a = await ctx.db.insert("users", {
        email: "a@test.com",
        name: "A",
        createdAt: Date.now(),
      });
      const b = await ctx.db.insert("users", {
        email: "b@test.com",
        name: "B",
        createdAt: Date.now(),
      });
      return [a, b];
    });
    await t.mutation(internal.conversations.createConversation, {
      userId: userA,
      title: "A thread",
      clientUUID: "shared-uuid",
    });

    await expect(
      t.mutation(internal.conversations.createConversation, {
        userId: userB,
        title: "B thread",
        clientUUID: "shared-uuid",
      }),
    ).rejects.toThrow();
  });
});
