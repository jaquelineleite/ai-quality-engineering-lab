# P0 — LangGraph e Pydantic

Protótipo isolado de orquestração de avaliação de falhas. Preserva o MCP TypeScript e não executa ferramentas externas. O avaliador é injetado; os testes usam respostas sintéticas. Toda saída exige revisão humana. A integração com o cliente LLM/MCP existente ainda está pendente.

```bash
python -m pip install -r python_ai/requirements.txt
python -m pytest python_ai -v
```
