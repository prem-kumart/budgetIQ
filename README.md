# NYC Budget Explorer

A full-stack RAG (Retrieval-Augmented Generation) app that lets anyone ask plain-English questions about New York City's FY2027 budget and get clear, cited answers with automatic data visualizations.

![NYC Budget Explorer](https://img.shields.io/badge/NYC-Budget%20Explorer-blue) ![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-green) ![React](https://img.shields.io/badge/React-18-61DAFB) ![Qdrant](https://img.shields.io/badge/Qdrant-vector%20store-red)

---

## What it does

- Ask questions like *"How much does the NYPD spend by category?"* or *"Which agency has the largest capital budget?"*
- Gets back a plain-English answer plus an auto-generated bar, pie, or grouped bar chart
- Covers two datasets: **FY2027 Expense Budget** (agency operating costs) and **FY2027 Capital Budget** (infrastructure & construction)
- Sidebar prompt library with 27 pre-built questions organized by topic — click to send instantly
- Export any conversation to PDF

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Tailwind CSS, Recharts |
| Backend | FastAPI (Python 3.11+) |
| LLM | OpenAI GPT-4o |
| Embeddings | OpenAI `text-embedding-3-small` |
| Vector Store | Qdrant (via Docker) |
| Infrastructure | Docker Compose |

---

## Project Structure

```
civic-voice/
├── backend/
│   ├── main.py          # FastAPI routes (/ask, /ingest, /status)
│   ├── chain.py         # RAG chain — retrieval + GPT-4o
│   ├── ingest.py        # CSV → embed → Qdrant upsert
│   ├── retriever.py     # Qdrant semantic search
│   ├── models.py        # Pydantic schemas
│   ├── config.py        # Env-var config
│   └── data/
│       ├── capital-budget.csv
│       └── expense-budget-2027.csv
├── frontend/
│   └── src/
│       ├── App.tsx
│       ├── components/
│       │   ├── ChatPanel.tsx        # Chat input, messages, dataset toggle
│       │   ├── PromptSidebar.tsx    # Categorized prompt library
│       │   ├── MessageBubble.tsx    # Answer + chart renderer
│       │   ├── SourceCards.tsx      # Retrieved source records
│       │   └── charts/
│       │       ├── BarChartViz.tsx
│       │       ├── PieChartViz.tsx
│       │       ├── GroupedBarViz.tsx
│       │       └── ChartRouter.tsx
│       └── types/budget.ts
├── docker-compose.yml
└── .env
```

---

## Getting Started

### Prerequisites

- [Docker](https://www.docker.com/) and Docker Compose
- [Node.js](https://nodejs.org/) 18+
- An [OpenAI API key](https://platform.openai.com/api-keys)

### 1. Clone and configure

```bash
git clone https://github.com/your-username/civic-voice.git
cd civic-voice
```

Create a `.env` file in the root:

```env
OPENAI_API_KEY=sk-...
```

### 2. Start the backend and Qdrant

```bash
docker-compose up --build
```

This starts:
- **Qdrant** vector database on `localhost:6333`
- **FastAPI** backend on `localhost:8000`

### 3. Ingest the budget data

Once the containers are running, trigger data ingestion — this embeds both CSV files into Qdrant:

```bash
curl -X POST http://localhost:8000/api/ingest
```

Or click the **"Ingest Data"** button in the UI. Ingestion runs in the background and takes about 1–2 minutes.

### 4. Start the frontend

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

---

## Usage

**Dataset toggle** — switch between Capital, Expense, or Both before asking a question.

**Prompt sidebar** — click any pre-built question to send it instantly. Organized by topic:

| Category | Examples |
|---|---|
| Top Agency Spending | Top 10 agencies by adopted budget |
| NYPD & Public Safety | Spending by object class, overtime |
| Spending Breakdown | PS vs OTPS split, contractual services |
| Top Capital Projects | Largest FY2027 capital investments |
| Infrastructure | Bridge rehab, court facilities |
| Funding Sources | City vs federal vs state breakdown |
| Cross-Dataset | Agencies in both budgets |

**Export PDF** — saves the full conversation with charts to a PDF file.

---

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/ingest` | Embed both CSVs into Qdrant |
| `GET` | `/api/status` | Record counts and budget totals |
| `POST` | `/api/ask` | Ask a question, returns answer + chart |
| `GET` | `/api/agencies` | List all agencies in a dataset |
| `GET` | `/health` | Health check |

**Ask request body:**
```json
{
  "question": "Top 10 agencies by expense budget",
  "dataset": "expense"
}
```

**Ask response:**
```json
{
  "answer": "The top agency by expense budget is...",
  "viz": { "viz_type": "bar", "title": "...", "data": [...] },
  "sources": [...],
  "dataset_used": "expense"
}
```

---

## Data

| Dataset | Rows | Coverage |
|---|---|---|
| `expense-budget-2027.csv` | ~100k+ | Agency operating costs by object class, PS/OTPS |
| `capital-budget.csv` | 558 | Infrastructure projects, 4-year funding plans |

Both files are NYC Open Data exports published February 2026 for Fiscal Year 2027.

---

## Environment Variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `OPENAI_API_KEY` | Yes | — | OpenAI API key |
| `QDRANT_HOST` | No | `localhost` | Qdrant hostname |
| `QDRANT_PORT` | No | `6333` | Qdrant port |
| `LLM_MODEL` | No | `gpt-4o` | OpenAI model |
| `EMBEDDING_MODEL` | No | `text-embedding-3-small` | Embedding model |
| `TOP_K` | No | `15` | Number of chunks retrieved per query |

---

## License

MIT
