import { BaseAgent, AgentInput, AgentOutput } from './BaseAgent';
import { z } from 'zod';

const ResearchOutputSchema = z.object({
  summary: z.string(),
  technicalRecommendations: z.array(z.string()),
  architecture: z.object({
    frontend: z.array(z.string()),
    backend: z.array(z.string()),
    database: z.array(z.string()),
    apis: z.array(z.string()),
  }),
  securityConsiderations: z.array(z.string()),
  estimatedComplexity: z.enum(['low', 'medium', 'high']),
});

export class ResearchAgent extends BaseAgent {
  async execute(input: AgentInput): Promise<AgentOutput> {
    const startTime = Date.now();
    try {
      await this.logExecution(input.workflowId, 'research', 'started', input);

      const systemPrompt = `You are an expert software architect and researcher. Analyze requirements and provide technical recommendations.

Your response must be valid JSON matching this structure:
{
  "summary": "Brief overview of the project",
  "technicalRecommendations": ["rec1", "rec2"],
  "architecture": {
    "frontend": ["tech1", "tech2"],
    "backend": ["tech1", "tech2"],
    "database": ["tech1", "tech2"],
    "apis": ["api1", "api2"]
  },
  "securityConsiderations": ["security1", "security2"],
  "estimatedComplexity": "low|medium|high"
}

Focus on:
1. Modern, production-ready technologies
2. Security best practices
3. Scalability
4. Developer experience`;

      const userPrompt = `Analyze these requirements and provide recommendations:

Project Description: ${input.context?.description || 'N/A'}
Requirements: ${JSON.stringify(input.context?.requirements || [])}
Constraints: ${JSON.stringify(input.context?.constraints || [])}

Provide detailed technical recommendations for building this system.`;

      const { content, tokensUsed } = await this.callLLM(systemPrompt, userPrompt);
      const parsed = JSON.parse(content);

      // Sanitize and validate output
      const result = this.sanitizeOutput(parsed, ResearchOutputSchema);

      const duration = Date.now() - startTime;
      await this.logExecution(
        input.workflowId,
        'research',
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
        'research',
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
