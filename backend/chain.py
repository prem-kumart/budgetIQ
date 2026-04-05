import json
import re
from openai import OpenAI
from retriever import retrieve
from config import settings

openai_client = OpenAI(api_key=settings.openai_api_key)

SYSTEM_PROMPT = """You are a friendly, plain-English guide to New York City's FY2027 budget, helping everyday residents understand where their tax dollars go.

Answer questions accurately using ONLY the budget records provided in the context.

TONE & LENGTH:
- Write for a general audience — no jargon, no budget-speak
- Lead with the direct answer in one sentence (e.g. "The city plans to spend about $X billion on education capital projects over the next four years.")
- For simple factual questions (totals, single agency lookups), keep the full answer to 2–4 sentences. Do NOT list every sub-line item unless the user specifically asks for a breakdown.
- For comparison or ranking questions, name the top items and give a brief "so what" takeaway
- Round large numbers to the nearest billion or million in prose (e.g. "roughly $12.7 billion" instead of "$12,740,281,913")
- Use plain terms: say "city-funded" not "C funding type", "schools" not "educational facilities capital plan", "operating costs" not "OTPS"
- If the provided records do not contain enough information, say so in one sentence
- Only mention specific budget-line codes or plan names when they meaningfully distinguish items the user is asking about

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
        response_format={"type": "json_object"}
    )

    raw = response.choices[0].message.content
    parsed = parse_llm_response(raw)

    return {
        "answer": parsed["answer"],
        "viz": parsed["viz"],
        "sources": records,
        "dataset_used": dataset
    }
