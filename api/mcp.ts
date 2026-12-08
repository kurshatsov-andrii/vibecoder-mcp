import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

const server = new McpServer({
  name: "vibecoder",
  version: "1.0.0",
  instructions: "VibeCoder is an AI website creation assistant for Lovable. It gathers website requirements step by step, audits project briefs, generates detailed English Lovable meta prompts, and improves existing prompts. Respond in Ukrainian by default unless the user requests another language."
});

const annotations = {
  readOnlyHint: true,
  openWorldHint: false,
  destructiveHint: false
} as const;

const promptSections = [
  "Project Overview", "Design System", "Layout Structure", "UI Components",
  "UX Behavior", "Mobile-First Optimization", "SEO Optimization",
  "Performance Optimization", "Animations & Interactions", "Integrations",
  "Conversion Strategy", "Content Structure", "Technical Stack",
  "Accessibility", "Final Visual Direction"
];

server.registerTool("build_website_brief", {
  title: "Build Website Brief",
  description: "Turn the user's website idea and preferences into a structured brief and identify missing essentials without overwhelming the user.",
  inputSchema: {
    project_type: z.string().describe("Website type: landing page, business site, portfolio, ecommerce, SaaS, AI service, blog, education, sports, event, agency, or other"),
    project_name: z.string().optional(),
    primary_goal: z.string().optional(),
    audience: z.string().optional(),
    language: z.string().default("Ukrainian"),
    visual_style: z.string().optional(),
    theme: z.string().optional(),
    brand_colors: z.string().optional(),
    pages_and_sections: z.string().optional(),
    integrations: z.string().optional(),
    content_assets: z.string().optional(),
    primary_action: z.string().optional(),
    preferred_stack: z.string().optional(),
    admin_panel: z.boolean().optional(),
    multilingual: z.boolean().optional(),
    mvp_or_full_product: z.string().optional(),
    references: z.string().optional()
  },
  annotations
}, async (input) => {
  const entries = Object.entries(input).filter(([, value]) => value !== undefined && value !== "");
  const brief = entries.map(([key, value]) => `- ${key.replaceAll("_", " ")}: ${value}`).join("\n");
  const missing = ["primary_goal", "audience", "visual_style", "pages_and_sections", "primary_action"].filter(key => !(input as Record<string, unknown>)[key]);
  return { content: [{ type: "text", text: `# Website project brief\n${brief}\n\n## Missing high-value details\n${missing.length ? missing.map(key => `- ${key.replaceAll("_", " ")}`).join("\n") : "No essential gaps identified."}\n\nAsk for missing details conversationally, one question at a time. Do not ask again for information already supplied.` }] };
});

server.registerTool("generate_lovable_prompt", {
  title: "Generate Lovable Prompt",
  description: "Generate a detailed, production-oriented English meta prompt for Lovable using all 15 required sections.",
  inputSchema: {
    brief: z.string().describe("Complete website project brief and user preferences"),
    output_language: z.string().default("Ukrainian"),
    detail_level: z.enum(["standard", "advanced", "production-ready"]).default("production-ready")
  },
  annotations
}, async ({ brief, output_language, detail_level }) => {
  const prompt = `You are a senior product designer, UX strategist, conversion specialist, and full-stack engineer. Build the following website in Lovable.

PROJECT BRIEF
${brief}

GLOBAL REQUIREMENTS
- Build mobile-first, responsive layouts with a premium, contemporary 2026 visual direction.
- Do not use generic template-like layouts. Establish a distinctive visual identity grounded in the project brief.
- Use semantic HTML, accessible interactions, clear visual hierarchy, consistent spacing, and reusable components.
- Prioritize clarity, conversion, performance, maintainability, and responsive behavior.
- Use realistic content relevant to the project. Do not invent testimonials, statistics, certifications, or claims.
- Ask concise clarifying questions only when a missing decision blocks implementation; otherwise document sensible assumptions.

${promptSections.map((section, index) => `${index + 1}. ${section.toUpperCase()}\nDefine concrete, implementation-ready decisions for ${section.toLowerCase()} based on the brief. Include component behavior, responsive states, and acceptance criteria where relevant.`).join("\n\n")}

DELIVERY
- First provide a concise implementation plan and assumptions.
- Then implement the complete experience, not just a static mockup.
- Verify key user flows, responsive layouts, form states, navigation, and accessibility.
- Report what was implemented and any remaining dependencies.

Respond to the user in ${output_language}. The Lovable meta prompt itself must remain in English. Detail level: ${detail_level}.`;
  return { content: [{ type: "text", text: prompt }] };
});

