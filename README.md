# 🤖 Multi-Agent Development Workflow Platform

An AI-augmented full-stack platform that orchestrates multiple AI agents to automate software development workflows. Built with Next.js 14, Node.js, Express, TypeScript, and MongoDB.

## 🚀 Features

### Multi-Agent Orchestration
- **Research Agent**: Analyzes requirements and provides architectural recommendations
- **Code Agent**: Generates production-ready boilerplate code with TypeScript
- **Review Agent**: Performs automated code reviews and security checks

### Security Showcase
- ✅ AI output sanitization and validation
- ✅ Input validation with Zod
- ✅ Rate limiting (API, workflow, and agent-specific)
- ✅ Helmet.js security headers
- ✅ XSS protection
- ✅ Dependency scanning ready (Dependabot integration)

### Workflow Engine
- Sequential and parallel execution modes
- Real-time progress updates via WebSocket
- Automatic GitHub PR creation
- Workflow history and logging

### Tech Stack
- **Frontend**: Next.js 14 + Tailwind CSS + shadcn/ui
- **Backend**: Node.js + Express + TypeScript
- **Database**: MongoDB (Atlas ready)
- **AI**: OpenAI GPT-4 API
- **Orchestration**: Custom Node.js scheduler
- **GitHub**: GitHub API for PR automation
- **Real-time**: Socket.IO
- **Security**: Zod, Helmet, rate-limiting

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (Next.js 14)                     │
│                   Dashboard + UI Components                   │
└────────────────────┬────────────────────────────────────────┘
                     │ WebSocket + REST API
                     ▼
┌─────────────────────────────────────────────────────────────┐
│                 Backend (Express + TypeScript)              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Rate Limiting│  │ Validation   │  │ Error Handler│     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
│  ┌──────────────────────────────────────────────────────┐ │
│  │              Workflow Engine                         │ │
│  │  ┌────────────┐  ┌────────────┐  ┌────────────┐     │ │
│  │  │ Research   │  │   Code     │  │   Review   │     │ │
│  │  │   Agent    │→ │   Agent    │→ │   Agent    │     │ │
│  │  └────────────┘  └────────────┘  └────────────┘     │ │
│  └──────────────────────────────────────────────────────┘ │
└────────────────────┬────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────┐
│              MongoDB + GitHub API + OpenAI API              │
└─────────────────────────────────────────────────────────────┘
```

## 📦 Installation

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- OpenAI API key
- GitHub personal access token

### Setup

1. **Clone the repository**
```bash
git clone <your-repo-url>
cd ooca-portfolio
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up environment variables**
```bash
cp .env.example .env
```

Edit `.env` with your credentials:
```env
MONGODB_URI=mongodb://localhost:27017/ooca-portfolio
OPENAI_API_KEY=your-openai-api-key-here
GITHUB_TOKEN=your-github-token-here
GITHUB_OWNER=your-github-username
GITHUB_REPO=your-repo-name
```

4. **Run the development servers**

Terminal 1 - Backend:
```bash
npm run dev:server
```

Terminal 2 - Frontend:
```bash
npm run dev
```

5. **Open your browser**
Navigate to [http://localhost:3000](http://localhost:3000)

## 🎯 Usage

### Creating a Workflow

1. Click "Create New Workflow"
2. Enter workflow name and description
3. Select agents (Research, Code, Review)
4. Add requirements and constraints
5. Click "Create Workflow"

### Running the Demo

Click the "Run Demo" button in the header to see the platform in action. The demo will:
1. Research user authentication requirements
2. Generate a complete REST API with JWT auth
3. Review the code for security issues
4. Create a GitHub PR (if credentials are configured)

### Workflow Modes

- **Sequential**: Agents run one after another, passing results forward
- **Parallel**: Agents run simultaneously (useful for independent tasks)

## 🔒 Security Features

### Input Validation
```typescript
// Zod schema validation
const UserInputSchema = z.object({
  description: z.string().max(5000).min(10),
  requirements: z.array(z.string().max(500)).max(20),
});

export function validateUserInput(input: any) {
  return UserInputSchema.parse(input);
}
```

### AI Output Sanitization
```typescript
// Sanitize AI responses to prevent code injection
export function sanitizeAIOutput(output: any): any {
  // Remove script tags, event handlers, etc.
  // Validate against Zod schemas
}
```

### Rate Limiting
- API: 100 requests per 15 minutes
- Workflows: 10 executions per hour
- Agent calls: 20 calls per minute

## 📊 API Endpoints

### Workflows
- `GET /api/workflows` - List all workflows
- `GET /api/workflows/:id` - Get workflow details
- `POST /api/workflows` - Create a workflow
- `GET /api/workflows/:id/logs` - Get workflow logs
- `GET /api/workflows/:id/pr` - Get PR details
- `DELETE /api/workflows/:id` - Delete workflow

### Execution
- `POST /api/execute` - Execute a custom workflow
- `POST /api/demo` - Run the demo workflow

### Health
- `GET /health` - Health check endpoint

## 🚀 Deployment

### GCP Cloud Run

1. **Build the Docker image**
```bash
docker build -t ooca-portfolio .
```

2. **Push to Google Container Registry**
```bash
gcloud auth configure-docker
docker tag ooca-portfolio gcr.io/PROJECT_ID/ooca-portfolio
docker push gcr.io/PROJECT_ID/ooca-portfolio
```

3. **Deploy to Cloud Run**
```bash
gcloud run deploy ooca-portfolio \
  --image gcr.io/PROJECT_ID/ooca-portfolio \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

4. **Set environment variables in Cloud Run**

### GitHub Actions CI/CD

```yaml
name: Deploy to Cloud Run

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Deploy to Cloud Run
        run: |
          gcloud run deploy ooca-portfolio \
            --image gcr.io/PROJECT_ID/ooca-portfolio \
            --platform managed
```

## 🧪 Testing

```bash
# Run tests
npm test

# Run with coverage
npm run test:coverage
```

## 📈 Monitoring

The platform includes:
- Workflow execution logs
- Agent performance metrics
- Token usage tracking
- Error reporting

## 🤝 Contributing

Contributions are welcome! Please read our contributing guidelines before submitting PRs.

## 📄 License

MIT License - see LICENSE file for details

## 🙏 Acknowledgments

- OpenAI for GPT-4 API
- Vercel for Next.js
- shadcn for UI components

## 📞 Contact

For questions or support, please open an issue on GitHub.

---

**Built with ❤️ for OOCA Senior AI-Augmented Full-Stack Engineer position**
