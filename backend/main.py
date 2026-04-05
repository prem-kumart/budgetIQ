import pandas as pd
from fastapi import FastAPI, BackgroundTasks, HTTPException
from fastapi.middleware.cors import CORSMiddleware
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
        try:
            return float(str(val).replace(",", ""))
        except Exception:
            return 0.0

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
