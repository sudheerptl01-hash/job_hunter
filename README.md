# ResumeLift AI

ResumeLift AI is a production-oriented SaaS starter for AI-powered resume analysis and job matching.

It is designed to feel premium on the frontend while keeping the backend modular enough for real product growth: authentication, billing, usage limits, multi-provider LLM switching, resume hashing, duplicate-upload reuse, and vector-powered matching are all built in.

User accounts are stored in the application database through SQLAlchemy, and passwords are stored as secure hashes rather than plaintext.

## What Users Get

- Upload a PDF resume with drag-and-drop
- Get an instant resume score
- See strengths, missing skills, and improvement suggestions
- Compare against the general market or a pasted job description
- Reuse prior work when the same resume is uploaded again
- Upgrade from a free tier to paid plans through Stripe
- Sign in with email/password or Google
- Add authenticator-app protection for password sign-in

## Stack

### Frontend

- Next.js App Router
- Tailwind CSS
- shadcn-style UI components
- Auth.js session handling with email/password, Google OAuth, and backend token bridging
- Vercel AI SDK for the in-product AI coach

### Backend

- FastAPI
- LangChain
- Modular services for auth, billing, parsing, embeddings, analysis, and usage

### AI + Search

- Ollama for local chat and embeddings
- Switchable providers for chat and embeddings
- Qdrant for vector search
  - local path for development
  - hosted Qdrant for multi-instance production

### Persistence

- SQLite for local development
- Compatible with production SQL databases through `DATABASE_URL`

### Deployment

- Vercel for the frontend
- Docker + Google Cloud Run for the backend
- GitHub Actions for CI/CD

## Architecture

### Product-facing UX

- Benefit-led messaging instead of technical language
- Instant upload to insight flow
- Free tier with clear upgrade paths
- Pricing and upgrade prompts built into the product

### Backend modules

- `backend/app/api`
  - FastAPI routes and dependency wiring
- `backend/app/services`
  - auth, billing, analysis, embeddings, parsing, usage, entitlements
- `backend/app/db`
  - SQLAlchemy models/session and Qdrant vector access
- `backend/app/utils`
  - hashing, prompt loading, runtime checks
- `backend/prompts`
  - prompt templates kept separate from application code

### Scalability choices

- Duplicate resume uploads are identified by SHA256 hash
- Resume chunks and profile vectors are stored once and reused
- Qdrant can run locally for development or remotely through `QDRANT_URL`
- Relational data is isolated from vector data so the app can scale each independently

## Folder Structure

```text
job_hunter/
├── .dockerignore
├── .env.example
├── .github/workflows/ci-cd.yml
├── .gitignore
├── .python-version
├── Dockerfile
├── README.md
├── docker-compose.yml
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   ├── dependencies.py
│   │   │   ├── router.py
│   │   │   └── routes/
│   │   │       ├── auth.py
│   │   │       ├── billing.py
│   │   │       ├── dashboard.py
│   │   │       ├── health.py
│   │   │       ├── plans.py
│   │   │       └── resumes.py
│   │   ├── db/
│   │   │   ├── models.py
│   │   │   ├── session.py
│   │   │   └── vector_store.py
│   │   ├── services/
│   │   │   ├── auth_service.py
│   │   │   ├── billing_service.py
│   │   │   ├── embedding_service.py
│   │   │   ├── entitlements_service.py
│   │   │   ├── llm_service.py
│   │   │   ├── market_service.py
│   │   │   ├── pdf_parser.py
│   │   │   ├── provider_registry.py
│   │   │   ├── resume_service.py
│   │   │   └── usage_service.py
│   │   ├── utils/
│   │   │   ├── hashing.py
│   │   │   ├── prompt_loader.py
│   │   │   └── runtime.py
│   │   ├── config.py
│   │   ├── main.py
│   │   └── schemas.py
│   ├── data/
│   │   ├── market_roles.json
│   │   ├── qdrant/.gitkeep
│   │   └── uploads/.gitkeep
│   ├── prompts/
│   │   ├── job_match.txt
│   │   ├── resume_analysis.txt
│   │   └── scoring.txt
│   ├── tests/
│   │   ├── conftest.py
│   │   ├── test_auth_service.py
│   │   └── test_hashing.py
│   ├── pyproject.toml
│   └── requirements.txt
└── frontend/
    ├── app/
    │   ├── (marketing)/page.tsx
    │   ├── analysis/[analysisId]/page.tsx
    │   ├── api/auth/[...nextauth]/route.ts
    │   ├── api/coach/route.ts
    │   ├── dashboard/page.tsx
    │   ├── globals.css
    │   ├── layout.tsx
    │   ├── pricing/page.tsx
    │   ├── providers.tsx
    │   ├── sign-in/page.tsx
    │   ├── sign-up/page.tsx
    │   └── upload/page.tsx
    ├── components/
    │   ├── analysis/
    │   ├── auth/
    │   ├── billing/
    │   ├── layout/
    │   ├── ui/
    │   └── upload/
    ├── lib/
    │   ├── api.ts
    │   ├── auth.ts
    │   ├── types.ts
    │   └── utils.ts
    ├── types/next-auth.d.ts
    ├── next.config.mjs
    ├── package.json
    ├── postcss.config.mjs
    ├── tailwind.config.ts
    └── tsconfig.json
```

