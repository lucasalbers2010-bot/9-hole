import { describe, it, expect } from 'vitest';
import {
  emailSchema,
  passwordSchema,
  displayNameSchema,
  validateData,
  validateField,
  detectInjectionPatterns,
  sanitizeHtml,
  sanitizeForUrl,
} from '../utils/validation';

describe('Validation Utilities', () => {
  describe('emailSchema', () => {
    it('should validate correct email addresses', () => {
      const result = validateField(emailSchema, 'test@example.com');
      expect(result.valid).toBe(true);
    });

    it('should reject invalid email addresses', () => {
      const result = validateField(emailSchema, 'invalid-email');
      expect(result.valid).toBe(false);
      expect(result.error).toContain('Invalid email');
    });

    it('should trim and lowercase emails', () => {
      const result = emailSchema.safeParse('  TEST@EXAMPLE.COM  ');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('test@example.com');
      }
    });

    it('should reject emails with consecutive dots', () => {
      const result = validateField(emailSchema, 'test..user@example.com');
      expect(result.valid).toBe(false);
    });
  });

  describe('passwordSchema', () => {
    it('should validate strong passwords', () => {
      const result = validateField(passwordSchema, 'StrongPass123');
      expect(result.valid).toBe(true);
    });

    it('should reject passwords without uppercase', () => {
      const result = validateField(passwordSchema, 'weakpass123');
      expect(result.valid).toBe(false);
    });

    it('should reject passwords without lowercase', () => {
      const result = validateField(passwordSchema, 'WEAKPASS123');
      expect(result.valid).toBe(false);
    });

    it('should reject passwords without numbers', () => {
      const result = validateField(passwordSchema, 'WeakPassword');
      expect(result.valid).toBe(false);
    });

    it('should reject short passwords', () => {
      const result = validateField(passwordSchema, 'Pass1');
      expect(result.valid).toBe(false);
    });
  });

  describe('displayNameSchema', () => {
    it('should validate correct display names', () => {
      const result = validateField(displayNameSchema, 'John Doe');
      expect(result.valid).toBe(true);
    });

    it('should allow hyphens and underscores', () => {
      const result = validateField(displayNameSchema, 'John-Doe_123');
      expect(result.valid).toBe(true);
    });

    it('should reject special characters', () => {
      const result = validateField(displayNameSchema, 'John@Doe!');
      expect(result.valid).toBe(false);
    });

    it('should trim whitespace', () => {
      const result = displayNameSchema.safeParse('  John Doe  ');
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('John Doe');
      }
    });
  });

  describe('validateData', () => {
    it('should return success for valid data', () => {
      const schema = emailSchema;
      const result = validateData(schema, 'test@example.com');
      
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data).toBe('test@example.com');
      }
    });

    it('should return errors for invalid data', () => {
      const schema = emailSchema;
      const result = validateData(schema, 'invalid');
      
      expect(result.success).toBe(false);
      // Type narrowing test
      if (result.success === false) {
        expect(Object.keys(result.errors).length).toBeGreaterThan(0);
      }
    });
  });

  describe('Security Functions', () => {
    describe('detectInjectionPatterns', () => {
      it('should detect script tags', () => {
        expect(detectInjectionPatterns('<script>alert("xss")</script>')).toBe(true);
      });

      it('should detect javascript: protocol', () => {
        expect(detectInjectionPatterns('javascript:alert("xss")')).toBe(true);
      });

      it('should detect event handlers', () => {
        expect(detectInjectionPatterns('<img onerror="alert(1)">')).toBe(true);
      });

      it('should detect iframe tags', () => {
        expect(detectInjectionPatterns('<iframe src="evil.com"></iframe>')).toBe(true);
      });

      it('should not flag safe content', () => {
        expect(detectInjectionPatterns('This is safe content')).toBe(false);
      });
    });

    describe('sanitizeHtml', () => {
      it('should escape HTML entities', () => {
        const input = '<script>alert("xss")</script>';
        const output = sanitizeHtml(input);
        expect(output).not.toContain('<script>');
        expect(output).toContain('&lt;script&gt;');
      });

      it('should escape quotes', () => {
        const input = '"Hello" & \'World\'';
        const output = sanitizeHtml(input);
        expect(output).toContain('&quot;');
        expect(output).toContain('&#x27;');
      });
    });

    describe('sanitizeForUrl', () => {
      it('should encode special characters', () => {
        const input = 'hello world & special chars!';
        const output = sanitizeForUrl(input);
        expect(output).not.toContain(' ');
        expect(output).not.toContain('&');
      });

      it('should handle empty strings', () => {
        expect(sanitizeForUrl('')).toBe('');
      });
    });
  });
});
