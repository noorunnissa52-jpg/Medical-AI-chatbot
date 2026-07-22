# MediGuide — Medical AI Chatbot

A general health-information chatbot built with **FastAPI** (backend, powered by the
Anthropic API) and a lightweight **vanilla HTML/CSS/JS** frontend, structured to
deploy directly on **Vercel**.

> ⚠️ **Not a medical device.** This app gives general health information only.
> It does not diagnose, prescribe, or replace a licensed clinician. The backend
> system prompt instructs the model to redirect emergencies to local emergency
> services — but you are responsible for how you deploy and present this tool.

## Project structure

```
medical-ai-chatbot/
├── api/
│   └── index.py        # FastAPI app -> Vercel Python serverless function
├── frontend/
│   ├── index.html       # Chat UI
│   ├── style.css
│   └── script.js
├── pyproject.toml        # Python project metadata / local dev install
├── requirements.txt       # Used by Vercel's Python builder
├── vercel.json            # Vercel build + routing config
├── .env.example
└── README.md
```

## 1. Local development

```bash
# create + activate a virtual env (optional but recommended)
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# install dependencies (from pyproject.toml)
pip install -e .

# set your API key
cp .env.example .env
# then edit .env and paste your real ANTHROPIC_API_KEY

# run the backend
uvicorn api.index:app --reload --port 8000
```

Open `frontend/index.html` with a simple static server (so `fetch` calls to
`/api/chat` resolve against the backend), e.g.:

```bash
cd frontend
python -m http.server 3000
```

If frontend and backend run on different ports locally, either proxy `/api`
requests to port 8000, or temporarily set `API_BASE` in `script.js` to
`http://localhost:8000`.

## 2. Deploy to Vercel

1. Push this project to a GitHub repo (or use the Vercel CLI directly).
2. In the [Vercel dashboard](https://vercel.com/new), import the repo.
3. Vercel will read `vercel.json`:
   - `api/index.py` is built with `@vercel/python` (dependencies installed from
     `requirements.txt`) and served at `/api/*`.
   - Everything in `frontend/` is served as static files at `/`.
4. Add an environment variable in **Project Settings → Environment Variables**:
   - `ANTHROPIC_API_KEY` = your Anthropic API key
   - (optional) `ANTHROPIC_MODEL` = `claude-sonnet-5`
5. Deploy. Your chatbot will be live at `https://<your-project>.vercel.app`.

Or via CLI:

```bash
npm i -g vercel
vercel login
vercel        # first deploy, follow prompts
vercel --prod # promote to production
```

## 3. Customizing

- **System prompt / safety rules**: edit `SYSTEM_PROMPT` in `api/index.py`.
- **Model**: change `ANTHROPIC_MODEL` env var (defaults to `claude-sonnet-5`).
- **Styling**: all design tokens (colors, fonts) are CSS variables at the top
  of `frontend/style.css`.

## Notes on `pyproject.toml` vs `requirements.txt`

Vercel's Python builder installs dependencies from `requirements.txt`, so that
file is the source of truth for deployment. `pyproject.toml` is provided for
clean local development (`pip install -e .`) and standard Python packaging —
keep both in sync when you add dependencies.
