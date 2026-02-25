import OpenAI from 'openai';
import { IAgentLog } from '../models/AgentLog';
import { sanitizeAIOutput, validateStructure } from '../utils/sanitization';

export interface AgentConfig {
  name: string;
  apiKey: string;
  model?: string;
}

export interface AgentInput {
  workflowId: string;
  step: string;
  context?: any;
  previousResults?: any;
}

export interface AgentOutput {
  success: boolean;
  result?: any;
  error?: string;
  tokensUsed?: number;
  duration: number;
}

export abstract class BaseAgent {
  protected name: string;
  protected openai: OpenAI;
  protected model: string;

  constructor(config: AgentConfig) {
    this.name = config.name;
    this.openai = new OpenAI({ apiKey: config.apiKey });
    this.model = config.model || 'gpt-4';
  }

  abstract execute(input: AgentInput): Promise<AgentOutput>;

  protected async callLLM(
    systemPrompt: string,
    userPrompt: string,
    responseFormat?: any
  ): Promise<{ content: string; tokensUsed: number }> {
    const startTime = Date.now();

    const completion = await this.openai.chat.completions.create({
      model: this.model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      response_format: responseFormat ? { type: 'json_object' } : undefined,
      temperature: 0.7,
    });

    const content = completion.choices[0]?.message?.content || '';
    const tokensUsed = completion.usage?.total_tokens || 0;

    return { content, tokensUsed };
  }

  protected sanitizeOutput<T>(output: any, schema: any): T {
    // Remove any potentially malicious content
    const sanitized = sanitizeAIOutput(output);
    // Validate against schema
    return validateStructure(sanitized, schema) as T;
  }

  protected async logExecution(
    workflowId: string,
    step: string,
    status: 'started' | 'completed' | 'failed',
    input: any,
    output?: any,
    error?: string,
    duration: number,
    tokensUsed?: number
  ): Promise<void> {
    // This would save to database in production
    // For now, we'll log to console
    console.log(`[${this.name}] ${step} - ${status}`, {
      workflowId,
      duration: `${duration}ms`,
      tokensUsed,
    });
  }
}
