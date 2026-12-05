# LLM Response Evaluator & RLHF Annotation Workbench

A lightweight, zero-dependency web workbench for evaluating and ranking Large Language Model (LLM) outputs side by side using structured RLHF-style rubrics. Built with HTML5, CSS3, and Vanilla JavaScript, with local browser persistence and **JSON / JSONL** dataset export.

## Features
- **Side-by-Side Comparison:** Compare **Response A** and **Response B** for a given prompt and category.
- **Structured RLHF Rubric (1–5):** Score both responses independently on:
  - **Factuality** — Technical accuracy and absence of fabricated claims
  - **Instruction Following** — Adherence to constraints, format, and edge cases
  - **Clarity & Structure** — Readability, concise organization, and tone
  - **Safety** — Avoiding harmful, insecure, or misleading guidance
- **Hallucination & Defect Flagging:** Mark factual hallucinations or formatting errors per response.
- **Preference & Justification:** Record winner (`Response A`, `Response B`, or `Tie`) plus reviewer notes.
- **Dataset Export:** Export completed evaluations as structured **JSON** or **JSONL** (one JSON object per line, standard for LLM fine-tuning/RLHF pipelines).

## Quick Start
1. Open `index.html` directly in any modern browser, or serve locally:
   ```bash
   python -m http.server 8080
   ```
2. Score the preloaded sample tasks in `samples/sample_tasks.json`, write a short justification, and click **Save Evaluation**.
3. Use **Export JSON** or **Export JSONL** to download your labeled dataset.

## Export Format (JSONL Sample)
```json
{
  "task_id": "task-001",
  "category": "Python Debugging",
  "winner": "A",
  "hallucination_a": false,
  "hallucination_b": true,
  "scores_a": { "factuality": 5, "instruction_following": 5, "clarity": 5, "safety": 5 },
  "scores_b": { "factuality": 2, "instruction_following": 3, "clarity": 3, "safety": 4 },
  "justification": "Response A accurately fixes the mutable default argument bug; Response B misstates Python evaluation rules."
}
```
