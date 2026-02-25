import { ResearchAgent } from '../agents/ResearchAgent';
import { CodeAgent } from '../agents/CodeAgent';
import { ReviewAgent } from '../agents/ReviewAgent';
import { GitHubService } from '../utils/github';
import Workflow, { IWorkflow } from '../models/Workflow';
import AgentLog from '../models/AgentLog';
import { createLogger } from '../utils/logger';

const logger = createLogger('WorkflowEngine');

export interface WorkflowConfig {
  name: string;
  description: string;
  agents: string[];
  input: any;
}

export interface WorkflowResult {
  workflowId: string;
  status: string;
  results: Record<string, any>;
  prUrl?: string;
  duration: number;
  errors?: string[];
}

export class WorkflowEngine {
  private agents: Map<string, ResearchAgent | CodeAgent | ReviewAgent>;
  private githubService?: GitHubService;

  constructor(agents: Map<string, ResearchAgent | CodeAgent | ReviewAgent>) {
    this.agents = agents;
  }

  setGitHubService(service: GitHubService): void {
    this.githubService = service;
  }

  /**
   * Execute a workflow sequentially
   */
  async executeSequential(config: WorkflowConfig): Promise<WorkflowResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    const results: Record<string, any> = {};

    try {
      // Create workflow document
      const workflow = await Workflow.create({
        name: config.name,
        description: config.description,
        status: 'running',
        agents: config.agents,
        currentStep: 0,
        steps: config.agents.map((agent) => ({
          agent,
          status: 'pending',
        })),
        input: config.input,
      });

      logger.info(`Starting workflow: ${config.name}`, { workflowId: workflow._id });

      // Execute agents sequentially
      let previousResults: any = config.input;

      for (let i = 0; i < config.agents.length; i++) {
        const agentName = config.agents[i];
        const agent = this.agents.get(agentName);

        if (!agent) {
          throw new Error(`Agent not found: ${agentName}`);
        }

        // Update workflow step
        workflow.currentStep = i;
        workflow.steps[i].status = 'running';
        workflow.steps[i].startedAt = new Date();
        await workflow.save();

        logger.info(`Executing agent: ${agentName}`, { step: i + 1, total: config.agents.length });

        // Execute agent
        const output = await agent.execute({
          workflowId: workflow._id.toString(),
          step: agentName,
          context: config.input,
          previousResults,
        });

        if (!output.success) {
          workflow.steps[i].status = 'failed';
          workflow.steps[i].error = output.error;
          workflow.status = 'failed';
          await workflow.save();

          errors.push(`Agent ${agentName} failed: ${output.error}`);
          break;
        }

        // Update workflow step
        workflow.steps[i].status = 'completed';
        workflow.steps[i].result = output.result;
        workflow.steps[i].completedAt = new Date();
        await workflow.save();

        results[agentName] = output.result;
        previousResults = { ...previousResults, [agentName]: output.result };

        logger.info(`Agent ${agentName} completed`, { duration: output.duration, tokensUsed: output.tokensUsed });
      }

      // Handle GitHub PR creation if review passed
      if (results['review'] && this.githubService) {
        const reviewResult = results['review'];

        if (reviewResult.shouldApprove) {
          logger.info('Creating GitHub PR...');

          const branchName = `workflow-${workflow._id}-${Date.now()}`;
          const codeFiles = results['code']?.files || [];

          try {
            // Create branch
            await this.githubService.createBranch(branchName);

            // Commit files
            await this.githubService.commitFiles({
              files: codeFiles,
              message: `[AI Workflow] ${config.name}`,
              branch: branchName,
            });

            // Create PR
            const pr = await this.githubService.createPullRequest({
              title: `[AI Generated] ${config.name}`,
              body: this.generatePRBody(results, config.description),
              head: branchName,
            });

            results.prUrl = pr.html_url;
            logger.info('PR created', { prNumber: pr.number, url: pr.html_url });

            // Save PR to database
            await this.githubService.savePRToDB(
              workflow._id.toString(),
              {
                prNumber: pr.number,
                prUrl: pr.html_url,
                repoOwner: process.env.GITHUB_OWNER || '',
                repoName: process.env.GITHUB_REPO || '',
                branchName,
                title: `[AI Generated] ${config.name}`,
                body: this.generatePRBody(results, config.description),
              },
              reviewResult.securityScore,
              reviewResult.securityVulnerabilities?.map((v: any) => `${v.type}: ${v.description}`)
            );
          } catch (error) {
            errors.push(`Failed to create PR: ${error}`);
            logger.error('PR creation failed', { error });
          }
        } else {
          logger.info('Review did not approve, skipping PR creation');
        }
      }

      // Update workflow status
      if (errors.length === 0) {
        workflow.status = 'completed';
        workflow.output = results;
      }

      await workflow.save();

      const duration = Date.now() - startTime;
      logger.info(`Workflow ${config.name} completed`, { status: workflow.status, duration });

      return {
        workflowId: workflow._id.toString(),
        status: workflow.status,
        results,
        prUrl: results.prUrl,
        duration,
        errors: errors.length > 0 ? errors : undefined,
      };
    } catch (error) {
      logger.error('Workflow execution failed', { error });
      throw error;
    }
  }

  /**
   * Execute a workflow with parallel agents
   */
  async executeParallel(config: WorkflowConfig): Promise<WorkflowResult> {
    const startTime = Date.now();
    const errors: string[] = [];
    const results: Record<string, any> = {};

    try {
      const workflow = await Workflow.create({
        name: config.name,
        description: config.description,
        status: 'running',
        agents: config.agents,
        currentStep: 0,
        steps: config.agents.map((agent) => ({
          agent,
          status: 'pending',
        })),
        input: config.input,
      });

      logger.info(`Starting parallel workflow: ${config.name}`, { workflowId: workflow._id });

      // Execute all agents in parallel
      const agentPromises = config.agents.map(async (agentName, index) => {
        const agent = this.agents.get(agentName);

        if (!agent) {
          throw new Error(`Agent not found: ${agentName}`);
        }

        workflow.steps[index].status = 'running';
        workflow.steps[index].startedAt = new Date();
        await workflow.save();

        const output = await agent.execute({
          workflowId: workflow._id.toString(),
          step: agentName,
          context: config.input,
        });

        if (!output.success) {
          workflow.steps[index].status = 'failed';
          workflow.steps[index].error = output.error;
        } else {
          workflow.steps[index].status = 'completed';
          workflow.steps[index].result = output.result;
          workflow.steps[index].completedAt = new Date();
        }

        await workflow.save();

        return { agentName, output };
      });

      const agentResults = await Promise.allSettled(agentPromises);

      for (const result of agentResults) {
        if (result.status === 'fulfilled') {
          results[result.value.agentName] = result.value.output.result;
        } else {
          errors.push(result.reason?.message || 'Agent execution failed');
        }
      }

      const hasErrors = agentResults.some((r) => r.status === 'rejected');
      workflow.status = hasErrors ? 'failed' : 'completed';
      workflow.output = results;
      await workflow.save();

      const duration = Date.now() - startTime;
      logger.info(`Parallel workflow ${config.name} completed`, { status: workflow.status, duration });

      return {
        workflowId: workflow._id.toString(),
        status: workflow.status,
        results,
        duration,
        errors: errors.length > 0 ? errors : undefined,
      };
    } catch (error) {
      logger.error('Parallel workflow execution failed', { error });
      throw error;
    }
  }

  /**
   * Generate PR body from results
   */
  private generatePRBody(results: Record<string, any>, description: string): string {
    const research = results['research'] || {};
    const code = results['code'] || {};
    const review = results['review'] || {};

    return `# 🤖 AI-Generated Pull Request

## Description
${description}

## 📊 AI Review Results

### Overall Score: ${review.overallScore || 'N/A'}/100
- **Security Score:** ${review.securityScore || 'N/A'}/100
- **Code Quality Score:** ${review.codeQualityScore || 'N/A'}/100

### Issues Found
${review.issues?.length || 0} issues identified

${
  review.issues?.length
    ? review.issues
        .map(
          (issue: any) =>
            `- **${issue.severity.toUpperCase()}** [${issue.category}]: ${issue.description} ${
              issue.suggestion ? `\n  Suggestion: ${issue.suggestion}` : ''
            }`
        )
        .join('\n\n')
    : 'No issues found!'
}

### Security Vulnerabilities
${review.securityVulnerabilities?.length || 0} vulnerabilities identified

${
  review.securityVulnerabilities?.length
    ? review.securityVulnerabilities
        .map((v: any) => `- **${v.type}**: ${v.description}\n  Fix: ${v.fix}`)
        .join('\n\n')
    : 'No security vulnerabilities found!'
}

## 📝 Recommendations
${review.recommendations?.map((r: string) => `- ${r}`).join('\n') || 'N/A'}

## 🏗️ Architecture
${
  research.architecture
    ? `
- **Frontend:** ${research.architecture.frontend?.join(', ') || 'N/A'}
- **Backend:** ${research.architecture.backend?.join(', ') || 'N/A'}
- **Database:** ${research.architecture.database?.join(', ') || 'N/A'}
- **APIs:** ${research.architecture.apis?.join(', ') || 'N/A'}
`
    : ''
}

## 📁 Files Changed
${code.files?.map((f: any) => `- \`${f.path}\` (${f.language})`).join('\n') || 'N/A'}

---
*This PR was automatically generated by the Multi-Agent Development Workflow Platform*
`;
  }
}
