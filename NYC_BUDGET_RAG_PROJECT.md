# NYC Budget RAG — Project Specification

## Overview

A full-stack RAG (Retrieval-Augmented Generation) application that lets users ask natural language questions about NYC government spending. The backend ingests two CSV files (capital budget and expense budget), embeds them into a vector store, and uses semantic retrieval + OpenAI GPT to answer queries with cited budget records. The frontend renders a React + TypeScript chat UI with **dynamic data visualizations** — every response that contains structured data automatically renders the appropriate chart alongside the text answer.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, TailwindCSS, Recharts |
| Backend | FastAPI (Python 3.11+) |
| Embeddings | OpenAI `text-embedding-3-small` |
| Vector Store | Qdrant (Docker) |
| LLM | OpenAI `gpt-4o` via `openai` Python SDK |
| Orchestration | LangChain |
| Data | Two local CSV files (capital-budget.csv, expense-budget-2027.csv) |
| Infrastructure | Docker Compose (Qdrant + FastAPI) |

---

## Project Structure

```
nyc-budget-rag/
├── backend/
│   ├── main.py                  # FastAPI app, CORS, route registration
│   ├── ingest.py                # CSV → chunk → embed → Qdrant upsert
│   ├── retriever.py             # Qdrant similarity search
│   ├── chain.py                 # LangChain RAG chain → OpenAI GPT
│   ├── models.py                # Pydantic request/response schemas
│   ├── config.py                # Env vars, constants
│   ├── requirements.txt
│   └── data/
│       ├── capital-budget.csv
│       └── expense-budget-2027.csv
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ChatPanel.tsx        # Main chat interface
│   │   │   ├── MessageBubble.tsx    # Text answer + viz renderer
│   │   │   ├── SourceCards.tsx      # Retrieved record display
│   │   │   ├── charts/
│   │   │   │   ├── BarChartViz.tsx
│   │   │   │   ├── PieChartViz.tsx
│   │   │   │   ├── GroupedBarViz.tsx
│   │   │   │   └── ChartRouter.tsx  # Picks correct chart from viz_type
│   │   │   └── DatasetBadge.tsx
│   │   ├── api/
│   │   │   └── client.ts
│   │   ├── types/
│   │   │   └── budget.ts
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── package.json
│   ├── tsconfig.json
│   └── tailwind.config.js
├── docker-compose.yml
└── .env
```

---

## Data Schema

### capital-budget.csv — 558 rows, 11 columns

| Column | Type | Description | Example |
|---|---|---|---|
| `Published Date` | int | Publication date (YYYYMMDD) | `20260217` |
| `Project Type` | str | Short agency code | `AG` |
| `Project Type Name` | str | Full agency name | `DEPARTMENT FOR THE AGING` |
| `Budget Line` | str | Unique budget line ID | `AG 0001` |
| `Budget Line Title` | str | Description of project | `IMPROVEMENTS TO PROPERTY...` |
| `Funding Type` | str | C/S/F/E/P (City/State/Federal/etc) | `C` |
| `First Fiscal Year` | int | Starting fiscal year | `2027` |
| `Fiscal Year 1 Amount` | str | Adopted amount FY1 (comma-formatted) | `2,916,763` |
| `Fiscal Year 2 Amount` | str | Adopted amount FY2 | `0` |
| `Fiscal Year 3 Amount` | str | Adopted amount FY3 | `223,000` |
| `Fiscal Year 4 Amount` | str | Adopted amount FY4 | `1,267,000` |

**Funding Type codes:**
- `C` = City funds
- `S` = State funds
- `F` = Federal funds
- `E` = Enterprise / revenue
- `P` = Private

**38 unique project types** (agencies), all FY2027.

### expense-budget-2027.csv — 31,881 rows, 26 columns

| Column | Type | Description | Example |
|---|---|---|---|
| `Publication Date` | int | YYYYMMDD | `20260217` |
| `Fiscal Year` | int | Always 2027 | `2027` |
| `Agency Number` | int | Agency ID | `56` |
| `Agency Name` | str | Agency name | `POLICE DEPARTMENT` |
| `Unit Appropriation Number` | int | Sub-unit ID | `10` |
| `Unit Appropriation Name` | str | Sub-unit name | `PATROL - PS` |
| `Budget Code Number` | str | Budget code | `042A` |
| `Budget Code Name` | str | Precinct/division name | `FORTY-SECOND PCT` |
| `Object Class Number` | int | Expense category ID | `4` |
| `Object Class Name` | str | Expense category | `ADDITIONAL GROSS PAY` |
| `Object Code` | int | Specific object code | `45` |
| `Object Code Name` | str | Specific line item | `HOLIDAY PAY` |
| `Intra-City Purchase Code` | str | Nullable | `NaN` |
| `Responsibility Center Code` | str | Nullable | `NaN` |
| `Responsibility Center Name` | str | Nullable | `NaN` |
| `Personal Service/OTPS Indicator` | str | P=Personal Service, O=Other | `P` |
| `Financial Plan Savings Flag` | str | Y/N | `N` |
| `Adopted Budget Amount` | str | Adopted budget (comma-formatted) | `1,045,222` |
| `Current Modified Budget Amount` | str | Modified budget | `1,045,222` |
| `Financial Plan Amount` | str | Financial plan | `1,048,219` |
| `Adopted Budget Position` | int | Headcount adopted | `0` |
| `Current Modified Budget Position` | int | Headcount modified | `0` |
| `Financial Plan Position` | int | Headcount plan | `0` |
| `Adopted Budget - Number of Contracts` | int | Contract count adopted | `0` |
| `Current Modified Budget - Number of Contracts` | int | Contract count modified | `0` |
| `Financial Plan - Number of Contracts` | int | Contract count plan | `0` |

