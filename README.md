# Bubble MCP Connector

An [MCP (Model Context Protocol)](https://modelcontextprotocol.io) server that connects Claude to your [Bubble.io](https://bubble.io) app, enabling full CRUD access to your Bubble database and the ability to trigger backend workflows.

## Tools

| Tool | Description |
|------|-------------|
| `bubble_list_objects` | List objects of any data type, with filtering, sorting, and pagination |
| `bubble_get_object` | Fetch a single object by ID |
| `bubble_create_object` | Create a new object in your Bubble database |
| `bubble_update_object` | Update fields on an existing object |
| `bubble_delete_object` | Delete an object |
| `bubble_trigger_workflow` | Trigger a Bubble backend API workflow |

## Requirements

- Node.js 18+
- A Bubble app with the **Data API** enabled (Settings → API → Enable Data API)
- A Bubble API token (Settings → API → Generate a new API token)

## Setup

### 1. Enable the Bubble Data API

In your Bubble app editor:
1. Go to **Settings → API**
2. Enable **Data API**
3. Enable **Workflow API** if you want to trigger workflows
4. Under **Data API**, check the data types you want to expose
5. Generate or copy your **API token**

### 2. Install and build

```bash
npm install
npm run build
```

### 3. Configure Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "bubble": {
      "command": "node",
      "args": ["/path/to/bubble-mcp/dist/index.js"],
      "env": {
        "BUBBLE_APP_NAME": "your-app-name",
        "BUBBLE_API_TOKEN": "your-api-token"
      }
    }
  }
}
```

### 4. Configure Claude Code (CLI)

```bash
claude mcp add bubble -- node /path/to/bubble-mcp/dist/index.js
```

Then set the environment variables:

```bash
export BUBBLE_APP_NAME=your-app-name
export BUBBLE_API_TOKEN=your-api-token
```

Or use `npx` after publishing:

```json
{
  "mcpServers": {
    "bubble": {
      "command": "npx",
      "args": ["bubble-mcp"],
      "env": {
        "BUBBLE_APP_NAME": "your-app-name",
        "BUBBLE_API_TOKEN": "your-api-token"
      }
    }
  }
}
```

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `BUBBLE_APP_NAME` | Yes | Your Bubble app name (e.g. `myapp` from `myapp.bubbleapps.io`) |
| `BUBBLE_API_TOKEN` | Yes | Your Bubble API token |
| `BUBBLE_BASE_URL` | No | Custom domain (e.g. `https://app.mycompany.com`). Overrides `BUBBLE_APP_NAME` for URL construction. |
| `BUBBLE_ENVIRONMENT` | No | `live` (default) or `test` — use `test` to target the Bubble test version |

## Example Usage

Once connected, you can ask Claude things like:

- *"Show me all users who signed up this week"*
- *"Create a new product called 'Widget' with price 29.99"*
- *"Update the order with ID abc123 to mark it as shipped"*
- *"Trigger the send-welcome-email workflow for user xyz"*

## Filtering

The `bubble_list_objects` tool supports Bubble's constraint syntax:

```json
{
  "type": "order",
  "constraints": [
    { "key": "status", "constraint_type": "equals", "value": "pending" },
    { "key": "total", "constraint_type": "greater than", "value": 100 }
  ],
  "sort_field": "Created Date",
  "descending": true,
  "limit": 25
}
```

## License

MIT
