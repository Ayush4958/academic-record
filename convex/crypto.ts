import { action } from "./_generated/server";
import { v } from "convex/values";

// Generate SHA-256 hash for record integrity
export const generateHash = action({
  args: {
    content: v.string(),
  },
  handler: async (ctx, args) => {
    // In a real implementation, you'd use a proper crypto library
    // For this demo, we'll use a simple hash simulation
    const encoder = new TextEncoder();
    const data = encoder.encode(args.content);
    
    // Simulate SHA-256 hash generation
    const hashArray = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    
    return hashHex;
  },
});

// Verify hash integrity
export const verifyHash = action({
  args: {
    content: v.string(),
    expectedHash: v.string(),
  },
  handler: async (ctx, args) => {
    // Generate hash directly instead of calling another action
    const encoder = new TextEncoder();
    const data = encoder.encode(args.content);
    
    const hashArray = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', data)));
    const actualHash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    
    return {
      isValid: actualHash === args.expectedHash,
      actualHash,
      expectedHash: args.expectedHash,
    };
  },
});
