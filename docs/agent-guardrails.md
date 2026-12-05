# P0-06 — Guardrails do agente

O agente reutiliza o contrato de cinco linhas do prompt de análise. O parser exige ordem, categorias e confiança enumeradas, campos não vazios, limites de tamanho e ausência de linhas extras. Saídas inválidas são descartadas; o gate determinístico permanece intacto e releaseAuthorized continua false.

Análises válidas são objetos estruturados não confiáveis, com status review_required e digest SHA-256 vinculado à entrada e análise. O digest identifica o material a revisar; não é assinatura, autenticação, registro de aprovação ou autorização. O operador deve conferir evidências e ação proposta fora do agente. Nenhuma ação sugerida é executada.

Escopo: ferramenta orchestrate_quality_review. As ferramentas MCP independentes continuam com seus contratos anteriores. Validação sintática não garante veracidade, resistência a injection ou ausência de dados sensíveis; sanitização adicional pertence ao P0-07. Não há workflow persistente de aprovação. Testes simulados no CI; modelo real pendente.
