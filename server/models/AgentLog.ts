import mongoose, { Schema, Document } from 'mongoose';

export interface IAgentLog extends Document {
  workflowId: mongoose.Types.ObjectId;
  agent: string;
  step: string;
  status: 'started' | 'completed' | 'failed';
  input: any;
  output?: any;
  error?: string;
  duration: number;
  tokensUsed?: number;
  createdAt: Date;
}

const AgentLogSchema = new Schema<IAgentLog>(
  {
    workflowId: { type: Schema.Types.ObjectId, ref: 'Workflow', required: true },
    agent: { type: String, required: true },
    step: { type: String, required: true },
    status: {
      type: String,
      enum: ['started', 'completed', 'failed'],
      required: true,
    },
    input: { type: Schema.Types.Mixed },
    output: { type: Schema.Types.Mixed },
    error: { type: String },
    duration: { type: Number, required: true },
    tokensUsed: { type: Number },
  },
  { timestamps: true }
);

export default mongoose.models.AgentLog || mongoose.model<IAgentLog>('AgentLog', AgentLogSchema);
