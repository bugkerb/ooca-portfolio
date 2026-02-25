import { Octokit } from '@octokit/rest';
import { GitHubPR } from '../models/GitHubPR';

export class GitHubService {
  private octokit: Octokit;
  private owner: string;
  private repo: string;

  constructor(token: string, owner: string, repo: string) {
    this.octokit = new Octokit({ auth: token });
    this.owner = owner;
    this.repo = repo;
  }

  /**
   * Create a pull request
   */
  async createPullRequest(options: {
    title: string;
    body: string;
    head: string;
    base?: string;
  }): Promise<{ number: number; html_url: string }> {
    const { data } = await this.octokit.rest.pulls.create({
      owner: this.owner,
      repo: this.repo,
      title: options.title,
      body: options.body,
      head: options.head,
      base: options.base || 'main',
    });

    return { number: data.number, html_url: data.html_url };
  }

  /**
   * Create a branch
   */
  async createBranch(branchName: string, baseBranch: string = 'main'): Promise<void> {
    // Get the SHA of the base branch
    const { data: refData } = await this.octokit.rest.git.getRef({
      owner: this.owner,
      repo: this.repo,
      ref: `heads/${baseBranch}`,
    });

    const sha = refData.object.sha;

    // Create the new branch
    await this.octokit.rest.git.createRef({
      owner: this.owner,
      repo: this.repo,
      ref: `refs/heads/${branchName}`,
      sha,
    });
  }

  /**
   * Create or update a file
   */
  async createOrUpdateFile(options: {
    path: string;
    content: string;
    message: string;
    branch?: string;
    sha?: string;
  }): Promise<void> {
    const contentBase64 = Buffer.from(options.content).toString('base64');

    if (options.sha) {
      await this.octokit.rest.repos.createOrUpdateFileContents({
        owner: this.owner,
        repo: this.repo,
        path: options.path,
        message: options.message,
        content: contentBase64,
        sha: options.sha,
        branch: options.branch,
      });
    } else {
      await this.octokit.rest.repos.createOrUpdateFileContents({
        owner: this.owner,
        repo: this.repo,
        path: options.path,
        message: options.message,
        content: contentBase64,
        branch: options.branch,
      });
    }
  }

  /**
   * Commit multiple files
   */
  async commitFiles(options: {
    files: Array<{ path: string; content: string }>;
    message: string;
    branch: string;
  }): Promise<void> {
    // Get the latest commit SHA
    const { data: refData } = await this.octokit.rest.git.getRef({
      owner: this.owner,
      repo: this.repo,
      ref: `heads/${options.branch}`,
    });

    const commitSha = refData.object.sha;

    // Get the commit to get tree SHA
    const { data: commitData } = await this.octokit.rest.git.getCommit({
      owner: this.owner,
      repo: this.repo,
      commit_sha: commitSha,
    });

    // Create a tree with all files
    const tree = options.files.map((file) => ({
      path: file.path,
      mode: '100644' as const,
      type: 'blob' as const,
      content: file.content,
    }));

    const { data: treeData } = await this.octokit.rest.git.createTree({
      owner: this.owner,
      repo: this.repo,
      tree,
      base_tree: commitData.tree.sha,
    });

    // Create a commit
    const { data: newCommit } = await this.octokit.rest.git.createCommit({
      owner: this.owner,
      repo: this.repo,
      message: options.message,
      tree: treeData.sha,
      parents: [commitSha],
    });

    // Update the branch reference
    await this.octokit.rest.git.updateRef({
      owner: this.owner,
      repo: this.repo,
      ref: `heads/${options.branch}`,
      sha: newCommit.sha,
    });
  }

  /**
   * Add a comment to a pull request
   */
  async addPRComment(prNumber: number, body: string): Promise<void> {
    await this.octokit.rest.issues.createComment({
      owner: this.owner,
      repo: this.repo,
      issue_number: prNumber,
      body,
    });
  }

  /**
   * Get file content
   */
  async getFileContent(path: string, branch?: string): Promise<{ content: string; sha: string } | null> {
    try {
      const { data } = await this.octokit.rest.repos.getContent({
        owner: this.owner,
        repo: this.repo,
        path,
        ref: branch,
      });

      if ('content' in data && 'sha' in data) {
        return {
          content: Buffer.from(data.content, 'base64').toString('utf-8'),
          sha: data.sha,
        };
      }

      return null;
    } catch (error) {
      console.error('Error getting file content:', error);
      return null;
    }
  }

  /**
   * Save PR to database
   */
  async savePRToDB(
    workflowId: string,
    prData: {
      prNumber: number;
      prUrl: string;
      repoOwner: string;
      repoName: string;
      branchName: string;
      title: string;
      body: string;
    },
    reviewScore?: number,
    securityIssues?: string[]
  ): Promise<void> {
    await GitHubPR.create({
      workflowId,
      ...prData,
      status: 'created',
      reviewScore,
      securityIssues,
    });
  }
}
