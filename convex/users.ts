import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { isExistingUser } from "./utils/isExistingUser";

export const insertNewUser = internalMutation({
  args: {
    email: v.string(),
    name: v.string(),
    avatarUrl: v.string(),
  },
  handler: async (ctx, args) => {
    const existingUser = await isExistingUser(ctx, args.email);

    if (existingUser) {
      return existingUser._id;
    }

    return await ctx.db.insert("users", {
      email: args.email,
      name: args.name,
      avatarUrl: args.avatarUrl,
      createdAt: Date.now(),
    });
  },
});

export const getUserByEmail = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    return await isExistingUser(ctx, args.email);
  },
});

export const getAcademicLevel = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const user = await isExistingUser(ctx, args.email);
    if (!user || !user.academicLevel) {
      return null;
    }
    return await ctx.db.get(user.academicLevel);
  },
});

export const updateAcademicLevel = internalMutation({
  args: { email: v.string(), academicLevel: v.number() },
  handler: async (ctx, args) => {
    const user = await isExistingUser(ctx, args.email);
    if (!user) {
      throw new Error("User does not exist");
    }

    const academicLevelId = await ctx.db
      .query("academicLevel")
      .withIndex("by_academic_level_index", (q) =>
        q.eq("academicLevelIndex", args.academicLevel),
      )
      .unique();
    if (!academicLevelId) {
      throw new Error("Academic level not found");
    }

    await ctx.db.patch(user._id, {
      academicLevel: academicLevelId._id,
    });
    return await ctx.db.get(user._id);
  },
});
