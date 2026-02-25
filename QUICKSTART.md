# Quick Start Guide

Get the Multi-Agent Development Workflow Platform up and running in 5 minutes.

## Prerequisites

- Node.js 18+ installed
- MongoDB (local or Atlas account)
- OpenAI API key

## 1. Clone and Install

```bash
cd ooca-portfolio
npm install
```

## 2. Configure Environment

```bash
cp .env.example .env
```

Edit `.env` with minimal config:

```env
MONGODB_URI=mongodb://localhost:27017/ooca-portfolio
OPENAI_API_KEY=your-openai-api-key-here
GITHUB_TOKEN=your-github-token-here
GITHUB_OWNER=your-username
GITHUB_REPO=your-repo-name
```

**Note**: You can leave GitHub variables empty initially. The platform will work without PR creation.

## 3. Start MongoDB

### Local MongoDB
```bash
# macOS (with Homebrew)
brew services start mongodb-community

# Linux
sudo systemctl start mongod

# Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### MongoDB Atlas
1. Create free account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a cluster (free tier)
3. Get connection string
4. Add IP whitelist (0.0.0.0/0 for testing)
5. Update `MONGODB_URI` in `.env`

## 4. Start the Backend

Terminal 1:
```bash
npm run dev:server
```

You should see:
```
[Server] Connected to MongoDB
[Server] Server running on port 3001
[Server] WebSocket server ready
```

## 5. Start the Frontend

Terminal 2:
```bash
npm run dev
```

You should see:
```
ready - started server on 0.0.0.0:3000, url: http://localhost:3000
```

## 6. Open the App

Navigate to [http://localhost:3000](http://localhost:3000)

## Running the Demo

1. Click the **"Run Demo"** button in the header
2. Wait 2-5 minutes for the workflow to complete
3. View the results in the workflow list

The demo will:
- Research user authentication requirements
- Generate a complete REST API with JWT auth
- Review the code for security issues
- Optionally create a GitHub PR (if credentials configured)

## Creating Your Own Workflow

1. Click **"Create New Workflow"**
2. Fill in:
   - **Name**: e.g., "E-commerce Checkout"
   - **Description**: Describe what you want to build
   - **Agents**: Select Research, Code, Review
   - **Requirements**: One per line
   - **Constraints**: Tech stack, limitations, etc.
3. Click **"Create Workflow"**

## Troubleshooting

### MongoDB Connection Failed
```bash
# Check if MongoDB is running
pgrep -l mongod

# Check connection string format
mongodb://localhost:27017/dbname
```

### OpenAI API Key Invalid
- Verify key starts with `sk-`
- Check key has API access
- Check billing is enabled

### Port Already in Use
```bash
# Kill process on port 3000
lsof -ti:3000 | xargs kill -9

# Kill process on port 3001
lsof -ti:3001 | xargs kill -9
```

### Dependencies Not Found
```bash
rm -rf node_modules package-lock.json
npm install
```

## Next Steps

- [ ] Configure GitHub for PR automation
- [ ] Set up production MongoDB Atlas
- [ ] Deploy to GCP Cloud Run
- [ ] Customize agent prompts
- [ ] Add custom integrations

## Need Help?

- Check the [README.md](README.md) for detailed documentation
- Review [ARCHITECTURE.md](ARCHITECTURE.md) for system design
- See [SECURITY.md](SECURITY.md) for security practices

## Useful Commands

```bash
# Type checking
npm run type-check

# Linting
npm run lint

# Build for production
npm run build

# Start production server
npm start

# Start backend in production
npm run start:server
```

---

**Happy Building! 🚀**
