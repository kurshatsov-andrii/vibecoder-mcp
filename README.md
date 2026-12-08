# VibeCoder MCP

VibeCoder — AI Website Creator for Lovable.

Remote MCP server using Streamable HTTP.

## MCP tools
- `build_website_brief` — structure a user's website requirements.
- `generate_lovable_prompt` — generate a detailed English meta prompt for Lovable.
- `audit_website_requirements` — audit a brief or plan for gaps.
- `improve_lovable_prompt` — improve an existing Lovable prompt.

## Local development
```bash
npm install
npm run dev
```

## Vercel deployment
Import this repository into Vercel. The MCP endpoint is:
`https://YOUR-DEPLOYMENT.vercel.app/api/mcp`

## Scope
This MCP prepares and audits prompts. It does not claim to directly create, inspect, or modify Lovable projects unless a separate authorized Lovable integration is configured.
