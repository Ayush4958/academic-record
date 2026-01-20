import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  // Extended user profiles with roles
  userProfiles: defineTable({
    userId: v.id("users"),
    role: v.union(v.literal("student"), v.literal("institution"), v.literal("admin")),
    institutionName: v.optional(v.string()),
    institutionId: v.optional(v.string()),
    verificationStatus: v.union(v.literal("pending"), v.literal("verified"), v.literal("rejected")),
    contactInfo: v.object({
      phone: v.optional(v.string()),
      address: v.optional(v.string()),
    }),
  }).index("by_user_id", ["userId"])
    .index("by_role", ["role"])
    .index("by_institution_id", ["institutionId"]),

  // Academic institutions registry
  institutions: defineTable({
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
    verificationStatus: v.union(v.literal("pending"), v.literal("verified"), v.literal("rejected")),
    adminUserId: v.id("users"),
  }).index("by_institution_id", ["institutionId"])
    .index("by_admin", ["adminUserId"])
    .searchIndex("search_institutions", {
      searchField: "name",
      filterFields: ["type", "verificationStatus"],
    }),

  // Academic records
  academicRecords: defineTable({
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
    
    // Academic details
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

    // Integrity and verification
    recordHash: v.string(), // SHA-256 hash of the record content
    digitalSignature: v.optional(v.string()),
    verificationStatus: v.union(v.literal("pending"), v.literal("verified"), v.literal("rejected")),
    
    // File storage
    documentStorageId: v.optional(v.id("_storage")),
    
    // Privacy settings
    isPublic: v.boolean(),
    shareableLink: v.optional(v.string()),
    
    // Metadata
    createdBy: v.id("users"), // Institution admin who created this
    lastModified: v.number(),
    version: v.number(),
  }).index("by_student", ["studentUserId"])
    .index("by_institution", ["institutionId"])
    .index("by_record_type", ["recordType"])
    .index("by_verification_status", ["verificationStatus"])
    .index("by_student_and_institution", ["studentUserId", "institutionId"])
    .searchIndex("search_records", {
      searchField: "title",
      filterFields: ["recordType", "verificationStatus", "institutionId"],
    }),

  // Record sharing and access permissions
  recordShares: defineTable({
    recordId: v.id("academicRecords"),
    sharedBy: v.id("users"), // Student who shared
    sharedWith: v.optional(v.id("users")), // Specific user (optional)
    shareType: v.union(v.literal("public_link"), v.literal("specific_user"), v.literal("institution")),
    accessLevel: v.union(v.literal("view"), v.literal("verify")),
    expiresAt: v.optional(v.number()),
    accessCode: v.optional(v.string()),
    isActive: v.boolean(),
  }).index("by_record", ["recordId"])
    .index("by_shared_by", ["sharedBy"])
    .index("by_shared_with", ["sharedWith"])
    .index("by_access_code", ["accessCode"]),

  // Verification requests
  verificationRequests: defineTable({
    recordId: v.id("academicRecords"),
    requestedBy: v.id("users"),
    requestedFrom: v.id("users"), // Student who owns the record
    purpose: v.string(),
    status: v.union(v.literal("pending"), v.literal("approved"), v.literal("rejected"), v.literal("expired")),
    message: v.optional(v.string()),
    expiresAt: v.number(),
    responseMessage: v.optional(v.string()),
    respondedAt: v.optional(v.number()),
  }).index("by_record", ["recordId"])
    .index("by_requester", ["requestedBy"])
    .index("by_student", ["requestedFrom"])
    .index("by_status", ["status"]),

  // Audit trail for all system activities
  auditLogs: defineTable({
    userId: v.id("users"),
    action: v.union(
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
    ),
    resourceType: v.union(v.literal("academic_record"), v.literal("user"), v.literal("institution"), v.literal("verification")),
    resourceId: v.string(),
    details: v.object({
      description: v.string(),
      metadata: v.optional(v.any()),
      ipAddress: v.optional(v.string()),
      userAgent: v.optional(v.string()),
    }),
    timestamp: v.number(),
  }).index("by_user", ["userId"])
    .index("by_action", ["action"])
    .index("by_resource", ["resourceType", "resourceId"])
    .index("by_timestamp", ["timestamp"]),

  // System notifications
  notifications: defineTable({
    userId: v.id("users"),
    type: v.union(
      v.literal("verification_request"),
      v.literal("record_shared"),
      v.literal("verification_complete"),
      v.literal("institution_approved"),
      v.literal("system_update")
    ),
    title: v.string(),
    message: v.string(),
    isRead: v.boolean(),
    actionUrl: v.optional(v.string()),
    relatedResourceId: v.optional(v.string()),
  }).index("by_user", ["userId"])
    .index("by_user_and_read", ["userId", "isRead"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