## Local Development

### 1. Prerequisites

- Python 3.11, 3.12, or 3.13
- Node.js 20+
- `uv`
- Docker
- Ollama

Important:

- Python 3.14 is not supported by the current backend dependency stack.

### 2. Pull local Ollama models

```bash
ollama pull llama3.1:8b
ollama pull nomic-embed-text
```

### 3. Copy environment variables

```bash
cp .env.example .env
```

### 4. Install backend dependencies

```bash
uv venv --python 3.11 .venv
source .venv/bin/activate
uv pip install -r backend/requirements.txt
uv pip install pytest httpx
```

### 5. Install frontend dependencies

```bash
cd frontend
npm install
cd ..
```

### 6. Start the backend

```bash
source .venv/bin/activate
uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8000
```

### 7. Start the frontend

```bash
cd frontend
npm run dev
```

Open:

- Frontend: `http://127.0.0.1:3000`
- Backend docs: `http://127.0.0.1:8000/docs`

## Environment Variables

The main variables are:

- `DATABASE_URL`
  - local default uses SQLite
  - production should use a managed SQL database
- `QDRANT_PATH`
  - local persistent Qdrant path
- `QDRANT_URL`
  - hosted Qdrant endpoint for production
- `QDRANT_API_KEY`
  - hosted Qdrant auth token
- `LLM_PROVIDER`
  - `ollama`, `openai`, or `anthropic`
- `EMBEDDING_PROVIDER`
  - `ollama` or `openai`
- `OLLAMA_*`
  - local or remote Ollama settings
- `OPENAI_*`
  - hosted OpenAI settings
- `ANTHROPIC_*`
  - hosted Anthropic settings
- `GOOGLE_API_KEY`
  - Gemini API key for backend LangChain usage
- `GOOGLE_CHAT_MODEL`
  - backend Gemini model, such as `gemini-2.5-flash`
- `GOOGLE_EMBEDDING_MODEL`
  - backend Gemini embedding model, such as `gemini-embedding-001`
- `GOOGLE_GENERATIVE_AI_API_KEY`
  - frontend AI SDK key for the in-app coach route
- `GOOGLE_CLIENT_ID`
  - Google OAuth client ID for frontend and backend token exchange
- `GOOGLE_CLIENT_SECRET`
  - Google OAuth client secret for NextAuth
- `STRIPE_*`
  - billing configuration
- `NEXTAUTH_*`
  - frontend auth session configuration

## Auth and Billing

### Auth

- User registration and login are handled by the FastAPI backend
- Auth.js manages the frontend session
- API access uses bearer tokens
- Google sign-in is available when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are configured
- Password-based accounts can enable TOTP with PyOTP from the dashboard security card

Important:

- If you previously ran the app without a stable `NEXTAUTH_SECRET`, clear the old auth cookies once before testing the updated session flow.

### Billing

- Free tier is capped by monthly analysis usage
- Paid plans route through Stripe Checkout
- Existing subscribers can open the Stripe Billing Portal
- Stripe webhooks sync subscription status back into the backend

## API Overview

### Register

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "Alex Doe",
    "email": "alex@example.com",
    "password": "secret-pass"
  }'
```

### Upload a resume

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/resumes/upload" \
  -H "Authorization: Bearer <access-token>" \
  -F "file=@/absolute/path/to/resume.pdf"
```

### Analyze against the market

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/resumes/analyze" \
  -H "Authorization: Bearer <access-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "resume_id": "<resume-id>",
    "comparison_mode": "market"
  }'
```

### Analyze against a job description

```bash
curl -X POST "http://127.0.0.1:8000/api/v1/resumes/analyze" \
  -H "Authorization: Bearer <access-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "resume_id": "<resume-id>",
    "comparison_mode": "job_description",
    "job_description": "Paste a full job description here..."
  }'
```

## Docker

### Build backend image

```bash
docker build -t resumelift-backend:local .
```

### Run backend image

```bash
docker run --rm -p 8000:8080 \
  --env-file .env \
  -v "$(pwd)/backend/data:/app/backend/data" \
  resumelift-backend:local
