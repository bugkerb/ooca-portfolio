# Architecture Diagram

## System Overview

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           USER INTERFACE LAYER                                │
│                        (Next.js 14 + shadcn/ui)                               │
│                                                                              │
│  ┌─────────────┐  ┌──────────────┐  ┌─────────────────────────────────────┐ │
│  │  Dashboard  │  │  Workflow    │  │         Real-time Updates           │ │
│  │  Stats      │  │  Creator     │  │         (Socket.IO)                 │ │
│  └─────────────┘  └──────────────┘  └─────────────────────────────────────┘ │
└──────────────────────────────────────────────┬───────────────────────────────┘
                                               │ REST API + WebSocket
                                               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           API GATEWAY LAYER                                  │
│                          (Express + TypeScript)                              │
│                                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │  Rate Limit  │  │  Validation  │  │    CORS     │  │    Helmet    │    │
│  │   (IP-based) │  │   (Zod)      │  │  (Allowed)   │  │  (Security)  │    │
│  └──────────────┘  └──────────────┘  └──────────────┘  └──────────────┘    │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                        Request Router                                │   │
│  │  /api/workflows  /api/execute  /api/demo  /health                   │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────┬───────────────────────────────┘
                                               │
                                               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                        WORKFLOW ORCHESTRATION LAYER                          │
│                         (Custom Node.js Engine)                              │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                       Workflow Engine                               │   │
│  │                                                                      │   │
│  │  ┌──────────────────────────────────────────────────────────────┐  │   │
│  │  │              Sequential / Parallel Execution                  │  │   │
│  │  └──────────────────────────────────────────────────────────────┘  │   │
│  │                                                                      │   │
│  │  ┌─────────┐    ┌─────────┐    ┌─────────┐                        │   │
│  │  │ Research│───▶│  Code   │───▶│  Review │                        │   │
│  │  │ Agent   │    │  Agent  │    │  Agent  │                        │   │
│  │  └────┬────┘    └────┬────┘    └────┬────┘                        │   │
│  │       │              │              │                              │   │
│  │       ▼              ▼              ▼                              │   │
│  │  ┌─────────┐    ┌─────────┐    ┌─────────┐                        │   │
│  │  │ MongoDB │    │ MongoDB │    │ MongoDB │                        │   │
│  │  │   Log   │    │   Log   │    │   Log   │                        │   │
│  │  └─────────┘    └─────────┘    └─────────┘                        │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────┬───────────────────────────────┘
                                               │
                                               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                        AI AGENT LAYER (OpenAI GPT-4)                         │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────┐   │
│  │                        Base Agent Class                              │   │
│  │  - OpenAI Integration  - Output Sanitization  - Error Handling         │   │
│  └─────────────────────────────────────────────────────────────────────┘   │
│                                                                              │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐          │
│  │  Research Agent  │  │   Code Agent     │  │  Review Agent    │          │
│  │  - Architecture  │  │  - Code Gen      │  │  - Security Scan  │          │
│  │  - Tech Stack    │  │  - TypeScript     │  │  - Code Quality   │          │
│  │  - Best Practices│  │  - Boilerplate   │  │  - Vulnerability  │          │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘          │
└──────────────────────────────────────────────┬───────────────────────────────┘
                                               │
                                               ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         EXTERNAL INTEGRATIONS                                 │
│                                                                              │
│  ┌──────────────────┐  ┌──────────────────┐  ┌──────────────────┐          │
│  │   MongoDB Atlas  │  │    GitHub API    │  │   OpenAI API     │          │
│  │  - Workflows     │  │  - PR Creation   │  │  - GPT-4 Model   │          │
│  │  - Agent Logs    │  │  - Branch Mgmt   │  │  - Token Usage   │          │
│  │  - PR History    │  │  - Commits       │  │  - Context       │          │
│  └──────────────────┘  └──────────────────┘  └──────────────────┘          │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Data Flow

### Workflow Execution Flow

