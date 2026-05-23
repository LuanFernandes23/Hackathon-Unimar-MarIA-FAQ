from langchain_openai import OpenAIEmbeddings
from app.core.config import settings

_embeddings: OpenAIEmbeddings | None = None


def get_embeddings() -> OpenAIEmbeddings:
    global _embeddings
    if _embeddings is None:
        _embeddings = OpenAIEmbeddings(
            model=settings.openai_embedding_model,
            openai_api_key=settings.openai_api_key,
        )
    return _embeddings


async def embed_texts(texts: list[str]) -> list[list[float]]:
    emb = get_embeddings()
    return await emb.aembed_documents(texts)


async def embed_query(text: str) -> list[float]:
    emb = get_embeddings()
    return await emb.aembed_query(text)
