from pathlib import Path
from pydantic_settings import BaseSettings

_ENV_FILE = Path(__file__).parent.parent / ".env"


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
        env_file = str(_ENV_FILE)


settings = Settings()
