# P0-05 — Agente de revisão de qualidade

A ferramenta MCP orchestrate_quality_review recebe métricas sintéticas e evidência opcional de falha. Reutiliza evaluateQualityGate, o cliente LLM e o prompt de análise existentes. Não executa Playwright novamente, não altera arquivos e não autoriza release.

O gate é determinístico. Apenas em FAILED com evidência, o modelo seleciona uma ação entre analyze_test_failure e finish, em JSON estrito. O dispatcher executa no máximo uma análise e registra os nomes das etapas. Argumentos vêm da entrada validada, não do modelo. Erros encerram a análise e exigem revisão. A saída textual da análise é não confiável, não é executada e não constitui aprovação.

Trata-se de tool calling em nível de aplicação, não da API nativa tools/function calling do provedor nem de um cliente MCP remoto. O servidor expõe a orquestração como ferramenta MCP; as chamadas internas reutilizam funções locais. Métricas fornecidas não são evidência autenticada de execução. Use somente dados sintéticos. A validação semântica da análise e controles adicionais ficam em P0-06/P0-07. Testes simulados via npm run test:evaluation; smoke MCP e modelo real ainda não validados.
