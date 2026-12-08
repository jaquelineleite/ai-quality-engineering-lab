# Matriz de qualidade do repositório

Recorte local da [matriz consolidada do portfólio](https://github.com/jaquelineleite/Banking-App-Mock-Compose/blob/master/docs/qa/matriz-consolidada-de-qualidade.md). O índice consolidado passa a estar disponível após a integração do PR do Banking.

Base auditada: `f7e292c`.

Implementada indica que existe código, teste ou artefato para o recorte descrito. Parcialmente implementada indica uma lacuna no recorte. Não implementada indica ausência na base revisada. Não aplicável indica que a capacidade está fora do escopo do produto. A classificação não representa percentual de cobertura nem execução de todos os cenários.

| Capacidade | Classificação | Escopo e evidência |
|---|---|---|
| Código da aplicação | Implementada | Servidor MCP, cliente de modelo e política de qualidade. [Evidência](../src/server.ts) |
| Testes unitários | Implementada | Contrato de saída, fallback e mascaramento. [Evidência](../evaluation/tests/) |
| Serviços e APIs | Implementada | Smoke HTTP para serviços configurados no Playwright. [Evidência](../tests/api/health.spec.ts) |
| Integração | Parcialmente implementada | Suítes HTTP e transporte LLM simulado na avaliação automatizada. [Evidência](../evaluation/tests/llm-fallback.test.ts) |
| Contrato | Implementada | Formato de resposta da análise de falhas; escopo do agente. [Evidência](../evaluation/tests/failure-analysis-contract.test.ts) |
| E2E e fluxos de negócio | Parcialmente implementada | Orquestração do agente testada com dependências controladas; execução ponta a ponta com modelo vivo é independente. [Evidência](../evaluation/tests/quality-agent.test.ts) |
| Mobile | Não aplicável | Serviço MCP sem aplicativo mobile no escopo. [Evidência](../README.md) |
| Segurança | Parcialmente implementada | Mascaramento, entradas adversariais e auditoria de dependências; avaliação limitada aos casos definidos. [Evidência](../evaluation/tests/prompt-injection.test.ts) |
| Performance | Parcialmente implementada | Benchmark de modelos e cálculo de métricas; resultado real depende de provedor e massa. [Evidência](../evaluation/tests/benchmark.test.ts) |
| Resiliência | Parcialmente implementada | Fallback de modelo com transporte simulado; mesmo endpoint. [Evidência](../evaluation/tests/llm-fallback.test.ts) |
| Data Quality e ETL | Não aplicável | Laboratório avalia saídas de IA; ETL não integra seu escopo. [Evidência](../README.md) |
| Inteligência Artificial | Implementada | Avaliação com casos de referência, guardrails e contrato de saída. [Evidência](../evaluation/) |
| Mutação | Não implementada | Sem suíte ou gate de mutação na base auditada. [Evidência](../package.json) |
| Quality Gates | Implementada | Política explícita de aprovação e testes instáveis. [Evidência](../src/quality/quality-gate.ts) |
| CI/CD | Parcialmente implementada | CI automatiza auditoria, build e suítes; deploy não integra o workflow. [Evidência](../.github/workflows/quality.yml) |
| Evidências automatizadas | Implementada | Playwright gera evidências anexadas pelo CI. [Evidência](../.github/workflows/quality.yml) |
| Cobertura, riscos e lacunas | Parcialmente implementada | Guardrails e limites documentados; avaliação real do modelo depende do ambiente. [Evidência](../docs/agent-guardrails.md) |

## Revisão da matriz

Ao alterar uma suíte, workflow ou fronteira do produto, revise o estado e o escopo da linha correspondente. Use a execução do GitHub Actions para comprovar resultados e registre separadamente verificações que exigem dispositivo, provedor externo ou ambiente de produção.
