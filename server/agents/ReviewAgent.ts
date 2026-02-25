import { BaseAgent, AgentInput, AgentOutput } from './BaseAgent';
import { z } from 'zod';

const ReviewOutputSchema = z.object({
  overallScore: z.number().min(0).max(100),
  securityScore: z.number().min(0).max(100),
  codeQualityScore: z.number().min(0).max(100),
  issues: z.array(
    z.object({
      severity: z.enum(['critical', 'high', 'medium', 'low']),
      category: z.enum(['security', 'performance', 'maintainability', 'best-practices']),
      file: z.string(),
      line: z.number().optional(),
      description: z.string(),
      suggestion: z.string().optional(),
    })
  ),
  securityVulnerabilities: z.array(
    z.object({
      type: z.string(),
      description: z.string(),
      file: z.string(),
      line: z.number().optional(),
      fix: z.string(),
    })
  ),
  recommendations: z.array(z.string()),
  shouldApprove: z.boolean(),
});

export class ReviewAgent extends BaseAgent {
  async execute(input: AgentInput): Promise<AgentOutput> {
    const startTime = Date.now();
    try {
      await this.logExecution(input.workflowId, 'code-review', 'started', input);

      const systemPrompt = `You are an expert code reviewer and security analyst specializing in Node.js, Next.js, TypeScript.

Review the code for:
1. Security vulnerabilities (SQL injection, XSS, CSRF, auth issues, etc.)
2. Code quality and best practices
3. Performance issues
4. Maintainability
5. Error handling
6. Type safety
7. Input validation
8. Dependencies

Provide detailed, actionable feedback.

Your response must be valid JSON matching this structure:
{
  "overallScore": 0-100,
  "securityScore": 0-100,
  "codeQualityScore": 0-100,
  "issues": [
    {
      "severity": "critical|high|medium|low",
      "category": "security|performance|maintainability|best-practices",
      "file": "path/to/file",
      "line": 123,
      "description": "Issue description",
      "suggestion": "How to fix it"
    }
  ],
  "securityVulnerabilities": [
    {
      "type": "XSS|SQLi|CSRF|Auth|etc",
      "description": "Description",
      "file": "path/to/file",
      "line": 123,
      "fix": "How to fix"
    }
  ],
  "recommendations": ["improvement1", "improvement2"],
  "shouldApprove": true|false
}`;

      const files = input.previousResults?.files || [];
      const filesSummary = files.map((f: any) => `- ${f.path} (${f.language})`).join('\n');

      const userPrompt = `Review this code:

Generated Files:
${filesSummary}

Review the code for security vulnerabilities, code quality, and best practices. Focus on:
1. Security issues (critical/high priority)
2. Input validation
3. Error handling
4. Type safety
5. Code organization

Provide scores and detailed feedback.`;

      const { content, tokensUsed } = await this.callLLM(systemPrompt, userPrompt);
      const parsed = JSON.parse(content);

      // Sanitize and validate output
      const result = this.sanitizeOutput(parsed, ReviewOutputSchema);

      const duration = Date.now() - startTime;
      await this.logExecution(
        input.workflowId,
        'code-review',
        'completed',
        input,
        result,
        undefined,
        duration,
        tokensUsed
      );

      return {
        success: true,
        result,
        tokensUsed,
        duration,
      };
    } catch (error) {
      const duration = Date.now() - startTime;
      await this.logExecution(
        input.workflowId,
        'code-review',
        'failed',
        input,
        undefined,
        error instanceof Error ? error.message : 'Unknown error',
        duration
      );

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        duration,
      };
    }
  }
}
