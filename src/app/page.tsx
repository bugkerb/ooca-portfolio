'use client';

import { WorkflowList } from '@/components/workflow/WorkflowList';
import { WorkflowCreator } from '@/components/workflow/WorkflowCreator';
import { DashboardStats } from '@/components/workflow/DashboardStats';
import { Button } from '@/components/ui/button';
import { Sparkles, Github, Zap, Shield } from 'lucide-react';

export default function Home() {
  const runDemo = async () => {
    try {
      const res = await fetch('/api/demo', { method: 'POST' });
      const data = await res.json();
      alert(data.message);
    } catch (error) {
      alert('Failed to start demo');
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-primary rounded-lg">
                <Sparkles className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-xl font-bold">Multi-Agent Workflow Platform</h1>
                <p className="text-sm text-muted-foreground">AI-Augmented Development</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={runDemo}>
                <Zap className="w-4 h-4 mr-2" />
                Run Demo
              </Button>
              <Button variant="outline" size="sm" asChild>
                <a
                  href="https://github.com"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Github className="w-4 h-4 mr-2" />
                  GitHub
                </a>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Dashboard</h2>
          <p className="text-muted-foreground">
            Orchestrate AI agents to automate your development workflow
          </p>
        </div>

        {/* Stats */}
        <DashboardStats />

        {/* Grid Layout */}
        <div className="grid gap-6 lg:grid-cols-3 mt-8">
          <div className="lg:col-span-2">
            <WorkflowList />
          </div>
          <div>
            <WorkflowCreator />
          </div>
        </div>

        {/* Features Section */}
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          <div className="p-6 border rounded-lg">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/20 rounded-lg w-fit mb-4">
              <Sparkles className="w-6 h-6 text-blue-600" />
            </div>
            <h3 className="font-semibold mb-2">AI-Powered Agents</h3>
            <p className="text-sm text-muted-foreground">
              Three specialized agents working together: Research, Code, and Review
            </p>
          </div>

          <div className="p-6 border rounded-lg">
            <div className="p-3 bg-green-100 dark:bg-green-900/20 rounded-lg w-fit mb-4">
              <Shield className="w-6 h-6 text-green-600" />
            </div>
            <h3 className="font-semibold mb-2">Security First</h3>
            <p className="text-sm text-muted-foreground">
              Automated security reviews, code sanitization, and vulnerability detection
            </p>
          </div>

          <div className="p-6 border rounded-lg">
            <div className="p-3 bg-purple-100 dark:bg-purple-900/20 rounded-lg w-fit mb-4">
              <Github className="w-6 h-6 text-purple-600" />
            </div>
            <h3 className="font-semibold mb-2">Auto PR Creation</h3>
            <p className="text-sm text-muted-foreground">
              Automatically create GitHub PRs with AI-generated code and review comments
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