**143 unique agencies**, **15 object classes**, FY2027 only.

**Object Class Names:** ADDITIONAL GROSS PAY, CONTRACTUAL SERVICES, SUPPLIES AND MATERIALS, OTHER SERVICES AND CHARGES, UNSALARIED, AMOUNTS TO BE SCHEDULED, FULL TIME SALARIED, PROPERTY AND EQUIPMENT, FIXED & MISCELLANEOUS CHARGES, FRINGE BENEFITS, OTHER SALARIED, TRANSFERS FOR DEBT SERVICE, SOCIAL SERVICES, MISCELLANEOUS EXPENSE, OTPS HOLDING CODES

---

## Visualization System

### Design Philosophy

Every question that involves comparisons, rankings, distributions, or multi-year data should render a chart **alongside** the text answer — not instead of it. The LLM is explicitly prompted to return a structured `viz` payload in addition to its prose answer whenever the query warrants a visual. The frontend inspects `viz_type` from the response and routes to the correct Recharts component.

### LLM Response Format

The system prompt instructs GPT-4o to always return a **JSON envelope** with two keys: `answer` (prose) and `viz` (optional structured chart data). The backend parses this and passes both fields to the frontend.

**System prompt addition for visualization (included in `chain.py` SYSTEM_PROMPT):**

```
RESPONSE FORMAT RULES (critical — always follow):
Return your response as a JSON object with exactly this structure:

{
  "answer": "<your prose answer here>",
  "viz": <see below> or null
}

Set viz to null when the question is purely factual with a single value (e.g. "What is the budget for X?").
Set viz to a chart object when the question involves ranking, comparison, distribution, breakdown, or multi-year data.

VIZ SCHEMAS — pick the correct one:

1. RANKING / COMPARISON (bar chart) — use when comparing amounts across agencies, programs, or categories:
{
  "viz_type": "bar",
  "title": "<chart title>",
  "x_label": "<axis label e.g. Agency>",
  "y_label": "<axis label e.g. Adopted Budget ($)>",
  "unit": "dollars",
  "data": [
    { "name": "<label>", "value": <number> },
    ...
  ]
}

2. DISTRIBUTION / SHARE (pie chart) — use when showing proportional breakdown (funding sources, PS vs OTPS, object class share):
{
  "viz_type": "pie",
  "title": "<chart title>",
  "unit": "dollars",
  "data": [
    { "name": "<label>", "value": <number> },
    ...
  ]
}

3. MULTI-YEAR / MULTI-SERIES (grouped bar chart) — use when comparing multiple values per entity (e.g. capital FY1 vs FY2 vs FY3 vs FY4 per agency):
{
  "viz_type": "grouped_bar",
  "title": "<chart title>",
  "x_label": "<axis label>",
  "y_label": "<axis label>",
  "unit": "dollars",
  "series": ["FY1", "FY2", "FY3", "FY4"],
  "data": [
    { "name": "<agency>", "FY1": <number>, "FY2": <number>, "FY3": <number>, "FY4": <number> },
    ...
  ]
}

RULES for viz data:
- All monetary values must be raw numbers (no commas, no $ sign) — e.g. 1045222 not "1,045,222"
- Limit bar/pie data to max 10 items — pick the top N by value if more exist
- For grouped_bar limit to max 8 agencies/entities
- Truncate long names to 25 characters max
- Always sort data descending by primary value
- Only include non-zero values
```

### Visualization Decision Table

| Query pattern | viz_type | Example query |
|---|---|---|
| "top N agencies by..." | `bar` | "Top 5 agencies by expense budget" |
| "how much does X spend on..." | `bar` | "NYPD spending by object class" |
| "what percentage / share..." | `pie` | "Funding type breakdown for capital budget" |
| "PS vs OTPS breakdown" | `pie` | "Personal service vs other spending" |
| "compare FY1 FY2 FY3 FY4" | `grouped_bar` | "Capital funding across fiscal years by agency" |
| "breakdown of X by category" | `bar` or `pie` | "Object class breakdown for education" |
| "which agency..." (single answer) | `null` | "Which agency manages water supply?" |
| "what is the budget for..." (single) | `null` | "What is the NYPD adopted budget?" |

