'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sparkles, Loader2 } from 'lucide-react';

interface Agent {
  id: string;
  name: string;
  description: string;
}

const AGENTS: Agent[] = [
  { id: 'research', name: 'Research Agent', description: 'Analyze requirements and architecture' },
  { id: 'code', name: 'Code Agent', description: 'Generate boilerplate code' },
  { id: 'review', name: 'Review Agent', description: 'Review code and security' },
];

export function WorkflowCreator() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [selectedAgents, setSelectedAgents] = useState<string[]>(['research', 'code', 'review']);
  const [requirements, setRequirements] = useState('');
  const [constraints, setConstraints] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const toggleAgent = (agentId: string) => {
    setSelectedAgents((prev) =>
      prev.includes(agentId)
        ? prev.filter((a) => a !== agentId)
        : [...prev, agentId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSuccess(false);

    try {
      const res = await fetch('/api/workflows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          description,
          agents: selectedAgents,
          input: {
            description,
            requirements: requirements.split('\n').filter(Boolean),
            constraints: constraints.split('\n').filter(Boolean),
          },
        }),
      });

      const data = await res.json();

      if (data.success) {
        setSuccess(true);
        // Reset form
        setName('');
        setDescription('');
        setRequirements('');
        setConstraints('');
        setSelectedAgents(['research', 'code', 'review']);
      }
    } catch (error) {
      console.error('Failed to create workflow:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="w-5 h-5" />
          Create New Workflow
        </CardTitle>
        <CardDescription>
          Configure a multi-agent workflow for AI-augmented development
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="name" className="text-sm font-medium">
              Workflow Name
            </label>
            <Input
              id="name"
              placeholder="e.g., User Management API"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="mt-1"
            />
          </div>

          <div>
            <label htmlFor="description" className="text-sm font-medium">
              Description
            </label>
            <Textarea
              id="description"
              placeholder="Describe what you want to build..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="mt-1 min-h-[100px]"
            />
          </div>

          <div>
            <label className="text-sm font-medium block mb-2">
              Select Agents
            </label>
            <div className="grid gap-2">
              {AGENTS.map((agent) => (
                <div
                  key={agent.id}
                  onClick={() => toggleAgent(agent.id)}
                  className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                    selectedAgents.includes(agent.id)
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-medium">{agent.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {agent.description}
                      </div>
                    </div>
                    {selectedAgents.includes(agent.id) && (
                      <Badge variant="default">Selected</Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="requirements" className="text-sm font-medium">
              Requirements (one per line)
            </label>
            <Textarea
              id="requirements"
              placeholder="JWT authentication&#10;User CRUD operations&#10;Rate limiting"
              value={requirements}
              onChange={(e) => setRequirements(e.target.value)}
              className="mt-1"
            />
          </div>

          <div>
            <label htmlFor="constraints" className="text-sm font-medium">
              Constraints (one per line)
            </label>
            <Textarea
              id="constraints"
              placeholder="Use TypeScript&#10;Security-first approach&#10;No external dependencies"
              value={constraints}
              onChange={(e) => setConstraints(e.target.value)}
              className="mt-1"
            />
          </div>

          {success && (
            <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <p className="text-sm text-green-800 dark:text-green-200">
                ✓ Workflow created successfully!
              </p>
            </div>
          )}

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating Workflow...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 mr-2" />
                Create Workflow
              </>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
