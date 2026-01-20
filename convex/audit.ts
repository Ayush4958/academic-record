import { query } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

// Get audit logs (admin only)
export const getAuditLogs = query({
  args: {
    userId: v.optional(v.id("users")),
    action: v.optional(v.union(
      v.literal("record_created"),
      v.literal("record_updated"),
      v.literal("record_shared"),
      v.literal("record_accessed"),
      v.literal("verification_requested"),
      v.literal("verification_completed"),
      v.literal("user_registered"),
      v.literal("institution_verified"),
      v.literal("login"),
      v.literal("logout")
    )),
    resourceType: v.optional(v.union(v.literal("academic_record"), v.literal("user"), v.literal("institution"), v.literal("verification"))),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const currentUserId = await getAuthUserId(ctx);
    if (!currentUserId) throw new Error("Not authenticated");

    // Check if current user is admin
    const currentUserProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", currentUserId))
      .unique();

    if (!currentUserProfile || currentUserProfile.role !== "admin") {
      throw new Error("Unauthorized: Admin access required");
    }

    let logs;

    if (args.userId !== undefined) {
      logs = await ctx.db
        .query("auditLogs")
        .withIndex("by_user", (q) => q.eq("userId", args.userId!))
        .order("desc")
        .take(args.limit || 100);
    } else if (args.action !== undefined) {
      logs = await ctx.db
        .query("auditLogs")
        .withIndex("by_action", (q) => q.eq("action", args.action!))
        .order("desc")
        .take(args.limit || 100);
    } else {
      logs = await ctx.db
        .query("auditLogs")
        .withIndex("by_timestamp", (q) => q.gt("timestamp", 0))
        .order("desc")
        .take(args.limit || 100);
    }

    // Get user details for each log
    const logsWithUsers = await Promise.all(
      logs.map(async (log) => {
        const user = await ctx.db.get(log.userId);
        return {
          ...log,
          user: user ? { _id: user._id, email: user.email } : null,
        };
      })
    );

    return logsWithUsers;
  },
});

// Get user's own audit trail
export const getMyAuditTrail = query({
  args: {
    action: v.optional(v.union(
      v.literal("record_created"),
      v.literal("record_updated"),
      v.literal("record_shared"),
      v.literal("record_accessed"),
      v.literal("verification_requested"),
      v.literal("verification_completed"),
      v.literal("login"),
      v.literal("logout")
    )),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    let query = ctx.db
      .query("auditLogs")
      .withIndex("by_user", (q) => q.eq("userId", userId));

    if (args.action) {
      const allLogs = await query.collect();
      return allLogs.filter(log => log.action === args.action);
    }

    return await query.order("desc").take(50);
  },
});
