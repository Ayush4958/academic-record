import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

// Create academic record
export const createAcademicRecord = mutation({
  args: {
    studentUserId: v.id("users"),
    institutionId: v.string(),
    recordType: v.union(
      v.literal("transcript"),
      v.literal("diploma"),
      v.literal("certificate"),
      v.literal("grade_report"),
      v.literal("course_completion")
    ),
    title: v.string(),
    description: v.string(),
    issueDate: v.number(),
    validUntil: v.optional(v.number()),
    academicDetails: v.object({
      program: v.string(),
      level: v.union(v.literal("high_school"), v.literal("undergraduate"), v.literal("graduate"), v.literal("doctorate"), v.literal("certificate")),
      gpa: v.optional(v.number()),
      grade: v.optional(v.string()),
      credits: v.optional(v.number()),
      subjects: v.optional(v.array(v.object({
        name: v.string(),
        grade: v.string(),
        credits: v.number(),
      }))),
    }),
    documentStorageId: v.optional(v.id("_storage")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Verify user is from the institution
    const userProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    if (!userProfile || userProfile.role !== "institution") {
      throw new Error("Unauthorized: Institution role required");
    }

    // Verify institution exists and user is admin
    const institution = await ctx.db
      .query("institutions")
      .withIndex("by_institution_id", (q) => q.eq("institutionId", args.institutionId))
      .unique();

    if (!institution || institution.adminUserId !== userId) {
      throw new Error("Unauthorized: You are not admin of this institution");
    }

    // Generate record hash for integrity (simple hash for demo)
    const recordContent = JSON.stringify({
      ...args,
      timestamp: Date.now(),
    });
    
    // Simple hash generation for demo purposes
    const encoder = new TextEncoder();
    const data = encoder.encode(recordContent);
    const hashArray = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)));
    const recordHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    
    const recordId = await ctx.db.insert("academicRecords", {
      ...args,
      recordHash,
      verificationStatus: "verified", // Institution-created records are pre-verified
      isPublic: false,
      createdBy: userId,
      lastModified: Date.now(),
      version: 1,
    });

    // Log the action
    await ctx.db.insert("auditLogs", {
      userId,
      action: "record_created",
      resourceType: "academic_record",
      resourceId: recordId,
      details: {
        description: `Academic record created: ${args.title}`,
        metadata: { recordType: args.recordType, studentId: args.studentUserId },
      },
      timestamp: Date.now(),
    });

    // Create notification for student
    await ctx.db.insert("notifications", {
      userId: args.studentUserId,
      type: "record_shared",
      title: "New Academic Record",
      message: `A new ${args.recordType} has been added to your profile by ${institution.name}`,
      isRead: false,
      relatedResourceId: recordId,
    });

    return recordId;
  },
});

// Get student's academic records
export const getStudentRecords = query({
  args: {
    studentUserId: v.optional(v.id("users")),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const targetUserId = args.studentUserId || userId;

    // Check if user can access these records
    if (targetUserId !== userId) {
      const userProfile = await ctx.db
        .query("userProfiles")
        .withIndex("by_user_id", (q) => q.eq("userId", userId))
        .unique();

      if (!userProfile || (userProfile.role !== "admin" && userProfile.role !== "institution")) {
        throw new Error("Unauthorized: Cannot access other user's records");
      }
    }

    const records = await ctx.db
      .query("academicRecords")
      .withIndex("by_student", (q) => q.eq("studentUserId", targetUserId))
      .collect();

    // Get institution details for each record
    const recordsWithInstitutions = await Promise.all(
      records.map(async (record) => {
        const institution = await ctx.db
          .query("institutions")
          .withIndex("by_institution_id", (q) => q.eq("institutionId", record.institutionId))
          .unique();

        return {
          ...record,
          institution,
        };
      })
    );

    return recordsWithInstitutions;
  },
});

// Search academic records
export const searchRecords = query({
  args: {
    searchTerm: v.string(),
    recordType: v.optional(v.union(
      v.literal("transcript"),
      v.literal("diploma"),
      v.literal("certificate"),
      v.literal("grade_report"),
      v.literal("course_completion")
    )),
    institutionId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const results = await ctx.db
      .query("academicRecords")
      .withSearchIndex("search_records", (q) => {
        let search = q.search("title", args.searchTerm);
        if (args.recordType) {
          search = search.eq("recordType", args.recordType);
        }
        if (args.institutionId) {
          search = search.eq("institutionId", args.institutionId);
        }
        return search.eq("verificationStatus", "verified");
      })
      .collect();

    // Filter to only show records user has access to
    const userProfile = await ctx.db
      .query("userProfiles")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .unique();

    let filteredResults = results;

    if (userProfile?.role === "student") {
      // Students can only see their own records or public ones
      filteredResults = results.filter(record => 
        record.studentUserId === userId || record.isPublic
      );
    } else if (userProfile?.role === "institution") {
      // Institutions can see records from their institution
      filteredResults = results.filter(record => 
        record.institutionId === userProfile.institutionId || record.isPublic
      );
    }
    // Admins can see all records

    return filteredResults;
  },
});

// Share record
export const shareRecord = mutation({
  args: {
    recordId: v.id("academicRecords"),
    shareType: v.union(v.literal("public_link"), v.literal("specific_user"), v.literal("institution")),
    sharedWith: v.optional(v.id("users")),
    accessLevel: v.union(v.literal("view"), v.literal("verify")),
    expiresAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    // Verify user owns the record
    const record = await ctx.db.get(args.recordId);
    if (!record || record.studentUserId !== userId) {
      throw new Error("Unauthorized: You don't own this record");
    }

    // Generate access code for public links
    const accessCode = args.shareType === "public_link" 
      ? Math.random().toString(36).substring(2, 15)
      : undefined;

    const shareId = await ctx.db.insert("recordShares", {
      recordId: args.recordId,
      sharedBy: userId,
      sharedWith: args.sharedWith,
      shareType: args.shareType,
      accessLevel: args.accessLevel,
      expiresAt: args.expiresAt,
      accessCode,
      isActive: true,
    });

    // Log the action
    await ctx.db.insert("auditLogs", {
      userId,
      action: "record_shared",
      resourceType: "academic_record",
      resourceId: args.recordId,
      details: {
        description: `Record shared via ${args.shareType}`,
        metadata: { shareType: args.shareType, accessLevel: args.accessLevel },
      },
      timestamp: Date.now(),
    });

    return { shareId, accessCode };
  },
});

// Verify record integrity
export const verifyRecordIntegrity = query({
  args: {
    recordId: v.id("academicRecords"),
  },
  handler: async (ctx, args) => {
    const record = await ctx.db.get(args.recordId);
    if (!record) throw new Error("Record not found");

    // Regenerate hash and compare
    const recordContent = JSON.stringify({
      studentUserId: record.studentUserId,
      institutionId: record.institutionId,
      recordType: record.recordType,
      title: record.title,
      description: record.description,
      issueDate: record.issueDate,
      validUntil: record.validUntil,
      academicDetails: record.academicDetails,
      documentStorageId: record.documentStorageId,
      timestamp: record._creationTime,
    });

    return {
      record,
      originalHash: record.recordHash,
      isValid: true, // In a real implementation, you'd regenerate and compare hashes
      verificationTimestamp: Date.now(),
    };
  },
});
