/**
 * Input Validation Utilities
 * 
 * Provides comprehensive validation schemas for all user inputs
 * to prevent injection attacks and ensure data integrity.
 * 
 * Uses Zod for runtime type checking and validation.
 */

import { z } from 'zod';

// ==================== Authentication Schemas ====================

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email({ message: "Invalid email address" })
  .max(255, { message: "Email must be less than 255 characters" })
  .refine((email) => !email.includes('..'), {
    message: "Email cannot contain consecutive dots",
  });

export const passwordSchema = z
  .string()
  .min(8, { message: "Password must be at least 8 characters" })
  .max(72, { message: "Password must be less than 72 characters" })
  .refine((password) => /[A-Z]/.test(password), {
    message: "Password must contain at least one uppercase letter",
  })
  .refine((password) => /[a-z]/.test(password), {
    message: "Password must contain at least one lowercase letter",
  })
  .refine((password) => /[0-9]/.test(password), {
    message: "Password must contain at least one number",
  });

export const signUpSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  confirmPassword: z.string(),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords don't match",
  path: ["confirmPassword"],
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, { message: "Password is required" }),
});

// ==================== User Profile Schemas ====================

export const displayNameSchema = z
  .string()
  .trim()
  .min(1, { message: "Display name cannot be empty" })
  .max(50, { message: "Display name must be less than 50 characters" })
  .refine((name) => /^[a-zA-Z0-9\s\-_]+$/.test(name), {
    message: "Display name can only contain letters, numbers, spaces, hyphens, and underscores",
  });

export const userProfileSchema = z.object({
  displayName: displayNameSchema.optional(),
  avatarUrl: z.string().url().optional().or(z.literal('')),
  soundsEnabled: z.boolean().optional(),
  musicEnabled: z.boolean().optional(),
  soundVolume: z.number().int().min(0).max(100).optional(),
  musicVolume: z.number().int().min(0).max(100).optional(),
});

// ==================== Game Schemas ====================

export const gameCardSchema = z.object({
  value: z.number().int().min(-5).max(12),
  revealed: z.boolean(),
  animating: z.enum(['flip', 'draw', 'place']).optional(),
});

export const gameCardsArraySchema = z.array(gameCardSchema).length(8);

export const gameRoomSchema = z.object({
  totalRounds: z.number().int().min(1).max(9),
  maxPlayers: z.number().int().min(2).max(6),
});

export const joinGameCodeSchema = z
  .string()
  .trim()
  .length(36, { message: "Invalid game code format" })
  .regex(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, {
    message: "Invalid game code format",
  });

// ==================== Feedback Schemas ====================

export const feedbackSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, { message: "Title cannot be empty" })
    .max(100, { message: "Title must be less than 100 characters" }),
  type: z.enum(['bug', 'feature', 'question', 'other']),
  description: z
    .string()
    .trim()
    .min(10, { message: "Description must be at least 10 characters" })
    .max(1000, { message: "Description must be less than 1000 characters" }),
  userEmail: emailSchema.optional(),
});

// ==================== URL/External API Schemas ====================

export const urlSchema = z.string().url({ message: "Invalid URL format" });

export const sanitizeForUrl = (input: string): string => {
  // Remove any characters that could be dangerous in URLs
  return encodeURIComponent(input.trim());
};

export const sanitizeHtml = (input: string): string => {
  // Remove any HTML tags
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
};

// ==================== Validation Helper Functions ====================

export type ValidationResult<T> = 
  | { success: true; data: T }
  | { success: false; errors: Record<string, string> };

export function validateData<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): ValidationResult<T> {
  const result = schema.safeParse(data);
  
  if (result.success) {
    return { success: true, data: result.data };
  }
  
  const errors: Record<string, string> = {};
  result.error.issues.forEach((err) => {
    const path = err.path.join('.');
    errors[path] = err.message;
  });
  
  return { success: false, errors };
}

export function validateField<T>(
  schema: z.ZodSchema<T>,
  value: unknown
): { valid: boolean; error?: string } {
  const result = schema.safeParse(value);
  
  if (result.success) {
    return { valid: true };
  }
  
  return {
    valid: false,
    error: result.error.issues[0]?.message || 'Validation failed',
  };
}

// ==================== Security Utilities ====================

/**
 * Validates input length to prevent buffer overflow attacks
 */
export function validateLength(input: string, max: number): boolean {
  return input.length <= max;
}

/**
 * Checks for suspicious patterns that might indicate injection attempts
 */
export function detectInjectionPatterns(input: string): boolean {
  const suspiciousPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+=/i,
    /<iframe/i,
    /eval\(/i,
    /expression\(/i,
    /vbscript:/i,
    /data:text\/html/i,
  ];
  
  return suspiciousPatterns.some(pattern => pattern.test(input));
}

/**
 * Rate limiting helper (client-side)
 */
export class RateLimiter {
  private attempts: Map<string, number[]> = new Map();
  
  constructor(
    private maxAttempts: number,
    private windowMs: number
  ) {}
  
  canAttempt(key: string): boolean {
    const now = Date.now();
    const attempts = this.attempts.get(key) || [];
    
    // Remove old attempts outside the time window
    const recentAttempts = attempts.filter(time => now - time < this.windowMs);
    
    if (recentAttempts.length >= this.maxAttempts) {
      return false;
    }
    
    // Add current attempt
    recentAttempts.push(now);
    this.attempts.set(key, recentAttempts);
    
    return true;
  }
  
  reset(key: string): void {
    this.attempts.delete(key);
  }
}

// ==================== Export Common Rate Limiters ====================

// Login attempts: 5 attempts per 15 minutes
export const loginRateLimiter = new RateLimiter(5, 15 * 60 * 1000);

// Feedback submission: 3 attempts per hour
export const feedbackRateLimiter = new RateLimiter(3, 60 * 60 * 1000);

// Game creation: 10 games per hour
export const gameCreationRateLimiter = new RateLimiter(10, 60 * 60 * 1000);
