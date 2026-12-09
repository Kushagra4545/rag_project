import argparse
import json
from pathlib import Path

from evaluation.metrics import retrieval_metrics


def ragas_scores(rows: list[dict]) -> list[dict]:
    from langchain_groq import ChatGroq
    from ragas import EvaluationDataset, evaluate
    from ragas.llms import LangchainLLMWrapper
    from ragas.metrics import Faithfulness, LLMContextRecall

    from config import settings

    dataset = EvaluationDataset.from_list([
        {"user_input": row["question"], "response": row["answer"],
         "reference": row["reference"], "retrieved_contexts": row["contexts"]}
        for row in rows
    ])
    llm = LangchainLLMWrapper(ChatGroq(
        model=settings().evaluation_model, api_key=settings().groq_api_key,
        temperature=0, reasoning_effort="low",
    ))
    result = evaluate(dataset=dataset, metrics=[Faithfulness(), LLMContextRecall()], llm=llm,
                      raise_exceptions=True)
    return result.scores


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("dataset", type=Path)
    parser.add_argument("--judge", action="store_true")
    parser.add_argument("--ragas", action="store_true")
    args = parser.parse_args()
    rows = [json.loads(line) for line in args.dataset.read_text(encoding="utf-8").splitlines() if line.strip()]
    if not rows:
        parser.error("The dataset must contain at least one JSONL row.")
    ragas = ragas_scores(rows) if args.ragas else [None] * len(rows)
    for row, ragas_result in zip(rows, ragas, strict=True):
        result = {"question": row["question"],
                  **retrieval_metrics(row["relevant_ids"], row["retrieved_ids"])}
        if args.judge:
            from evaluation.judge import judge

            result["judge"] = judge(row)
        if ragas_result is not None:
            result["ragas"] = ragas_result
        print(json.dumps(result))


if __name__ == "__main__":
    main()