### Example Visualization Outputs (real data from CSVs)

**"Top 5 agencies by expense budget" → bar chart**
```json
{
  "viz_type": "bar",
  "title": "Top 5 NYC Agencies by FY2027 Adopted Expense Budget",
  "x_label": "Agency",
  "y_label": "Adopted Budget ($)",
  "unit": "dollars",
  "data": [
    { "name": "Dept of Education", "value": 34996590000 },
    { "name": "Miscellaneous", "value": 15528800000 },
    { "name": "Dept of Social Services", "value": 11974310000 },
    { "name": "Pension Contributions", "value": 10478680000 },
    { "name": "Police Department", "value": 6276536000 }
  ]
}
```

**"Capital budget funding source breakdown" → pie chart**
```json
{
  "viz_type": "pie",
  "title": "Capital Budget FY1 by Funding Source",
  "unit": "dollars",
  "data": [
    { "name": "City", "value": 20141250000 },
    { "name": "Enterprise", "value": 5551048000 },
    { "name": "State", "value": 185635200 },
    { "name": "Federal", "value": 143678700 },
    { "name": "Private", "value": 91560760 }
  ]
}
```

**"Capital investment across fiscal years for top agencies" → grouped bar**
```json
{
  "viz_type": "grouped_bar",
  "title": "Capital Investment FY1–FY4 for Top Agencies",
  "x_label": "Agency",
  "y_label": "Amount ($)",
  "unit": "dollars",
  "series": ["FY1", "FY2", "FY3", "FY4"],
  "data": [
    { "name": "Correction", "FY1": 5741844000, "FY2": 3200000000, "FY3": 2900000000, "FY4": 1800000000 },
    { "name": "Housing & Dev", "FY1": 4193235000, "FY2": 3800000000, "FY3": 3100000000, "FY4": 2700000000 },
    { "name": "Education", "FY1": 4054793000, "FY2": 3600000000, "FY3": 3200000000, "FY4": 2900000000 }
  ]
}
```

---

## Backend Implementation

### config.py

```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    openai_api_key: str
    qdrant_host: str = "localhost"
    qdrant_port: int = 6333
    embedding_model: str = "text-embedding-3-small"
    llm_model: str = "gpt-4o"
    capital_csv: str = "data/capital-budget.csv"
    expense_csv: str = "data/expense-budget-2027.csv"
    capital_collection: str = "nyc_capital_budget"
    expense_collection: str = "nyc_expense_budget"
    top_k: int = 15

    class Config:
        env_file = ".env"

settings = Settings()
```

### models.py

```python
from pydantic import BaseModel
from typing import Optional, List, Any

class VizDataPoint(BaseModel):
    name: str
    value: Optional[float] = None
    model_config = {"extra": "allow"}  # allows dynamic series keys for grouped_bar

class VizPayload(BaseModel):
    viz_type: str                        # "bar" | "pie" | "grouped_bar"
    title: str
    unit: str                            # "dollars" | "count"
    data: List[Any]
    x_label: Optional[str] = None
    y_label: Optional[str] = None
    series: Optional[List[str]] = None  # only for grouped_bar

class AskRequest(BaseModel):
    question: str
    dataset: str                         # "capital" | "expense" | "both"

class SourceRecord(BaseModel):
    text: str
    metadata: dict
    score: float

class AskResponse(BaseModel):
    answer: str
    sources: List[SourceRecord]
    viz: Optional[VizPayload] = None
    dataset_used: str

class IngestResponse(BaseModel):
    capital_records: int
    expense_records: int
    status: str

class StatusResponse(BaseModel):
    capital_records: int
    expense_records: int
    capital_agencies: int
    expense_agencies: int
    capital_total_fy1: float
    expense_total_adopted: float
```

### ingest.py

