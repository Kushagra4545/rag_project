import json
from functools import lru_cache

from groq import Groq

from config import settings
from generation.prompts import ANSWER, REWRITE


@lru_cache
def client() -> Groq:
    return Groq(api_key=settings().groq_api_key, timeout=25, max_retries=1)


def complete(model: str, instruction: str, user_input: str, tokens: int = 2048) -> str:
    response = client().chat.completions.create(
        model=model,
        messages=[
            {"role": "system", "content": instruction},
            {"role": "user", "content": user_input},
        ],
        max_completion_tokens=tokens,
        reasoning_effort="low",
        temperature=0.2,
    )
    answer = response.choices[0].message.content
    if not answer or not answer.strip():
        raise ValueError("Groq returned an empty completion.")
    return answer.strip()


def rewrite(question: str) -> str:
    return complete(settings().evaluation_model, REWRITE, question, 1024)[:2000]


def generate(question: str, passages: list[dict]) -> str:
    context = [
        {"label": index, "text": row["content"]}
        for index, row in enumerate(passages, start=1)
    ]
    return complete(
        settings().generation_model, ANSWER,
        json.dumps({"question": question, "passages": context}, ensure_ascii=False),
    )