```
1. User creates workflow
   ↓
2. Frontend POST /api/workflows
   ↓
3. API validates input (Zod)
   ↓
4. Rate limiter check
   ↓
5. Workflow Engine initializes
   ↓
6. Research Agent executes
   - Analyzes requirements
   - Provides architecture recommendations
   - Logs to MongoDB
   ↓
7. Code Agent executes (with Research results)
   - Generates TypeScript code
   - Creates boilerplate
   - Logs to MongoDB
   ↓
8. Review Agent executes (with Code results)
   - Scans for vulnerabilities
   - Validates security
   - Scores code quality
   - Logs to MongoDB
   ↓
9. GitHub Service (if enabled & review passes)
   - Creates branch
   - Commits files
   - Opens PR with review comments
   - Logs to MongoDB
   ↓
10. WebSocket notification
    - Real-time update to frontend
    - Status update
    - PR link
```

### Security Layers

```
User Request
    ↓
[1] Rate Limiting (100 req/15min)
    ↓
[2] CORS Validation
    ↓
[3] Helmet.js Headers
    ↓
[4] Input Sanitization (XSS prevention)
    ↓
[5] Zod Validation (Schema)
    ↓
[6] AI Output Sanitization
    ↓
[7] Database Validation (Mongoose)
    ↓
[8] GitHub Token Scoping
```

## Component Details

### Research Agent
- **Input**: Requirements description, constraints, feature details
- **Output**: Architecture recommendations, tech stack, complexity estimate
- **Prompt Engineering**: Focus on security, scalability, modern practices

### Code Agent
- **Input**: Research results, feature specifications
- **Output**: TypeScript files, installation instructions, usage docs
- **Code Quality**: Strict TypeScript, error handling, validation

### Review Agent
- **Input**: Generated code files
- **Output**: Security scores, vulnerability list, recommendations
- **Security Focus**: SQL injection, XSS, CSRF, auth issues, input validation

## Deployment Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   GCP Cloud Run                         │
│                                                          │
│  ┌─────────────────────────────────────────────────┐   │
│  │               Container Instance                 │   │
│  │                                                 │   │
│  │  ┌─────────────┐  ┌─────────────┐              │   │
│  │  │ Next.js App │  │Express Server│             │   │
│  │  │   :3000     │  │    :3001    │             │   │
│  │  └─────────────┘  └─────────────┘              │   │
│  │                                                 │   │
│  │  ┌───────────────────────────────────────────┐ │   │
│  │  │         Shared node_modules               │ │   │
│  │  └───────────────────────────────────────────┘ │   │
│  └─────────────────────────────────────────────────┘   │
│                        │                               │
│                        ▼                               │
│  ┌───────────────────────────────────────────────────┐ │
│  │     MongoDB Atlas (External Managed Service)      │ │
│  └───────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

## Scaling Considerations

### Horizontal Scaling
- Stateless API server
- Socket.IO adapter for Redis (multi-instance)
- MongoDB connection pooling
- CDN for static assets

### Vertical Scaling
- Increased agent concurrency
- Larger context windows for AI
- Caching for LLM responses

## Monitoring & Observability

### Metrics Tracked
- Workflow execution time
- Agent performance per agent type
- Token usage by agent
- Error rates by type
- GitHub PR success rate

### Logging Strategy
- Structured JSON logs
- Agent execution logs
- API request/response logs
- Error stack traces
- Security events

## Security Measures

### Authentication & Authorization
- JWT-based auth (ready to implement)
- Role-based access control (RBAC)
- API key management
- GitHub token scoping

### Data Protection
- Input validation at all layers
- AI output sanitization
- Secrets management (environment variables)
- TLS encryption in transit
- Database encryption at rest

### Rate Limiting Strategy
- API: 100 req/15min per IP
- Workflows: 10 executions/hour per IP
- Agents: 20 calls/min per IP
- Auth-aware limits (higher for authenticated users)