```python
import pandas as pd
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct
from openai import OpenAI
from config import settings
import uuid

client = QdrantClient(host=settings.qdrant_host, port=settings.qdrant_port)
openai_client = OpenAI(api_key=settings.openai_api_key)

VECTOR_SIZE = 1536  # text-embedding-3-small output dim

def get_embedding(text: str) -> list[float]:
    response = openai_client.embeddings.create(
        model=settings.embedding_model,
        input=text
    )
    return response.data[0].embedding

def ensure_collection(name: str):
    existing = [c.name for c in client.get_collections().collections]
    if name not in existing:
        client.create_collection(
            collection_name=name,
            vectors_config=VectorParams(size=VECTOR_SIZE, distance=Distance.COSINE)
        )

def clean_amount(val) -> float:
    try:
        return float(str(val).replace(",", "").strip())
    except:
        return 0.0

def chunk_capital(df: pd.DataFrame) -> list[dict]:
    chunks = []
    for _, row in df.iterrows():
        fy1 = clean_amount(row["Fiscal Year 1 Amount"])
        fy2 = clean_amount(row["Fiscal Year 2 Amount"])
        fy3 = clean_amount(row["Fiscal Year 3 Amount"])
        fy4 = clean_amount(row["Fiscal Year 4 Amount"])
        total = fy1 + fy2 + fy3 + fy4

        funding_map = {"C": "City", "S": "State", "F": "Federal", "E": "Enterprise", "P": "Private"}
        funding_label = funding_map.get(str(row["Funding Type"]), row["Funding Type"])

        text = (
            f"Agency: {row['Project Type Name']}. "
            f"Project: {row['Budget Line Title']} (Budget Line {row['Budget Line']}). "
            f"Funding source: {funding_label}. "
            f"First fiscal year: {row['First Fiscal Year']}. "
            f"Fiscal Year 1 amount: ${fy1:,.0f}. "
            f"Fiscal Year 2 amount: ${fy2:,.0f}. "
            f"Fiscal Year 3 amount: ${fy3:,.0f}. "
            f"Fiscal Year 4 amount: ${fy4:,.0f}. "
            f"Total 4-year allocation: ${total:,.0f}."
        )

        chunks.append({
            "text": text,
            "metadata": {
                "dataset": "capital",
                "agency_code": str(row["Project Type"]),
                "agency_name": str(row["Project Type Name"]),
                "budget_line": str(row["Budget Line"]),
                "title": str(row["Budget Line Title"]),
                "funding_type": str(row["Funding Type"]),
                "funding_label": funding_label,
                "fiscal_year_1_amount": fy1,
                "fiscal_year_2_amount": fy2,
                "fiscal_year_3_amount": fy3,
                "fiscal_year_4_amount": fy4,
                "total_4yr": total,
                "first_fiscal_year": int(row["First Fiscal Year"]),
            }
        })
    return chunks

def chunk_expense(df: pd.DataFrame) -> list[dict]:
    chunks = []
    for _, row in df.iterrows():
        adopted = clean_amount(row["Adopted Budget Amount"])
        modified = clean_amount(row["Current Modified Budget Amount"])
        ps_otps = "Personal Service" if row["Personal Service/Other Than Personal Service Indicator"] == "P" else "Other Than Personal Service"

        text = (
            f"Agency: {row['Agency Name']} (Agency #{row['Agency Number']}). "
            f"Unit: {row['Unit Appropriation Name']}. "
            f"Budget Code: {row['Budget Code Name']} ({row['Budget Code Number']}). "
            f"Object Class: {row['Object Class Name']}. "
            f"Specific item: {row['Object Code Name']}. "
            f"Type: {ps_otps}. "
            f"Adopted Budget: ${adopted:,.0f}. "
            f"Current Modified Budget: ${modified:,.0f}. "
            f"Fiscal Year: {row['Fiscal Year']}."
        )

        chunks.append({
            "text": text,
            "metadata": {
                "dataset": "expense",
                "agency_number": int(row["Agency Number"]),
                "agency_name": str(row["Agency Name"]),
                "unit_appropriation": str(row["Unit Appropriation Name"]),
                "budget_code_name": str(row["Budget Code Name"]),
                "object_class": str(row["Object Class Name"]),
                "object_code_name": str(row["Object Code Name"]),
                "ps_otps": ps_otps,
                "adopted_budget": adopted,
                "modified_budget": modified,
                "fiscal_year": int(row["Fiscal Year"]),
            }
        })
    return chunks

def embed_and_upsert(chunks: list[dict], collection_name: str, batch_size: int = 50):
    points = []
    for i, chunk in enumerate(chunks):
        embedding = get_embedding(chunk["text"])
        points.append(PointStruct(
            id=str(uuid.uuid4()),
            vector=embedding,
            payload={"text": chunk["text"], **chunk["metadata"]}
        ))
        if len(points) >= batch_size:
            client.upsert(collection_name=collection_name, points=points)
            points = []
            print(f"  Upserted {i+1}/{len(chunks)} records...")
    if points:
        client.upsert(collection_name=collection_name, points=points)

def run_ingestion() -> dict:
    print("Loading CSVs...")
    cap_df = pd.read_csv(settings.capital_csv)
    exp_df = pd.read_csv(settings.expense_csv)

    print("Setting up Qdrant collections...")
    ensure_collection(settings.capital_collection)
    ensure_collection(settings.expense_collection)

    print(f"Ingesting capital budget ({len(cap_df)} rows)...")
    cap_chunks = chunk_capital(cap_df)
    embed_and_upsert(cap_chunks, settings.capital_collection)

    print(f"Ingesting expense budget ({len(exp_df)} rows)...")
    exp_chunks = chunk_expense(exp_df)
    embed_and_upsert(exp_chunks, settings.expense_collection)

    return {"capital_records": len(cap_chunks), "expense_records": len(exp_chunks)}

if __name__ == "__main__":
    result = run_ingestion()
    print(f"\nDone! Capital: {result['capital_records']}, Expense: {result['expense_records']}")
```

