import mongoose, { Schema, Document } from 'mongoose';

export interface IGitHubPR extends Document {
  workflowId: mongoose.Types.ObjectId;
  prNumber?: number;
  prUrl?: string;
  repoOwner: string;
  repoName: string;
  branchName: string;
  title: string;
  body: string;
  status: 'pending' | 'created' | 'merged' | 'closed' | 'failed';
  reviewScore?: number;
  securityIssues?: string[];
  createdAt: Date;
  updatedAt: Date;
}

const GitHubPRSchema = new Schema<IGitHubPR>(
  {
    workflowId: { type: Schema.Types.ObjectId, ref: 'Workflow', required: true },
    prNumber: { type: Number },
    prUrl: { type: String },
    repoOwner: { type: String, required: true },
    repoName: { type: String, required: true },
    branchName: { type: String, required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    status: {
      type: String,
      enum: ['pending', 'created', 'merged', 'closed', 'failed'],
      default: 'pending',
    },
    reviewScore: { type: Number },
    securityIssues: [{ type: String }],
  },
  { timestamps: true }
);

export default mongoose.models.GitHubPR || mongoose.model<IGitHubPR>('GitHubPR', GitHubPRSchema);
