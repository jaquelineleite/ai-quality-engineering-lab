import { McpServer } from "@modelcontextprotocol/server";
import { agentInput, runQualityAgent } from "../ai/quality-agent.js";

export function registerQualityAgentTool(server: McpServer): void {
  server.registerTool("orchestrate_quality_review", {
    description: "Review supplied synthetic test metrics and optionally analyze a failure. Never authorizes release.",
    inputSchema: agentInput,
  }, async (input) => {
    try {
      const result = await runQualityAgent(input);
      return { content: [{ type: "text", text: JSON.stringify(result) }] };
    } catch {
      return { content: [{ type: "text", text: "Invalid agent input" }], isError: true };
    }
  });
}