### retriever.py

```python
from qdrant_client import QdrantClient
from openai import OpenAI
from config import settings

client = QdrantClient(host=settings.qdrant_host, port=settings.qdrant_port)
openai_client = OpenAI(api_key=settings.openai_api_key)

def embed_query(text: str) -> list[float]:
    response = openai_client.embeddings.create(
        model=settings.embedding_model,
        input=text
    )
    return response.data[0].embedding

def retrieve(question: str, dataset: str, top_k: int = None) -> list[dict]:
    k = top_k or settings.top_k
    query_vector = embed_query(question)
    results = []

    collections = []
    if dataset in ("capital", "both"):
        collections.append(settings.capital_collection)
    if dataset in ("expense", "both"):
        collections.append(settings.expense_collection)

    for collection in collections:
        hits = client.search(
            collection_name=collection,
            query_vector=query_vector,
            limit=k,
            with_payload=True
        )
        for hit in hits:
            results.append({
                "text": hit.payload.get("text", ""),
                "metadata": {k: v for k, v in hit.payload.items() if k != "text"},
                "score": round(hit.score, 4)
            })

    if dataset == "both":
        results = sorted(results, key=lambda x: x["score"], reverse=True)[:k]

    return results
```

### chain.py

```python
import json, re
from openai import OpenAI
from retriever import retrieve
from config import settings

openai_client = OpenAI(api_key=settings.openai_api_key)

SYSTEM_PROMPT = """You are an expert analyst of New York City government budget data for Fiscal Year 2027.

Answer questions accurately using ONLY the budget records provided in the context.
- Always cite specific agencies, budget lines, or programs from the data
- Format dollar amounts with commas in prose (e.g. $1,234,567)
- If asked to compare or rank, use the actual amounts from the records
- If the provided records do not contain enough information, say so clearly
- For capital budget: note whether funding is City, State, Federal, Enterprise, or Private
- For expense budget: distinguish between Personal Service (PS) and Other Than Personal Service (OTPS) where relevant

RESPONSE FORMAT RULES (critical — always follow):
Return your response as a JSON object with exactly this structure:

{
  "answer": "<your prose answer here>",
  "viz": <chart object or null>
}

Set viz to null when the question has a single factual answer (e.g. "What is the budget for X?").
Set viz to a chart object when the question involves ranking, comparison, distribution, or multi-year breakdown.

VIZ SCHEMAS — pick the correct one:

1. RANKING / COMPARISON → viz_type "bar":
{
  "viz_type": "bar",
  "title": "<chart title>",
  "x_label": "<e.g. Agency>",
  "y_label": "<e.g. Adopted Budget ($)>",
  "unit": "dollars",
  "data": [{ "name": "<label max 25 chars>", "value": <raw number> }, ...]
}

2. PROPORTIONAL BREAKDOWN → viz_type "pie":
{
  "viz_type": "pie",
  "title": "<chart title>",
  "unit": "dollars",
  "data": [{ "name": "<label>", "value": <raw number> }, ...]
}

3. MULTI-YEAR / MULTI-SERIES → viz_type "grouped_bar":
{
  "viz_type": "grouped_bar",
  "title": "<chart title>",
  "x_label": "<label>",
  "y_label": "<label>",
  "unit": "dollars",
  "series": ["FY1", "FY2", "FY3", "FY4"],
  "data": [{ "name": "<agency max 25 chars>", "FY1": <number>, "FY2": <number>, ... }, ...]
}

RULES for viz data:
- All monetary values must be raw numbers — no commas, no $ sign (e.g. 1045222 not "1,045,222")
- Max 10 items in bar/pie, max 8 in grouped_bar
- Sort data descending by primary value
- Truncate names to 25 characters max
- Only include non-zero values
"""

def build_context(records: list[dict]) -> str:
    lines = []
    for i, rec in enumerate(records, 1):
        lines.append(f"[Record {i} | score: {rec['score']}]\n{rec['text']}")
    return "\n\n".join(lines)

def parse_llm_response(raw: str) -> dict:
    clean = re.sub(r"```json\s*|\s*```", "", raw).strip()
    try:
        parsed = json.loads(clean)
        return {
            "answer": parsed.get("answer", raw),
            "viz": parsed.get("viz", None)
        }
    except json.JSONDecodeError:
        return {"answer": raw, "viz": None}

def ask(question: str, dataset: str) -> dict:
    records = retrieve(question, dataset)

    if not records:
        return {
            "answer": "No relevant budget records were found. Try rephrasing or switching the dataset.",
            "sources": [],
            "viz": None,
            "dataset_used": dataset
        }

    context = build_context(records)
    user_message = f"NYC Budget Records (FY2027):\n\n{context}\n\nQuestion: {question}"

    response = openai_client.chat.completions.create(
        model=settings.llm_model,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": user_message}
        ],
        temperature=0.2,
        max_tokens=1500,
        response_format={"type": "json_object"}  # forces valid JSON output
    )

    raw = response.choices[0].message.content
    parsed = parse_llm_response(raw)

    return {
        "answer": parsed["answer"],
        "viz": parsed["viz"],
        "sources": records,
        "dataset_used": dataset
    }
```

