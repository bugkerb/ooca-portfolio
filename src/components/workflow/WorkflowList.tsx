'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Clock, 
  GitPullRequest, 
  CheckCircle2, 
  XCircle, 
  Loader2,
  ExternalLink
} from 'lucide-react';

interface Workflow {
  _id: string;
  name: string;
  description: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  agents: string[];
  createdAt: string;
  updatedAt: string;
}

export function WorkflowList() {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');

  useEffect(() => {
    fetchWorkflows();
  }, []);

  const fetchWorkflows = async () => {
    try {
      const res = await fetch('/api/workflows');
      const data = await res.json();
      if (data.success) {
        setWorkflows(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch workflows:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { label: string; variant: any }> = {
      pending: { label: 'Pending', variant: 'secondary' as const },
      running: { label: 'Running', variant: 'default' as const },
      completed: { label: 'Completed', variant: 'default' as const },
      failed: { label: 'Failed', variant: 'destructive' as const },
    };

    const config = variants[status] || variants.pending;

    return (
      <Badge variant={config.variant}>
        {status === 'running' && <Loader2 className="w-3 h-3 mr-1 animate-spin" />}
        {status === 'completed' && <CheckCircle2 className="w-3 h-3 mr-1" />}
        {status === 'failed' && <XCircle className="w-3 h-3 mr-1" />}
        {config.label}
      </Badge>
    );
  };

  const filteredWorkflows = workflows.filter((w) =>
    w.name.toLowerCase().includes(filter.toLowerCase()) ||
    w.description.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Workflows</h2>
        <Input
          placeholder="Search workflows..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="max-w-xs"
        />
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      ) : filteredWorkflows.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center h-64 text-center">
            <GitPullRequest className="w-12 h-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground">No workflows found</p>
            <p className="text-sm text-muted-foreground mt-2">
              Create a new workflow to get started
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredWorkflows.map((workflow) => (
            <WorkflowCard key={workflow._id} workflow={workflow} />
          ))}
        </div>
      )}
    </div>
  );
}

function WorkflowCard({ workflow }: { workflow: Workflow }) {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <CardTitle className="text-lg">{workflow.name}</CardTitle>
            <CardDescription className="mt-1">{workflow.description}</CardDescription>
          </div>
          {getStatusBadge(workflow.status)}
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <Clock className="w-4 h-4" />
              {new Date(workflow.createdAt).toLocaleDateString()}
            </div>
            <div className="flex gap-1">
              {workflow.agents.map((agent) => (
                <Badge key={agent} variant="outline" className="text-xs">
                  {agent}
                </Badge>
              ))}
            </div>
          </div>
          <Button variant="outline" size="sm" className="w-full">
            View Details
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
