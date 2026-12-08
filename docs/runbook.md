# Runbook operacional do laboratório de IA

## Preparar e validar

Use Node.js 22, como no CI. Na raiz do repositório:

```bash
npm ci
npm run build
npm run test:evaluation
npm run test:api
```

A suíte de avaliação usa dados e respostas simuladas nos testes de política, contrato e fallback. A suíte de API usa os alvos configurados no [Playwright](../playwright.config.ts). Para iniciar o servidor MCP compilado, use `npm start` em um cliente configurado para transporte stdio. Preserve stdout para as mensagens do protocolo.

Para avaliar com um modelo real, copie [.env.example](../.env.example) para `.env` e configure `LLM_API_URL` e `LLM_MODEL`. Forneça `LLM_API_KEY` apenas quando o endpoint exigir. Com o modelo disponível, execute `npm run eval:failure`. Use `npm run eval:benchmark` conforme os parâmetros do [README](../README.md). Guarde a versão do modelo e a configuração junto com o resultado.

## Diagnosticar e recuperar

| Sintoma | Ação |
|---|---|
| Cliente MCP encerra a sessão | Confira o comando de inicialização, o diretório de trabalho e a saída de erro do processo. Rode o build e confirme que o cliente encontra o arquivo compilado. |
| Falha ao chamar o modelo | Confira endpoint, modelo, disponibilidade e credencial no ambiente do processo. Para timeout, compare a latência observada com `LLM_TIMEOUT_MS`. Para erro permanente, corrija a configuração antes de repetir. |
| Resposta fora do contrato | Reproduza com entrada sintética na suíte de avaliação. Confira a regra violada e preserve uma amostra anonimizada. O fallback configurado cobre erros recuperáveis do transporte ou serviço definidos no [cliente](../src/ai/llm-client.ts). |
| CI vermelho | Abra o primeiro passo com erro no [workflow](../.github/workflows/quality.yml). Diferencie instalação, auditoria de dependências, build, avaliação e testes de API. Baixe `playwright-test-results` quando gerado e relacione a falha ao commit. |

Registre commit, horário, teste e classe de erro. Aplique os [cuidados com dados sensíveis](sensitive-data.md) a logs, prompts e anexos. Em regressão confirmada, restaure a configuração conhecida e valide novamente. Se for necessário desfazer código já integrado, prepare um PR de reversão do commit e repita o CI. O [ADR](adr/README.md) descreve os limites do gate e do fallback.