### main.py

```python
from fastapi import FastAPI, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import pandas as pd
from models import AskRequest, AskResponse, IngestResponse, StatusResponse, SourceRecord, VizPayload
from chain import ask as rag_ask
from ingest import run_ingestion
from config import settings

app = FastAPI(title="NYC Budget RAG API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

ingestion_status = {"running": False, "done": False}

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/api/ingest", response_model=IngestResponse)
async def ingest(background_tasks: BackgroundTasks):
    if ingestion_status["running"]:
        raise HTTPException(status_code=409, detail="Ingestion already running")
    def do_ingest():
        ingestion_status["running"] = True
        result = run_ingestion()
        ingestion_status.update({"running": False, "done": True, **result})
    background_tasks.add_task(do_ingest)
    return IngestResponse(capital_records=0, expense_records=0, status="started")

@app.get("/api/status", response_model=StatusResponse)
def status():
    def clean(val):
        try: return float(str(val).replace(",", ""))
        except: return 0.0
    cap = pd.read_csv(settings.capital_csv)
    exp = pd.read_csv(settings.expense_csv)
    return StatusResponse(
        capital_records=len(cap),
        expense_records=len(exp),
        capital_agencies=cap["Project Type Name"].nunique(),
        expense_agencies=exp["Agency Name"].nunique(),
        capital_total_fy1=cap["Fiscal Year 1 Amount"].apply(clean).sum(),
        expense_total_adopted=exp["Adopted Budget Amount"].apply(clean).sum(),
    )

@app.post("/api/ask", response_model=AskResponse)
def ask_question(req: AskRequest):
    if req.dataset not in ("capital", "expense", "both"):
        raise HTTPException(status_code=400, detail="dataset must be 'capital', 'expense', or 'both'")
    result = rag_ask(req.question, req.dataset)
    return AskResponse(
        answer=result["answer"],
        sources=[SourceRecord(**s) for s in result["sources"]],
        viz=VizPayload(**result["viz"]) if result["viz"] else None,
        dataset_used=result["dataset_used"]
    )

@app.get("/api/agencies")
def get_agencies(dataset: str = "expense"):
    if dataset == "capital":
        df = pd.read_csv(settings.capital_csv)
        agencies = sorted(df["Project Type Name"].dropna().unique().tolist())
    else:
        df = pd.read_csv(settings.expense_csv)
        agencies = sorted(df["Agency Name"].dropna().unique().tolist())
    return {"agencies": agencies, "count": len(agencies)}
```

### requirements.txt

```
fastapi==0.115.0
uvicorn[standard]==0.30.0
openai==1.40.0
qdrant-client==1.11.0
langchain==0.3.0
langchain-openai==0.2.0
pandas==2.2.0
pydantic==2.8.0
pydantic-settings==2.4.0
python-dotenv==1.0.0
```

---

## Frontend Implementation

### types/budget.ts

```typescript
export type Dataset = "capital" | "expense" | "both";

export interface VizDataPoint {
  name: string;
  value?: number;
  [key: string]: string | number | undefined; // dynamic series keys for grouped_bar
}

export interface VizPayload {
  viz_type: "bar" | "pie" | "grouped_bar";
  title: string;
  unit: "dollars" | "count";
  data: VizDataPoint[];
  x_label?: string;
  y_label?: string;
  series?: string[];  // only for grouped_bar
}

export interface SourceRecord {
  text: string;
  metadata: Record<string, string | number>;
  score: number;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  sources?: SourceRecord[];
  viz?: VizPayload | null;
  dataset?: Dataset;
  timestamp: Date;
}

export interface StatusData {
  capital_records: number;
  expense_records: number;
  capital_agencies: number;
  expense_agencies: number;
  capital_total_fy1: number;
  expense_total_adopted: number;
}

export interface AskResponse {
  answer: string;
  sources: SourceRecord[];
  viz: VizPayload | null;
  dataset_used: Dataset;
}
```

### api/client.ts

```typescript
import axios from "axios";
import type { AskResponse, StatusData, Dataset } from "../types/budget";

const BASE = "http://localhost:8000";

export const api = {
  ask: async (question: string, dataset: Dataset): Promise<AskResponse> => {
    const { data } = await axios.post(`${BASE}/api/ask`, { question, dataset });
    return data;
  },
  status: async (): Promise<StatusData> => {
    const { data } = await axios.get(`${BASE}/api/status`);
    return data;
  },
  ingest: async () => {
    const { data } = await axios.post(`${BASE}/api/ingest`);
    return data;
  },
  agencies: async (dataset: Dataset) => {
    const { data } = await axios.get(`${BASE}/api/agencies?dataset=${dataset}`);
    return data.agencies as string[];
  },
};
```

