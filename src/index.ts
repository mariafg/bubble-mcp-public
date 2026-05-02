#!/usr/bin/env node
import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { BubbleClient } from "./bubble-client.js";

const appName = process.env.BUBBLE_APP_NAME;
const apiToken = process.env.BUBBLE_API_TOKEN;
const baseUrl = process.env.BUBBLE_BASE_URL;
const environment = (process.env.BUBBLE_ENVIRONMENT as "live" | "test") ?? "live";

if (!appName || !apiToken) {
  process.stderr.write(
    "Error: BUBBLE_APP_NAME and BUBBLE_API_TOKEN environment variables are required.\n"
  );
  process.exit(1);
}

const client = new BubbleClient({ appName, apiToken, baseUrl, environment });

const server = new Server(
  { name: "bubble-mcp", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

const ConstraintSchema = z.object({
  key: z.string().describe("The field name to filter on"),
  constraint_type: z
    .enum([
      "equals",
      "not equal",
      "is_empty",
      "is_not_empty",
      "text contains",
      "not text contains",
      "greater than",
      "less than",
      "in",
      "not in",
      "contains",
      "not contains",
      "geographic_search",
    ])
    .describe("The type of constraint"),
  value: z.unknown().optional().describe("The value to compare against"),
});

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "bubble_list_objects",
      description:
        "List objects of a given type from the Bubble database. Supports filtering, sorting, and pagination.",
      inputSchema: {
        type: "object",
        properties: {
          type: {
            type: "string",
            description: "The Bubble data type name (e.g. 'user', 'product')",
          },
          cursor: {
            type: "number",
            description: "Pagination cursor (offset). Defaults to 0.",
          },
          limit: {
            type: "number",
            description: "Number of results to return (max 100). Defaults to 100.",
          },
          sort_field: {
            type: "string",
            description: "Field name to sort by",
          },
          descending: {
            type: "boolean",
            description: "Sort in descending order. Defaults to false.",
          },
          constraints: {
            type: "array",
            description: "Array of filter constraints",
            items: {
              type: "object",
              properties: {
                key: { type: "string" },
                constraint_type: { type: "string" },
                value: {},
              },
              required: ["key", "constraint_type"],
            },
          },
        },
        required: ["type"],
      },
    },
    {
      name: "bubble_get_object",
      description: "Get a single object by its ID from the Bubble database.",
      inputSchema: {
        type: "object",
        properties: {
          type: { type: "string", description: "The Bubble data type name" },
          id: { type: "string", description: "The unique ID of the object" },
        },
        required: ["type", "id"],
      },
    },
    {
      name: "bubble_create_object",
      description: "Create a new object in the Bubble database.",
      inputSchema: {
        type: "object",
        properties: {
          type: { type: "string", description: "The Bubble data type name" },
          fields: {
            type: "object",
            description: "Key-value pairs of field names and values to set",
          },
        },
        required: ["type", "fields"],
      },
    },
    {
      name: "bubble_update_object",
      description: "Update an existing object in the Bubble database.",
      inputSchema: {
        type: "object",
        properties: {
          type: { type: "string", description: "The Bubble data type name" },
          id: { type: "string", description: "The unique ID of the object to update" },
          fields: {
            type: "object",
            description: "Key-value pairs of field names and new values",
          },
        },
        required: ["type", "id", "fields"],
      },
    },
    {
      name: "bubble_delete_object",
      description: "Delete an object from the Bubble database.",
      inputSchema: {
        type: "object",
        properties: {
          type: { type: "string", description: "The Bubble data type name" },
          id: { type: "string", description: "The unique ID of the object to delete" },
        },
        required: ["type", "id"],
      },
    },
    {
      name: "bubble_trigger_workflow",
      description:
        "Trigger a Bubble backend API workflow by name. The workflow must be enabled as an API workflow in the Bubble editor.",
      inputSchema: {
        type: "object",
        properties: {
          workflow_name: {
            type: "string",
            description: "The name of the API workflow to trigger",
          },
          body: {
            type: "object",
            description: "Parameters to pass to the workflow",
          },
        },
        required: ["workflow_name"],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case "bubble_list_objects": {
        const params = z
          .object({
            type: z.string(),
            cursor: z.number().optional(),
            limit: z.number().optional(),
            sort_field: z.string().optional(),
            descending: z.boolean().optional(),
            constraints: z.array(ConstraintSchema).optional(),
          })
          .parse(args);

        const result = await client.listObjects(params);
        return {
          content: [{ type: "text", text: JSON.stringify(result.response, null, 2) }],
        };
      }

      case "bubble_get_object": {
        const { type, id } = z
          .object({ type: z.string(), id: z.string() })
          .parse(args);

        const result = await client.getObject(type, id);
        return {
          content: [{ type: "text", text: JSON.stringify(result.response, null, 2) }],
        };
      }

      case "bubble_create_object": {
        const { type, fields } = z
          .object({ type: z.string(), fields: z.record(z.unknown()) })
          .parse(args);

        const result = await client.createObject(type, fields);
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      case "bubble_update_object": {
        const { type, id, fields } = z
          .object({
            type: z.string(),
            id: z.string(),
            fields: z.record(z.unknown()),
          })
          .parse(args);

        await client.updateObject(type, id, fields);
        return {
          content: [{ type: "text", text: `Successfully updated ${type} with id ${id}` }],
        };
      }

      case "bubble_delete_object": {
        const { type, id } = z
          .object({ type: z.string(), id: z.string() })
          .parse(args);

        await client.deleteObject(type, id);
        return {
          content: [{ type: "text", text: `Successfully deleted ${type} with id ${id}` }],
        };
      }

      case "bubble_trigger_workflow": {
        const { workflow_name, body } = z
          .object({
            workflow_name: z.string(),
            body: z.record(z.unknown()).optional().default({}),
          })
          .parse(args);

        const result = await client.triggerWorkflow(workflow_name, body);
        return {
          content: [{ type: "text", text: JSON.stringify(result, null, 2) }],
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    return {
      content: [{ type: "text", text: `Error: ${message}` }],
      isError: true,
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write("Bubble MCP server running on stdio\n");
}

main().catch((err) => {
  process.stderr.write(`Fatal error: ${err}\n`);
  process.exit(1);
});
