import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";

export const createConversation = internalMutation({
  args: {
    userId: v.id("users"),
    title: v.string(),
    clientUUID: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("conversations")
      .withIndex("by_clientUUID", (q) => q.eq("clientUUID", args.clientUUID))
      .unique();

    if (existing) {
      if (existing.userId !== args.userId) {
        throw new Error("Forbidden");
      }
      return existing._id;
    }

    const now = Date.now();

    return await ctx.db.insert("conversations", {
      userId: args.userId,
      title: args.title,
      clientUUID: args.clientUUID,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const getConversation = internalQuery({
  args: {
    conversationId: v.id("conversations"),
    userId: v.id("users"),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation || conversation.userId !== args.userId) {
      throw new Error("Forbidden");
    }
    return conversation;
  },
});

export const getConversationsByUser = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("conversations")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .collect();
  },
});

export const getConversationByClientUUID = internalQuery({
  args: { clientUUID: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("conversations")
      .withIndex("by_clientUUID", (q) => q.eq("clientUUID", args.clientUUID))
      .unique();
  },
});

export const updateConversationTitle = internalMutation({
  args: {
    conversationId: v.id("conversations"),
    userId: v.id("users"),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    const conversation = await ctx.db.get(args.conversationId);
    if (!conversation || conversation.userId !== args.userId) {
      throw new Error("Forbidden");
    }

    await ctx.db.patch(args.conversationId, {
      title: args.title,
      updatedAt: Date.now(),
    });

    return args.conversationId;
  },
});

export const deleteConversation = internalMutation({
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
      .collect();

    for (const message of messages) {
      await ctx.db.delete(message._id);
    }

    await ctx.db.delete(args.conversationId);

    return args.conversationId;
  },
});