```

### Run backend + frontend together

```bash
docker compose up --build
```

Notes:

- `docker-compose.yml` assumes Ollama is reachable from containers through `host.docker.internal`
- for production-scale vector search, point the backend at a hosted Qdrant instance instead of a local path

## Deployment

### Frontend

- Deploy `frontend/` to Vercel
- Set `BACKEND_API_URL`, `NEXT_PUBLIC_API_BASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `GOOGLE_CLIENT_ID`, and `GOOGLE_CLIENT_SECRET`

### Backend

- Build the Docker image from the repo root
- Deploy to Cloud Run
- Use:
  - a managed SQL database via `DATABASE_URL`
  - hosted Qdrant via `QDRANT_URL`
  - either Ollama on reachable infrastructure or a hosted LLM provider

### CI/CD

GitHub Actions already runs:

- backend tests
- backend bytecode compilation
- frontend build
- backend Docker build
- optional Vercel deploy
- optional Cloud Run deploy

## Provider Strategy

### Local development

- `LLM_PROVIDER=ollama`
- `EMBEDDING_PROVIDER=ollama`

### Hosted production

- keep the provider interface unchanged
- switch env vars to a hosted chat provider and hosted embeddings
- use hosted Qdrant rather than filesystem-backed local storage

### Google Gemini production profile

- `LLM_PROVIDER=google`
- `EMBEDDING_PROVIDER=google`
- `GOOGLE_API_KEY=<your-gemini-api-key>`
- `GOOGLE_CHAT_MODEL=gemini-2.5-flash`
- `GOOGLE_EMBEDDING_MODEL=gemini-embedding-001`
- `GOOGLE_GENERATIVE_AI_API_KEY=<same-key-or-dedicated-frontend-key>`

That means the code stays the same while the deployment profile changes.

## Container Build

### Backend image

```bash
docker build -t resumelift-backend:local .
```

### Frontend image

```bash
docker build -f frontend/Dockerfile -t resumelift-frontend:local .
```

## Kubernetes Deployment

The repo now includes:

- `k8s/namespace.yaml`
- `k8s/configmap.yaml`
- `k8s/secrets.example.yaml`
- `k8s/backend-deployment.yaml`
- `k8s/backend-service.yaml`
- `k8s/frontend-deployment.yaml`
- `k8s/frontend-service.yaml`
- `k8s/ingress.yaml`

Typical rollout order:

```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/backend-deployment.yaml
kubectl apply -f k8s/backend-service.yaml
kubectl apply -f k8s/frontend-deployment.yaml
kubectl apply -f k8s/frontend-service.yaml
kubectl apply -f k8s/ingress.yaml
```

Create secrets before rollout:

```bash
kubectl create secret generic resumelift-secrets \
  --namespace resumelift \
  --from-literal=JWT_SECRET_KEY=replace-me \
  --from-literal=NEXTAUTH_SECRET=replace-me \
  --from-literal=GOOGLE_API_KEY=replace-me \
  --from-literal=GOOGLE_GENERATIVE_AI_API_KEY=replace-me \
  --from-literal=GOOGLE_CLIENT_ID=replace-me \
  --from-literal=GOOGLE_CLIENT_SECRET=replace-me
```

## CI/CD Options

The repo now includes three deployment paths:

- GitHub Actions in `.github/workflows/ci-cd.yml`
- GitLab CI in `.gitlab-ci.yml`
- Jenkins pipeline in `Jenkinsfile`

### GitLab CI

The GitLab pipeline:

- runs backend tests
- builds the frontend
- builds backend and frontend images
- pushes both images to Artifact Registry
- deploys to GKE

Expected GitLab variables include:

- `GCP_SERVICE_ACCOUNT_KEY`
- `GCP_PROJECT_ID`
- `GAR_LOCATION`
- `GAR_REPOSITORY`
- `GKE_CLUSTER_NAME`
- `GKE_REGION`
- `JWT_SECRET_KEY`
- `NEXTAUTH_SECRET`
- `GOOGLE_API_KEY`
- `GOOGLE_GENERATIVE_AI_API_KEY`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`

### Jenkins

The Jenkins pipeline:

- runs backend tests
- builds the frontend
- builds and pushes both images
- deploys to GKE with `kubectl`

You will need Jenkins credentials configured for:

- GCP service account JSON
- project and registry identifiers
- Kubernetes deploy secrets

## Verification

The current repo has been verified with:

- `pytest backend/tests`
- `python3 -m compileall backend/app backend/tests`
- `npm run build` in `frontend/`
- live backend smoke tests for:
  - register
  - login
  - dashboard
  - upload
  - market analysis
  - job-description analysis
  - duplicate upload reuse
  - cached analysis reuse
