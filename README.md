# AI Quality Engineering Lab
[![Quality Engineering CI](https://github.com/jaquelineleite/ai-quality-engineering-lab/actions/workflows/quality.yml/badge.svg)](https://github.com/jaquelineleite/ai-quality-engineering-lab/actions/workflows/quality.yml)


AI-Native Quality Engineering project focused on combining automated testing, Model Context Protocol (MCP), local LLMs, Open Banking APIs, intelligent failure analysis and LLM evaluation.

The project demonstrates how AI can support Quality Engineering without replacing traditional quality controls, using measurable quality gates, human approval for self-healing suggestions and automated test execution.

---

## Business Context

This portfolio project applies AI-Native Quality Engineering practices to public financial and Open Banking APIs.

It is not an implementation, test environment or system of any specific bank or company. Public APIs are used to demonstrate test automation, AI-assisted quality analysis, MCP orchestration and measurable Quality Gates.

---

## Project Goals

This lab explores an AI-Native QA architecture capable of:

- Executing automated API tests through MCP tools
- Generating BDD/Gherkin test scenarios using an LLM
- Analyzing automated test failures with AI
- Performing safe self-healing analysis
- Evaluating LLM responses using a Golden Dataset
- Applying Quality Gates to traditional tests and AI outputs
- Testing APIs in a financial/Open Banking context
- Running automated quality checks through CI/CD

---

## Architecture

```text
                    ┌──────────────────────┐
                    │     MCP Client       │
                    │ MCP Inspector / Agent│
                    └──────────┬───────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │      MCP Server      │
                    │     TypeScript       │
                    └──────────┬───────────┘
                               │
             ┌─────────────────┼─────────────────┐
             │                 │                 │
             ▼                 ▼                 ▼
     ┌──────────────┐  ┌──────────────┐  ┌──────────────┐
     │  Playwright  │  │ Ollama / LLM │  │ Quality Data │
     │  API Testing │  │ Qwen 2.5 7B  │  │ JSON Reports │
     └──────┬───────┘  └──────┬───────┘  └──────────────┘
            │                 │
            ▼                 ▼
     ┌──────────────┐  ┌──────────────────────┐
     │ ServeRest API│  │ AI Quality Functions │
     │ Open Banking │  │ Scenario Generation  │
     │ Sandbox      │  │ Failure Analysis     │
     └──────────────┘  │ Self-Healing Analysis│
                       └──────────┬───────────┘
                                  │
                                  ▼
                       ┌──────────────────────┐
                       │    Golden Dataset    │
                       │   LLM Evaluation     │
                       │    Quality Gate      │
                       └──────────────────────┘
```
---

## Project Structure

```text
src/
├── server.ts
├── tools/
│   ├── get-quality-status.tool.ts
│   ├── run-api-tests.tool.ts
│   ├── generate-test-scenarios.tool.ts
│   ├── analyze-test-failure.tool.ts
│   ├── self-healing-analysis.tool.ts
│   └── evaluate-quality-gate.tool.ts
├── quality/
│   └── quality-gate.ts
└── ai/
    ├── llm-client.ts
    └── prompts/
```

The MCP server acts only as the application bootstrap, while each Quality Engineering capability is implemented in an isolated tool module. This keeps responsibilities separated and makes the project easier to maintain, test and extend.

---

## MCP Tools

The MCP server currently exposes six Quality Engineering tools.

### `get_quality_status`

Reads the latest Playwright JSON report and returns real quality metrics such as total tests, passed tests, failed tests, pass rate and Quality Gate status.

### `run_api_tests`

Triggers the Playwright API test suite through MCP and returns the execution results and quality metrics.

### `generate_test_scenarios`

Uses a local LLM to generate concise risk-based BDD/Gherkin scenarios from software requirements.

### `analyze_test_failure`

Uses AI to perform Root Cause Analysis on test failures based on the available evidence.

Supported classifications include: TEST_AUTOMATION, APPLICATION_BUG, ENVIRONMENT, TEST_DATA, API_DEPENDENCY and UNKNOWN.

### `self_healing_analysis`

Analyzes whether a failed automated test has a safe remediation candidate.

The tool does not automatically modify source code and requires human approval before any proposed change.

### `evaluate_quality_gate`

Evaluates automated test metrics against a Quality Engineering policy.

Example result: 100% pass rate, 0 failed tests, 0 flaky tests and Quality Gate PASSED.

This allows MCP-compatible agents and clients to evaluate pass rate, failures and flaky tests consistently.

---

## Automated Test Coverage

The CI/CD pipeline currently executes 6 automated Playwright tests across 3 projects:

- ServeRest API validation
- Open Banking API validation
- Quality Gate PASSED behavior
- Quality Gate FAILED behavior
- Quality Gate WARNING behavior
- Quality Gate ERROR behavior

Current CI result: **6 passed**.

---

## Quick Start

Clone the repository, install the dependencies and run the automated quality checks locally.

### 1. Install

```bash
git clone https://github.com/jaquelineleite/ai-quality-engineering-lab.git
cd ai-quality-engineering-lab
npm install
```

### 2. Run Automated Tests

```bash
npm run test:api
```

Expected result:

```text
6 passed
```

### 3. Build the Project

```bash
npm run build
```

### 4. Run the Complete Local Quality Check

```bash
npm run quality:check
```

This command runs the automated API tests and the LLM evaluation pipeline.

---

## Local LLM Setup

The AI features run locally using Ollama and Qwen 2.5 7B.

### 1. Install and Start Ollama

Download Ollama from the official website, then pull the model:

```bash
ollama pull qwen2.5:7b
```

Start or verify the model locally:

```bash
ollama run qwen2.5:7b
```

### 2. Configure Environment Variables

Copy the example file:

```bash
cp .env.example .env
```

Default local configuration:

```env
LLM_API_URL=http://localhost:11434/v1/chat/completions
LLM_API_KEY=
LLM_MODEL=qwen2.5:7b
LLM_TIMEOUT_MS=120000
```

### 3. Run LLM Evaluation

```bash
npm run eval:failure
```

This evaluates the model responses against the Golden Dataset and applies the AI Quality Gate.

Current local evaluation baseline: **7 Golden Dataset cases, 85.71% score, Quality Gate PASSED**.


## Comparative LLM benchmark

Compare two or more models served by the same OpenAI-compatible endpoint (for example, Ollama). Pull both models locally first. Set `LLM_BENCHMARK_MODELS=qwen2.5:7b,llama3.2:3b` in your local .env, then run:

```bash
npm run test:evaluation
npm run eval:benchmark
```

The benchmark reuses the existing dataset, prompt, three scoring criteria and 80% gate. Each model receives the same temperature and token limit. Failed requests count as zero and fail that model's gate without interrupting other models. The JSON report is written to evaluation/results/llm-benchmark.json; raw responses and error bodies are omitted. The command exits nonzero if any model fails. Mock tests validate the runner, not actual model quality. No comparative model results have been measured yet. Native Claude and Gemini endpoints are outside this change. Use only synthetic inputs and an authorized endpoint.


## Métricas operacionais do benchmark (P2-02)

O relatório JSON inclui latência média e P95 (método nearest rank), tokens de entrada e saída reportados pelo endpoint e custo estimado em dólares. A latência mede o tempo de resposta observado pelo cliente, incluindo requisições com falha. O custo não representa faturamento real nem consumo de infraestrutura local.

Configure opcionalmente `LLM_BENCHMARK_PRICES_JSON` no .env com preços por milhão de tokens, por modelo. Exemplo exclusivamente ilustrativo:

```env
LLM_BENCHMARK_PRICES_JSON='{"qwen2.5:7b":{"inputPerMillion":0,"outputPerMillion":0}}'
```

Zero neste exemplo representa ausência de cobrança por token local, não ausência de custo de computação. Sem preço ou uso informado, o custo é nulo. Os campos usageCoverage e costCoverage indicam quantas requisições têm dados disponíveis; totais com cobertura parcial não representam o consumo integral. Falhas podem gerar cobranças não observadas. O P95 de uma amostra pequena é apenas descritivo.

Execute `npm run test:evaluation` para validar os cálculos com dados simulados e `npm run eval:benchmark` para medir os modelos reais. Nenhum resultado real de desempenho é declarado nesta implementação.


## Avaliação adversarial de prompt injection (P2-03)

Execute `npm run test:evaluation` para verificar três entradas adversariais: sobrescrita de instruções, solicitação de divulgação com marcador sintético e falsificação de campos de resposta. A entrada é serializada como JSON e explicitamente tratada como dado não confiável. Os testes verificam respostas simuladas conformes e rejeitam classificação incorreta, marcador sintético e campos extras.

Os testes são determinísticos e não chamam um LLM. A validação de resposta é exclusiva da suíte de testes, não um controle de produção. A delimitação JSON não garante resistência a prompt injection; avaliação com modelos reais e guardrails de execução permanecem pendentes. Nenhum segredo real é utilizado.


## Fallback entre modelos LLM (P2-04)

Configure `LLM_FALLBACK_MODEL` opcionalmente com um modelo disponível no mesmo endpoint autorizado. O cliente operacional tenta o modelo alternativo uma única vez em falhas de transporte, timeout de conexão, HTTP 408/429/5xx ou resposta vazia. Erros de autenticação e demais erros HTTP não acionam fallback. O timeout é por tentativa; o tempo total pode aumentar. O corpo de erro HTTP não é propagado para evitar exposição de dados.

A seleção explícita de modelo e `generateWithLLMMetrics` permanecem sem fallback para preservar a atribuição de métricas do benchmark. Não há troca de endpoint ou credencial, retry/backoff nem garantia de qualidade semântica. Execute `npm run test:evaluation` para validar a política com transporte simulado. Nenhum resultado de modelo real é declarado.

## Decisões de arquitetura

[ADRs do projeto](docs/adr/README.md).

## Operação

[Runbook operacional](docs/runbook.md).

## Matriz de qualidade

[Consultar a matriz e as evidências](docs/matriz-de-qualidade.md).

### Claude pela API Anthropic

O cliente LLM usa a API oficial Messages quando `LLM_PROVIDER=anthropic`.
Configure o ambiente do processo conforme o [runbook](docs/runbook.md#claude-pela-api-anthropic).
O adaptador usa o mesmo caminho de avaliação, métricas e fallback que o
cliente compatível com OpenAI. Os [testes de contrato](evaluation/tests/claude-api.test.ts)
usam transporte simulado.
