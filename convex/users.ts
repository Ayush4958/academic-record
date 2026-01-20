import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

// Get current user profile
export const getCurrentUserProfile = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) return null;

    const user = await ctx.db.get(userId);
    if (!user) return null;

    const profile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    return {
      ...user,
      profile,
    };
  },
});

// Create or update user profile
export const createUserProfile = mutation({
  args: {
    role: v.union(v.literal("student"), v.literal("institution"), v.literal("admin")),
    institutionName: v.optional(v.string()),
    institutionId: v.optional(v.string()),
    contactInfo: v.object({
      phone: v.optional(v.string()),
      address: v.optional(v.string()),
    }),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Check if profile already exists
    const existingProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (existingProfile) {
      throw new Error("Profile already exists");
    }

    const profileId = await ctx.db.insert("userProfiles", {
      userId,
      role: args.role,
      institutionName: args.institutionName,
      institutionId: args.institutionId,
      verificationStatus: "pending",
      contactInfo: args.contactInfo,
    });

    // Log the action
    await ctx.db.insert("auditLogs", {
      userId,
      action: "user_registered",
      resourceType: "user",
      resourceId: userId,
      details: {
        description: `User registered with role: ${args.role}`,
        metadata: { role: args.role },
      },
      timestamp: Date.now(),
    });

    return profileId;
  },
});

// Get users by role
export const getUsersByRole = query({
  args: {
    role: v.union(v.literal("student"), v.literal("institution"), v.literal("admin")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const profiles = await ctx.db
      .query("userProfiles")
      .withIndex("by_role", (q) => q.eq("role", args.role))
      .collect();

    const users = await Promise.all(
      profiles.map(async (profile) => {
        const user = await ctx.db.get(profile.userId);
        return {
          ...user,
          profile,
        };
      })
    );

    return users;
  },
});

// Update verification status (admin only)
export const updateVerificationStatus = mutation({
  args: {
    targetUserId: v.id("users"),
    status: v.union(v.literal("pending"), v.literal("verified"), v.literal("rejected")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Check if current user is admin
    const currentUserProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (!currentUserProfile || currentUserProfile.role !== "admin") {
      throw new Error("Unauthorized: Admin access required");
    }

    // Update target user's verification status
    const targetProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", args.targetUserId))
      .unique();

    if (!targetProfile) {
      throw new Error("Target user profile not found");
    }

    await ctx.db.patch(targetProfile._id, {
      verificationStatus: args.status,
    });

    // Log the action
    await ctx.db.insert("auditLogs", {
      userId,
      action: "user_registered",
      resourceType: "user",
      resourceId: args.targetUserId,
      details: {
        description: `Verification status updated to: ${args.status}`,
        metadata: { newStatus: args.status },
      },
      timestamp: Date.now(),
    });

    return { success: true };
  },
});
