import { BaseAgent, AgentInput, AgentOutput } from './BaseAgent';
import { z } from 'zod';

const CodeOutputSchema = z.object({
  files: z.array(
    z.object({
      path: z.string(),
      content: z.string(),
      language: z.string(),
    })
  ),
  installationInstructions: z.array(z.string()),
  usageInstructions: z.array(z.string()),
  dependencies: z.array(z.string()),
});

export class CodeAgent extends BaseAgent {
  async execute(input: AgentInput): Promise<AgentOutput> {
    const startTime = Date.now();
    try {
      await this.logExecution(input.workflowId, 'code-generation', 'started', input);

      const systemPrompt = `You are an expert full-stack developer specializing in Node.js, Next.js, TypeScript, and Express.

Generate production-ready, clean, well-documented code following best practices:
- TypeScript with strict mode
- Error handling and validation
- Security (input validation, sanitization, rate limiting)
- Clean architecture
- Proper typing
- Comments for complex logic

Your response must be valid JSON matching this structure:
{
  "files": [
    {
      "path": "relative/path/to/file.ext",
      "content": "file content with proper syntax",
      "language": "typescript|javascript|tsx|jsx|json"
    }
  ],
  "installationInstructions": ["step1", "step2"],
  "usageInstructions": ["step1", "step2"],
  "dependencies": ["package1@version", "package2@version"]
}`;

      const userPrompt = `Generate code for this feature based on the research findings:

Project Description: ${input.context?.description || 'N/A'}
Research Summary: ${input.previousResults?.summary || 'N/A'}
Technical Recommendations: ${JSON.stringify(input.previousResults?.technicalRecommendations || [])}
Architecture: ${JSON.stringify(input.previousResults?.architecture || {})}

Feature to Implement: ${input.context?.feature || 'User management REST API with JWT authentication'}

Requirements:
- RESTful API design
- JWT authentication
- Input validation with Zod
- Rate limiting
- Error handling
- TypeScript types

Generate complete, runnable code files.`;

      const { content, tokensUsed } = await this.callLLM(systemPrompt, userPrompt);
      const parsed = JSON.parse(content);

      // Sanitize and validate output
      const result = this.sanitizeOutput(parsed, CodeOutputSchema);

      const duration = Date.now() - startTime;
      await this.logExecution(
        input.workflowId,
        'code-generation',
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
        'code-generation',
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
