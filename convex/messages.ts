import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";

export const createMessage = internalMutation({
  args: {
    userId: v.id("users"),
    conversationId: v.id("conversations"),
    clientUUID: v.string(),
    role: v.union(
      v.literal("user"),
      v.literal("assistant"),
      v.literal("system"),
    ),
    content: v.string(),
    model: v.optional(v.string()),
    provider: v.optional(v.string()),
    warning: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation || conversation.userId !== args.userId) {
      throw new Error("Forbidden");
    }

    const existing = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) =>
        q.eq("conversationId", args.conversationId),
      )
      .filter((q) => q.eq(q.field("clientUUID"), args.clientUUID))
      .first();

    if (existing) {
      const updates: {
        content: string;
        model?: string;
        provider?: string;
        warning?: string;
        previousVersions?: string[];
      } = {
        content: args.content,
        model: args.model,
        provider: args.provider,
        warning: args.warning,
      };
      if (
        args.role === "assistant" &&
        existing.content !== args.content &&
        existing.content !== ""
      ) {
        updates.previousVersions = [
          ...(existing.previousVersions ?? []),
          existing.content,
        ];
      }
      await ctx.db.patch(existing._id, updates);
      return existing._id;
    }

    return await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      clientUUID: args.clientUUID,
      role: args.role,
      content: args.content,
      model: args.model,
      provider: args.provider,
      warning: args.warning,
      createdAt: Date.now(),
    });
  },
});

export const getMessagesByConversation = internalQuery({
  args: {
    conversationId: v.id("conversations"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation || conversation.userId !== args.userId) {
      throw new Error("Forbidden");
    }

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) =>
        q.eq("conversationId", args.conversationId),
      )
      .order("asc")
      .collect();

    return messages.sort((a, b) => a.createdAt - b.createdAt);
  },
});
