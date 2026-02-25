import { z } from 'zod';

/**
 * Sanitize AI output to remove potentially malicious content
 */
export function sanitizeAIOutput(output: any): any {
  if (typeof output !== 'object' || output === null) {
    return output;
  }

  const sanitized: any = Array.isArray(output) ? [] : {};

  for (const key in output) {
    if (output.hasOwnProperty(key)) {
      const value = output[key];

      // Recursively sanitize nested objects
      if (typeof value === 'object' && value !== null) {
        sanitized[key] = sanitizeAIOutput(value);
      }
      // Sanitize strings to prevent code injection
      else if (typeof value === 'string') {
        sanitized[key] = sanitizeString(value);
      }
      // Sanitize code blocks (but preserve valid code)
      else if (key === 'content' && typeof value === 'string') {
        // This is code content, be more careful
        sanitized[key] = value;
      }
      else {
        sanitized[key] = value;
      }
    }
  }

  return sanitized;
}

/**
 * Sanitize string to prevent XSS and injection
 */
function sanitizeString(str: string): string {
  // Remove potential executable content
  let sanitized = str
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '[SCRIPT REMOVED]')
    .replace(/javascript:/gi, 'javascript-disabled:')
    .replace(/on\w+\s*=/gi, 'on-event=')
    .replace(/data:/gi, 'data-disabled:');

  return sanitized;
}

/**
 * Validate structure against Zod schema
 */
export function validateStructure<T>(data: any, schema: z.ZodType<T>): T {
  try {
    return schema.parse(data);
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Validation error:', error.errors);
      throw new Error(`Validation failed: ${error.errors[0]?.message || 'Invalid structure'}`);
    }
    throw error;
  }
}

/**
 * Sanitize file path
 */
export function sanitizePath(path: string): string {
  return path
    .replace(/\.\./g, '') // Remove parent directory references
    .replace(/\\/g, '/')   // Normalize to forward slashes
    .replace(/^\/+/, '')   // Remove leading slashes
    .trim();
}

/**
 * Validate GitHub webhook payload
 */
export const GitHubWebhookSchema = z.object({
  action: z.string().optional(),
  repository: z.object({
    name: z.string(),
    owner: z.object({
      login: z.string(),
    }),
    full_name: z.string(),
  }),
  pull_request: z.object({
    number: z.number(),
    state: z.string(),
    merged: z.boolean().optional(),
    head: z.object({
      ref: z.string(),
      sha: z.string(),
    }),
    base: z.object({
      ref: z.string(),
      sha: z.string(),
    }),
  }).optional(),
  sender: z.object({
    login: z.string(),
  }).optional(),
});

/**
 * Sanitize and validate user input
 */
export const UserInputSchema = z.object({
  description: z.string().max(5000).min(10),
  requirements: z.array(z.string().max(500)).max(20),
  constraints: z.array(z.string().max(200)).optional(),
  feature: z.string().max(1000).optional(),
});

export function validateUserInput(input: any) {
  return UserInputSchema.parse(input);
}