### charts/ChartRouter.tsx

```tsx
import BarChartViz from "./BarChartViz";
import PieChartViz from "./PieChartViz";
import GroupedBarViz from "./GroupedBarViz";
import type { VizPayload } from "../../types/budget";

export default function ChartRouter({ viz }: { viz: VizPayload }) {
  switch (viz.viz_type) {
    case "bar":         return <BarChartViz viz={viz} />;
    case "pie":         return <PieChartViz viz={viz} />;
    case "grouped_bar": return <GroupedBarViz viz={viz} />;
    default:            return null;
  }
}
```

### charts/BarChartViz.tsx

```tsx
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, Cell
} from "recharts";
import type { VizPayload } from "../../types/budget";

const COLORS = ["#1d6fa8","#2a8a6e","#c45c2a","#7c4fa0","#b8860b",
                 "#2e86ab","#e05c4b","#4a9e6b","#8b6bb1","#d4804a"];

function fmtDollar(val: number) {
  if (val >= 1e9) return `$${(val / 1e9).toFixed(1)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(1)}M`;
  if (val >= 1e3) return `$${(val / 1e3).toFixed(0)}K`;
  return `$${val.toLocaleString()}`;
}

export default function BarChartViz({ viz }: { viz: VizPayload }) {
  return (
    <div className="mt-3 p-4 bg-white border border-gray-200 rounded-xl">
      <p className="text-sm font-medium text-gray-700 mb-3">{viz.title}</p>
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={viz.data} margin={{ top: 4, right: 16, left: 16, bottom: 60 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="name" tick={{ fontSize: 11, fill: "#6b7280" }}
                 angle={-35} textAnchor="end" interval={0} />
          <YAxis tickFormatter={fmtDollar} tick={{ fontSize: 11, fill: "#6b7280" }}
                 label={{ value: viz.y_label, angle: -90, position: "insideLeft", fontSize: 11 }} />
          <Tooltip formatter={(val: number) => [fmtDollar(val), "Amount"]}
                   labelStyle={{ fontWeight: 600 }} />
          <Bar dataKey="value" radius={[4, 4, 0, 0]}>
            {viz.data.map((_: any, i: number) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
```

### charts/PieChartViz.tsx

```tsx
import {
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer
} from "recharts";
import type { VizPayload } from "../../types/budget";

const COLORS = ["#1d6fa8","#2a8a6e","#c45c2a","#7c4fa0",
                 "#b8860b","#2e86ab","#e05c4b","#4a9e6b"];

function fmtDollar(val: number) {
  if (val >= 1e9) return `$${(val / 1e9).toFixed(1)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(1)}M`;
  return `$${val.toLocaleString()}`;
}

export default function PieChartViz({ viz }: { viz: VizPayload }) {
  const total = viz.data.reduce((s: number, d: any) => s + d.value, 0);
  return (
    <div className="mt-3 p-4 bg-white border border-gray-200 rounded-xl">
      <p className="text-sm font-medium text-gray-700 mb-3">{viz.title}</p>
      <ResponsiveContainer width="100%" height={280}>
        <PieChart>
          <Pie data={viz.data} dataKey="value" nameKey="name"
               cx="50%" cy="50%" outerRadius={100}
               label={({ name, value }) =>
                 `${name}: ${((value / total) * 100).toFixed(1)}%`}>
            {viz.data.map((_: any, i: number) => (
              <Cell key={i} fill={COLORS[i % COLORS.length]} />
            ))}
          </Pie>
          <Tooltip formatter={(val: number) => fmtDollar(val)} />
          <Legend formatter={(v) => <span style={{ fontSize: 12, color: "#374151" }}>{v}</span>} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
```

### charts/GroupedBarViz.tsx

```tsx
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer
} from "recharts";
import type { VizPayload } from "../../types/budget";

const SERIES_COLORS = ["#1d6fa8","#2a8a6e","#c45c2a","#7c4fa0"];

function fmtDollar(val: number) {
  if (val >= 1e9) return `$${(val / 1e9).toFixed(1)}B`;
  if (val >= 1e6) return `$${(val / 1e6).toFixed(1)}M`;
  return `$${val.toLocaleString()}`;
}

export default function GroupedBarViz({ viz }: { viz: VizPayload }) {
  const series = viz.series ?? [];
  return (
    <div className="mt-3 p-4 bg-white border border-gray-200 rounded-xl">
      <p className="text-sm font-medium text-gray-700 mb-3">{viz.title}</p>
      <ResponsiveContainer width="100%" height={300}>
        <BarChart data={viz.data} margin={{ top: 4, right: 16, left: 16, bottom: 60 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#6b7280" }}
                 angle={-35} textAnchor="end" interval={0} />
          <YAxis tickFormatter={fmtDollar} tick={{ fontSize: 10, fill: "#6b7280" }} />
          <Tooltip formatter={(val: number) => fmtDollar(val)} />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {series.map((key, i) => (
            <Bar key={key} dataKey={key}
                 fill={SERIES_COLORS[i % SERIES_COLORS.length]}
                 radius={[3, 3, 0, 0]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
```

