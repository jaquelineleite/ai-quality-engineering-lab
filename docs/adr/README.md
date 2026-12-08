# Decisões de arquitetura do laboratório de IA

Estado registrado na base `68f26bf`. As decisões abaixo descrevem o código dessa revisão.

## ADR 01 · Ferramentas de qualidade via MCP e stdio

**Contexto.** O laboratório expõe operações de qualidade que um cliente MCP pode chamar durante uma sessão.

**Alternativas consideradas nesta análise.** Executar somente comandos de terminal ou publicar uma API HTTP.

**Decisão e justificativa.** O servidor usa stdio e registra ferramentas com responsabilidades distintas, como executar testes, consultar resultados e analisar falhas. O transporte permite que o cliente inicie o processo local sem publicar um endpoint.

**Consequências e riscos.** O cliente precisa configurar o processo e seu ambiente. O mascaramento de evidências e erros limita o conteúdo devolvido pelas ferramentas cobertas. Dados sensíveis em formatos fora dos padrões tratados continuam sendo um risco. Uma implantação remota exigiria decisões próprias de autenticação, isolamento e transporte.

**Evidências.** [Servidor](../../src/server.ts), [agente](../../src/ai/quality-agent.ts), [regras de mascaramento](../../src/ai/redact-sensitive.ts) e [limites da proteção](../sensitive-data.md).

## ADR 02 · Modelo alternativo em falhas elegíveis

**Contexto.** Falhas transitórias do serviço de inferência podem interromper a análise de qualidade.

**Alternativas consideradas nesta análise.** Falhar imediatamente, repetir no mesmo modelo ou usar outro provedor com infraestrutura independente.

**Decisão e justificativa.** O cliente pode tentar um modelo alternativo configurado em `LLM_FALLBACK_MODEL` quando o erro é recuperável. A tentativa adicional depende de um modelo diferente e da ausência de modelo explícito na chamada. A escolha mantém o controle na configuração e limita as tentativas.

**Consequências e riscos.** A troca de modelo pode alterar a qualidade da resposta e aumentar a latência e o custo. O fallback usa a mesma configuração de serviço e não fornece isolamento contra indisponibilidade compartilhada. Erros permanentes continuam visíveis para quem chamou.

**Evidências.** [Cliente LLM](../../src/ai/llm-client.ts) e [testes de fallback](../../evaluation/tests/llm-fallback.test.ts).

## ADR 03 · Política de aprovação independente do LLM

**Contexto.** A decisão sobre o resultado de testes precisa ser reproduzível.

**Alternativas consideradas nesta análise.** Usar somente o código de saída da suíte ou delegar a decisão à interpretação de um modelo.

**Decisão e justificativa.** A função de Quality Gate aplica critérios explícitos. A política padrão exige 95% de aprovação, zero falhas e zero testes instáveis. Testes que passam após retentativa não contam como aprovados no cálculo da taxa. Sem resultados executáveis, a função retorna erro.

**Consequências e riscos.** Mudanças de política são passíveis de teste. A decisão depende da integridade e da cobertura dos resultados fornecidos. O workflow executa build e suítes automatizadas. A avaliação de um modelo local vivo tem configuração e execução próprias.

**Evidências.** [Política](../../src/quality/quality-gate.ts), [testes](../../tests/quality/quality-gate.spec.ts) e [workflow](../../.github/workflows/quality.yml).
