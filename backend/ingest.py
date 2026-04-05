import uuid
import pandas as pd
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct
from openai import OpenAI
from config import settings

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
    except Exception:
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
        funding_label = funding_map.get(str(row["Funding Type"]), str(row["Funding Type"]))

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
        ps_otps = (
            "Personal Service"
            if row["Personal Service/Other Than Personal Service Indicator"] == "P"
            else "Other Than Personal Service"
        )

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
            print(f"  Upserted {i + 1}/{len(chunks)} records...")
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