### components/MessageBubble.tsx

```tsx
import ChartRouter from "./charts/ChartRouter";
import SourceCards from "./SourceCards";
import type { Message } from "../types/budget";

export default function MessageBubble({ msg }: { msg: Message }) {
  if (msg.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="bg-blue-600 text-white px-4 py-2 rounded-2xl rounded-tr-sm max-w-xl text-sm">
          {msg.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 max-w-2xl">
      {/* Prose answer */}
      <div className="bg-gray-50 border border-gray-200 px-4 py-3 rounded-2xl rounded-tl-sm text-sm text-gray-800 leading-relaxed">
        {msg.content}
      </div>

      {/* Chart renders directly below the answer — only when viz is present */}
      {msg.viz && <ChartRouter viz={msg.viz} />}

      {/* Collapsed source records */}
      {msg.sources && msg.sources.length > 0 && (
        <SourceCards sources={msg.sources} />
      )}
    </div>
  );
}
```

---

## Suggested Questions (wire into UI as chips)

**Capital Budget:**
- "Which agency has the largest capital budget for FY2027?"
- "Show me all projects funded by federal money"
- "Capital investment across fiscal years for top agencies"
- "What is the funding source breakdown for capital projects?"
- "Which agencies have 4-year capital plans over $100 million?"

**Expense Budget:**
- "Top 10 agencies by adopted expense budget"
- "What is the object class breakdown for the expense budget?"
- "Personal service vs other than personal service spending split"
- "How much does the NYPD spend by object class?"
- "What does the Department of Education spend on contractual services?"

**Both:**
- "Compare capital and operating investment in transportation"
- "Which agencies appear in both capital and expense budgets?"

---

## Docker Compose

```yaml
version: "3.9"

services:
  qdrant:
    image: qdrant/qdrant:latest
    ports:
      - "6333:6333"
      - "6334:6334"
    volumes:
      - qdrant_storage:/qdrant/storage

  backend:
    build: ./backend
    ports:
      - "8000:8000"
    env_file: .env
    volumes:
      - ./backend/data:/app/data
    depends_on:
      - qdrant
    environment:
      - QDRANT_HOST=qdrant

volumes:
  qdrant_storage:
```

### backend/Dockerfile

```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

---

## Environment Variables (.env)

```
OPENAI_API_KEY=sk-...
QDRANT_HOST=localhost
QDRANT_PORT=6333
EMBEDDING_MODEL=text-embedding-3-small
LLM_MODEL=gpt-4o
```

---

## Setup & Run

### 1. Start Qdrant
```bash
docker-compose up qdrant -d
```

### 2. Install backend deps
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

### 3. Copy your CSV files
```bash
cp /path/to/capital-budget.csv backend/data/
cp /path/to/expense-budget-2027.csv backend/data/
```

### 4. Run ingestion (one-time, ~$0.04 total embedding cost)
```bash
cd backend
python ingest.py
# Capital: 558 records (~1-2 min)
# Expense: 31,881 records (~8-10 min due to OpenAI rate limits)
```

### 5. Start FastAPI
```bash
uvicorn main:app --reload --port 8000
```

### 6. Start React frontend
```bash
cd frontend
npm install
npm run dev
# http://localhost:5173
```

---

## Key Implementation Notes

### JSON mode is mandatory
Always pass `response_format={"type": "json_object"}` to GPT-4o. This requires the system prompt to explicitly mention JSON — the prompt above satisfies this requirement. Without it, the model may occasionally return prose instead of the envelope.

### Viz null safety
Guard `msg.viz` before rendering — single-fact answers return `viz: null`. Only render `<ChartRouter>` when `msg.viz !== null && msg.viz !== undefined`.

### Amount parsing
All dollar amounts in both CSVs are comma-formatted strings. Strip commas before any numeric operation:
```python
float(str(val).replace(",", "").strip())
```

### Ingestion batching
Qdrant upserts are batched at 50 records. OpenAI embedding calls are sequential — add `asyncio` + semaphore later if speed is a concern.

### Embedding cost estimate
- Capital: 558 records × ~80 tokens ≈ 44,640 tokens
- Expense: 31,881 records × ~60 tokens ≈ 1,912,860 tokens
- Total ≈ 1.96M tokens at `text-embedding-3-small` ($0.02/1M tokens) ≈ **~$0.04**
