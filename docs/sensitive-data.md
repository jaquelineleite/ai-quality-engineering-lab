# P0-07 — Proteção de dados

As ferramentas de IA MCP mascaram padrões de credenciais, e-mail e CPF formatado antes de enviar evidência ao modelo e antes de retornar texto. O agente calcula o digest sobre a evidência mascarada. Exceções internas não são retornadas pelas ferramentas alteradas. A execução Playwright retorna métricas e códigos genéricos, sem stdout/stderr brutos.

O mascaramento por expressões regulares é parcial: não detecta todos os segredos, dados pessoais, formatos codificados ou dados sem rótulo. Use somente dados sintéticos. Não protege logs de terceiros, arquivos de relatório Playwright, CLI de avaliação ou infraestrutura externa. O digest não identifica diferenças exclusivamente em valores mascarados. Não representa conformidade LGPD nem garantia de anonimização. Testes simulados; CI e smoke MCP pendentes.