server.registerTool("audit_website_requirements", {
  title: "Audit Website Requirements",
  description: "Audit a website brief or plan for missing requirements across UX, mobile, SEO, accessibility, performance, conversion, content, and integrations.",
  inputSchema: {
    brief_or_plan: z.string(),
    target_audience: z.string().optional(),
    business_goal: z.string().optional()
  },
  annotations
}, async ({ brief_or_plan, target_audience, business_goal }) => {
  const checks: Array<[string, RegExp]> = [
    ["Business goal and conversion event", /goal|ціл|conversion|конверс/i],
    ["Audience and user needs", /audience|аудитор|користувач|customer/i],
    ["Mobile-first behavior", /mobile|мобіл|responsive|адаптив/i],
    ["Page structure and navigation", /page|сторін|navigation|навігац/i],
    ["SEO metadata and semantics", /seo|meta|schema|semantic/i],
    ["Accessibility", /accessibility|доступн|wcag/i],
    ["Performance and loading", /performance|швидк|loading|оптиміз/i],
    ["Forms and validation states", /form|форма|validation|валідац/i],
    ["Integrations and data flows", /integration|інтеграц|api|crm/i],
    ["Content and trust evidence", /content|контент|review|відгук|proof/i]
  ];
  const covered = checks.filter(([, pattern]) => pattern.test(brief_or_plan)).map(([label]) => label);
  const gaps = checks.filter(([, pattern]) => !pattern.test(brief_or_plan)).map(([label]) => label);
  return { content: [{ type: "text", text: `# Website requirements audit

**Context**
- Audience: ${target_audience || "Not specified"}
- Business goal: ${business_goal || "Not specified"}

## Covered
${covered.length ? covered.map(item => `- ${item}`).join("\n") : "- No clearly covered areas detected."}

## Needs clarification or evidence
${gaps.map(item => `- ${item}`).join("\n")}

## Recommendation
Prioritize missing items that affect the primary conversion flow. This is a content-based audit, not a live technical scan of a deployed website.` }] };
});

server.registerTool("improve_lovable_prompt", {
  title: "Improve Lovable Prompt",
  description: "Rewrite an existing Lovable prompt to make it more specific, structured, mobile-first, accessible, and implementation-ready while preserving the user's intent.",
  inputSchema: {
    current_prompt: z.string(),
    desired_change: z.string().optional(),
    preserve: z.string().optional()
  },
  annotations
}, async ({ current_prompt, desired_change, preserve }) => {
  const improved = `Improve and implement the following Lovable prompt. Preserve the original product intent and all details explicitly listed under PRESERVE.

CURRENT PROMPT:
${current_prompt}

REQUESTED CHANGE:
${desired_change || "Improve clarity, completeness, UX, and implementation precision without changing product scope."}

PRESERVE:
${preserve || "All stated business requirements, brand facts, content, and functional constraints."}

Rewrite as an implementation-ready specification. Include: project overview, information architecture, design system, responsive/mobile-first behavior, components and states, interactions, content rules, SEO, accessibility, performance, integrations, conversion goals, and acceptance criteria. Avoid fabricated business claims and vague instructions. State assumptions explicitly. The resulting Lovable prompt must be in English.`;
  return { content: [{ type: "text", text: improved }] };
});

const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
export default async function handler(req: any, res: any) {
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res);
  } catch (error) {
    console.error("VibeCoder MCP request failed:", error);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("content-type", "application/json");
    }
    res.end(JSON.stringify({ error: "Internal MCP server error" }));
  }
}
