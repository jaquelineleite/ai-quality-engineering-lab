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

## Triagem de rede no Codex

Execute as sondagens a partir da mesma instância que roda o Playwright. Preserve a configuração de proxy e a validação TLS.

```bash
getent ahostsv4 serverest.dev
getent ahostsv4 apisandbox.openbankproject.com
curl -sS --max-time 15 -o /dev/null -w 'HTTP %{http_code}\n' https://serverest.dev/usuarios
curl -sS --max-time 15 -o /dev/null -w 'HTTP %{http_code}\n' https://apisandbox.openbankproject.com/obp/v4.0.0/banks
npm run test:api -- --project=quality-gate
```

No Codex foram observados `getaddrinfo EAI_AGAIN` no Playwright e HTTP 403 na tentativa de túnel CONNECT do proxy para ambos os serviços. O DNS local e a resolução pelo proxy podem produzir resultados diferentes. Um 403 no CONNECT ocorre antes da resposta da API. Confira se a política efetiva da instância inclui os dois domínios, repita as sondagens após a liberação e execute a suíte completa quando o HTTPS estiver acessível. Se o túnel funcionar, mas o Playwright continuar com erro de DNS, confira o caminho de proxy do cliente de testes. O projeto local `quality-gate` e a avaliação simulada podem ser executados durante o bloqueio.

## Incidente e retorno à operação

Registre ambiente, SHA, horário, projeto Playwright, classe do erro e alcance do impacto. Em falha externa, encaminhe os resultados de DNS e CONNECT ao responsável pela rede. Se a conexão chegar ao serviço, compare status HTTP e contrato com o esperado antes de atribuir uma regressão ao código. No CI, preserve o link da execução, o primeiro passo com falha e o artefato `playwright-test-results`. Localmente, use `test-results/results.json` da execução correspondente.

Para confirmar a recuperação, repita os projetos afetados e confira o relatório JSON da nova execução. Para um rollback de configuração do MCP ou do modelo, restaure a configuração anterior, reinicie o cliente MCP e confirme `initialize` e `tools/list`. Se o problema exigir reversão de código, valide o build e as suítes relevantes no PR de reversão.

## Claude pela API Anthropic

Defina `LLM_PROVIDER=anthropic`, `LLM_MODEL` com um identificador habilitado
na sua conta e `ANTHROPIC_API_KEY` por um cofre ou pela configuração de
segredos do ambiente. O processo local também pode ler um `.env` ignorado
pelo Git. Mantenha a chave fora de comandos que ficam no histórico, relatórios
e logs. A API usa `https://api.anthropic.com/v1/messages` e o cabeçalho
`x-api-key`. Esse modo ignora `LLM_API_URL` e `LLM_API_KEY` e rejeita
redirecionamentos. O modo padrão `openai-compatible` mantém a configuração
dos provedores existentes.

Valide o contrato sem rede com `npm run test:evaluation`. Os testes simulam
respostas, timeout, autenticação, limite de taxa e indisponibilidade. O
fallback opcional `LLM_FALLBACK_MODEL` pertence ao mesmo provedor. Um erro
de autenticação encerra a chamada. Em caso de timeout ou erro recuperável,
registre status, horário e modelo sem copiar conteúdo do corpo da resposta.

A integração real é opcional e pode gerar cobrança. Execute `npm run eval:failure`
com dados sintéticos somente após autorizar o consumo e verificar conectividade
a `api.anthropic.com`. Para medir latência e uso, configure dois modelos Claude
em `LLM_BENCHMARK_MODELS` e execute `npm run eval:benchmark`. A suíte reaproveita
o golden dataset e registra `input_tokens` e `output_tokens`. O custo fica
indisponível sem preços explícitos em `LLM_BENCHMARK_PRICES_JSON`. Com preços
configurados, o valor é uma estimativa linear que usa os contadores padrão e
fica sujeito às condições comerciais do provedor.
