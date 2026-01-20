import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

// Create institution
export const createInstitution = mutation({
  args: {
    name: v.string(),
    institutionId: v.string(),
    type: v.union(v.literal("university"), v.literal("college"), v.literal("school"), v.literal("training_center")),
    accreditation: v.object({
      accreditingBody: v.string(),
      accreditationNumber: v.string(),
      validUntil: v.number(),
    }),
    contactInfo: v.object({
      email: v.string(),
      phone: v.string(),
      address: v.string(),
      website: v.optional(v.string()),
    }),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Check if user has institution role
    const userProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (!userProfile || userProfile.role !== "institution") {
      throw new Error("Unauthorized: Institution role required");
    }

    // Check if institution ID already exists
    const existingInstitution = await ctx.db
      .query("institutions")
      .withIndex("by_institution_id", (q) => q.eq("institutionId", args.institutionId))
      .unique();

    if (existingInstitution) {
      throw new Error("Institution ID already exists");
    }

    const institutionId = await ctx.db.insert("institutions", {
      ...args,
      adminUserId: userId,
      verificationStatus: "pending",
    });

    // Log the action
    await ctx.db.insert("auditLogs", {
      userId,
      action: "institution_verified",
      resourceType: "institution",
      resourceId: institutionId,
      details: {
        description: `Institution created: ${args.name}`,
        metadata: { institutionName: args.name },
      },
      timestamp: Date.now(),
    });

    return institutionId;
  },
});

// Get all institutions
export const getAllInstitutions = query({
  args: {
    verificationStatus: v.optional(v.union(v.literal("pending"), v.literal("verified"), v.literal("rejected"))),
  },
  handler: async (ctx, args) => {
    let query = ctx.db.query("institutions");
    
    if (args.verificationStatus) {
      const institutions = await ctx.db
        .query("institutions")
        .collect();
      return institutions.filter(inst => inst.verificationStatus === args.verificationStatus);
    }

    return await query.collect();
  },
});

// Search institutions
export const searchInstitutions = query({
  args: {
    searchTerm: v.string(),
    type: v.optional(v.union(v.literal("university"), v.literal("college"), v.literal("school"), v.literal("training_center"))),
  },
  handler: async (ctx, args) => {
    const results = await ctx.db
      .query("institutions")
      .withSearchIndex("search_institutions", (q) => {
        let search = q.search("name", args.searchTerm);
        if (args.type) {
          search = search.eq("type", args.type);
        }
        return search.eq("verificationStatus", "verified");
      })
      .collect();

    return results;
  },
});

// Get institution by ID
export const getInstitutionById = query({
  args: {
    institutionId: v.string(),
  },
  handler: async (ctx, args) => {
    const institution = await ctx.db
      .query("institutions")
      .withIndex("by_institution_id", (q) => q.eq("institutionId", args.institutionId))
      .unique();

    return institution;
  },
});

// Verify institution (admin only)
export const verifyInstitution = mutation({
  args: {
    institutionDbId: v.id("institutions"),
    status: v.union(v.literal("verified"), v.literal("rejected")),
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

    await ctx.db.patch(args.institutionDbId, {
      verificationStatus: args.status,
    });

    // Log the action
    await ctx.db.insert("auditLogs", {
      userId,
      action: "institution_verified",
      resourceType: "institution",
      resourceId: args.institutionDbId,
      details: {
        description: `Institution verification status updated to: ${args.status}`,
        metadata: { newStatus: args.status },
      },
      timestamp: Date.now(),
    });

    return { success: true };
  },
});
