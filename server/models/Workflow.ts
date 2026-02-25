import mongoose, { Schema, Document } from 'mongoose';

export interface IWorkflow extends Document {
  name: string;
  description: string;
  status: 'pending' | 'running' | 'completed' | 'failed';
  agents: string[];
  currentStep: number;
  steps: Array<{
    agent: string;
    status: 'pending' | 'running' | 'completed' | 'failed';
    result?: any;
    error?: string;
    startedAt?: Date;
    completedAt?: Date;
  }>;
  input: any;
  output?: any;
  createdAt: Date;
  updatedAt: Date;
}

const WorkflowSchema = new Schema<IWorkflow>(
  {
    name: { type: String, required: true },
    description: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'running', 'completed', 'failed'],
      default: 'pending',
    },
    agents: [{ type: String, required: true }],
    currentStep: { type: Number, default: 0 },
    steps: [
      {
        agent: { type: String, required: true },
        status: {
          type: String,
          enum: ['pending', 'running', 'completed', 'failed'],
          default: 'pending',
        },
        result: { type: Schema.Types.Mixed },
        error: { type: String },
        startedAt: { type: Date },
        completedAt: { type: Date },
      },
    ],
    input: { type: Schema.Types.Mixed },
    output: { type: Schema.Types.Mixed },
  },
  { timestamps: true }
);

export default mongoose.models.Workflow || mongoose.model<IWorkflow>('Workflow', WorkflowSchema);
