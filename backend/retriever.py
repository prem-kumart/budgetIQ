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
