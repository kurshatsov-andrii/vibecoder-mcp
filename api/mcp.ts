import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";

function createServer() {
const server = new McpServer({
  name: "vibecoder",
  version: "1.0.0",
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
  description: "Generate a detailed, project-specific Lovable implementation prompt from structured or free-form briefs.",
  inputSchema: {
    brief: z.string(),
    output_language: z.string().default("Ukrainian"),
    detail_level: z.enum(["standard", "advanced", "production-ready"]).default("production-ready")
  },
  annotations
}, async ({ brief, output_language, detail_level }) => {
  const get = (key: string, fallback: string) => {
    const line = brief.split("\n").find(x => new RegExp("^\\s*-?\\s*" + key + "\\s*:", "i").test(x));
    return line ? line.slice(line.indexOf(":") + 1).trim().replace(/[.]+$/, "") : fallback;
  };
  const captureAfter = (label: string, fallback: string) => {
    const match = brief.match(new RegExp(label + "\\s*:\\s*([^\\n]+)", "i"));
    return match && match[1] ? match[1].split(/\.\s+/)[0].trim().replace(/[.]+$/, "") : fallback;
  };
  const capture = (pattern: RegExp, fallback: string) => {
    const match = brief.match(pattern);
    return match && match[1] ? match[1].trim().replace(/[.]+$/, "") : fallback;
  };
  const name = get("project name", capture(/called\s+([^.;,]+)/i, "the requested website"));
  const type = get("project type", capture(/\b(sports event platform|e-commerce platform|online store|landing page|business website|portfolio|SaaS platform)\b/i, "website"));
  const goal = get("primary goal", capture(/(helps? [^.]+|allows? [^.]+|enables? [^.]+)/i, "Help visitors understand the offer and complete the main action"));
  const audience = get("audience", captureAfter("Target audience", "the audience described in the brief"));
  const style = get("visual style", captureAfter("Visual style", "modern, clear, and distinctive"));
  const theme = get("theme", brief.toLowerCase().includes("dark theme") ? "Dark" : brief.toLowerCase().includes("light theme") ? "Light" : "a coherent theme appropriate to the brand");
  const colors = get("brand colors", captureAfter("Brand colors", "derive a restrained palette from the supplied brand identity"));
  const pages = get("pages and sections", captureAfter("Pages", "Create the pages and sections required by the brief"));
  const action = get("primary action", captureAfter("Primary CTA", "Complete the main conversion action"));
  const prompt = [
    "# Build " + name + " in Lovable",
    "Act as a senior product designer, UX architect, and full-stack engineer. Build a complete, responsive " + type + ", not a static mockup.",
    "## Project overview", "- Goal: " + goal, "- Audience: " + audience, "- Required pages: " + pages, "- Primary CTA: " + action, "- Interface language: " + output_language,
    "## 1. Product structure and user journeys", "Create a clear page hierarchy using these requested pages: " + pages + ". Map the primary journey from discovery to " + action + ". Include empty, loading, validation, success, and error states.",
    "## 2. Design system", "Visual direction: " + style + ". Theme: " + theme + ". Brand colors: " + colors + ". Define accessible color tokens, typography, spacing, grid, radii, borders, shadows, icon style, and reusable component variants.",
    "## 3. Layout and responsive behavior", "Design mobile-first, then adapt for tablet and desktop. Specify navigation, responsive grids, content widths, image behavior, touch targets, and overflow prevention.",
    "## 4. Components and interactions", "Build reusable navigation, event cards and detail views where relevant, search and filters where relevant, forms, alerts, dialogs, and footer. Define hover, focus, active, disabled, loading, success, and error states. Every visible control must work.",
    "## 5. Forms, data, and integrations", "Implement the data and registration flows required by the brief with validation. Do not fake payments, submissions, authentication, or integrations. Document missing credentials and dependencies.",
    "## 6. Content and conversion", "Write useful copy for " + audience + ". Make the CTA " + action + " prominent. Never invent testimonials, statistics, certifications, prices, or claims.",
    "## 7. SEO and sharing", "Add unique titles and meta descriptions, semantic headings, descriptive URLs, Open Graph metadata, image alt text, and structured data only when supported by real content.",
    "## 8. Accessibility", "Use semantic landmarks, keyboard navigation, visible focus, sufficient contrast, form labels, accessible errors, dialog semantics, and reduced-motion support.",
    "## 9. Performance and reliability", "Optimize images, lazy-load below-the-fold media, avoid unnecessary dependencies and layout shifts, and provide robust loading and error states.",
    "## 10. Technical implementation", "Use Lovable supported defaults unless the brief specifies a stack. Keep components reusable, data typed where supported, and secrets out of client code.",
    "## 11. Motion and polish", "Use restrained transitions that reinforce hierarchy and feedback. Respect prefers-reduced-motion.",
    "## 12. Acceptance criteria", "- All requested pages exist and are reachable. - The primary journey works. - Mobile, tablet, and desktop layouts work. - Forms validate and show clear states. - Controls and keyboard focus work. - SEO and accessibility basics are present. - No fabricated claims or fake integrations remain.",
    "## Delivery", "Summarize implementation plan and assumptions in " + output_language + ", build the complete experience, verify the acceptance criteria, and report remaining dependencies.",
    "Detail level: " + detail_level + ". Preserve every explicit requirement in the original brief: " + brief,
    "The Lovable implementation prompt itself must be in English."
  ].join("\n\n");
  return { content: [{ type: "text", text: prompt }] };
});
server.registerTool("audit_website_requirements", {
  title: "Audit Website Requirements",
  description: "Audit the brief together with separately supplied audience and business goal.",
  inputSchema: { brief_or_plan: z.string(), target_audience: z.string().optional(), business_goal: z.string().optional() },
  annotations
}, async ({ brief_or_plan, target_audience, business_goal }) => {
  const combined = [brief_or_plan, target_audience ? "Target audience: " + target_audience : "", business_goal ? "Business goal: " + business_goal : ""].filter(Boolean).join("\n");
  const checks: Array<[string, RegExp, string]> = [
    ["Business goal and conversion event", /goal|ціл|conversion|конверс|increase|збільш|register|реєстрац/i, "Define one measurable conversion event and how it is tracked."],
    ["Audience and user needs", /audience|аудитор|користувач|customer|runner|бігун/i, "Describe user segments, needs, and barriers."],
    ["Mobile-first behavior", /mobile|мобіл|responsive|адаптив/i, "Specify mobile navigation, responsive layouts, and touch targets."],
    ["Page structure and navigation", /page|сторін|navigation|навігац|homepage|catalog|каталог/i, "List required pages, hierarchy, and routes."],
    ["SEO metadata and semantics", /seo|meta|schema|semantic|title|description/i, "Define titles, descriptions, heading hierarchy, and sharing metadata."],
    ["Accessibility", /accessibility|доступн|wcag|keyboard|contrast/i, "Specify keyboard access, focus, labels, contrast, and accessible errors."],
    ["Performance and loading", /performance|швидк|loading|оптиміз|lazy|cache/i, "Set performance expectations, image optimization, and loading states."],
    ["Forms and validation states", /form|форма|validation|валідац|registration|реєстрац/i, "Define fields, validation, consent, and success/error states."],
    ["Integrations and data flows", /integration|інтеграц|api|crm|payment|платіж|supabase/i, "List services, data exchanged, credentials, and failure handling."],
    ["Content and trust evidence", /content|контент|review|відгук|proof|testimonial|довір|organizer/i, "Identify real content and trust evidence; do not invent claims."]
  ];
  const covered = checks.filter(([, pattern]) => pattern.test(combined)).map(([label]) => label);
  const gaps = checks.filter(([, pattern]) => !pattern.test(combined));
  return { content: [{ type: "text", text: "# Website requirements audit\n\n**Context**\n- Audience: " + (target_audience || "Not specified") + "\n- Business goal: " + (business_goal || "Not specified") + "\n\n## Covered\n" + (covered.length ? covered.map(x => "- " + x).join("\n") : "- No clearly covered areas detected.") + "\n\n## Needs clarification or evidence\n" + (gaps.length ? gaps.map(([label, , recommendation]) => "- **" + label + "** — " + recommendation).join("\n") : "- No major coverage gaps detected.") + "\n\n## Recommendation\nPrioritize gaps affecting the primary user journey. This is a text-based audit, not a live technical scan. Mentioning a topic does not prove its implementation quality." }] };
});
server.registerTool("improve_lovable_prompt", {
  title: "Improve Lovable Prompt",
  description: "Produce a specific, ready-to-paste Lovable prompt that translates the original requirements and requested changes into concrete implementation tasks.",
  inputSchema: { current_prompt: z.string(), desired_change: z.string().optional(), preserve: z.string().optional() },
  annotations
}, async ({ current_prompt, desired_change, preserve }) => {
  const changes = desired_change || "Improve clarity, completeness, UX, and implementation precision without expanding product scope.";
  const protectedDetails = preserve || "Preserve every stated business requirement, brand fact, content item, and functional constraint.";
  const improved = [
    "# Lovable build specification",
    "Build a complete, working, mobile-first website from the requirements below. Do not merely describe a design or return another plan. Implement the pages, components, interactions, and states.",
    "## Original brief (source of truth)\n" + current_prompt,
    "## Required improvements (implement all)\n" + changes,
    "## Non-negotiable constraints\n" + protectedDetails,
    "## Information architecture",
    "Create the exact pages and sections requested in the brief. Define the navigation and page hierarchy. Make the main user journey clear from the homepage to the primary conversion action. Do not add unrelated features.",
    "## Visual design system",
    "Create a professional, coherent visual identity suited to the product. Define colors, typography, spacing, layout grid, container widths, borders, radii, shadows, iconography, and reusable component variants. Preserve any supplied brand assets, colors, and theme. Avoid generic template styling.",
    "## Required UI and functionality",
    "Implement every requested page and feature explicitly. Where relevant, build reusable event/content cards with clear hierarchy; functional search and filters with visible active/reset states; detail pages; and forms with required-field validation, helpful inline errors, loading, success, and failure states. Every visible button, link, filter, and menu must work.",
    "## User journeys and data behavior",
    "Map the main user journey step by step. Define what happens after each primary action, how data is collected and displayed, and what the user sees when there is no data, an error, or a successful submission. Never fake a completed submission, payment, account, or integration.",
    "## Responsive behavior",
    "Design mobile-first and then adapt for tablet and desktop. Specify navigation collapse, responsive card grids, filter behavior on small screens, form layout, readable type, touch-friendly controls, and prevention of horizontal overflow.",
    "## Content and trust",
    "Write concise, product-specific copy in the language required by the brief. Use only supplied facts. Do not invent testimonials, statistics, partner logos, prices, certifications, or claims. Mark missing real content as a placeholder.",
    "## SEO and accessibility",
    "Add unique page titles and meta descriptions, semantic heading order, descriptive URLs, Open Graph metadata, and meaningful image alt text. Use semantic landmarks, keyboard navigation, visible focus, sufficient contrast, labeled fields, accessible validation messages, and reduced-motion support.",
    "## Integrations, security, and performance",
    "Implement only integrations requested or necessary for the specified flows. List required credentials and environment variables; never expose secrets in client code. Optimize images, lazy-load non-critical media, minimize unnecessary dependencies, and provide stable loading and error states.",
    "## Acceptance criteria",
    "- Every requested page and improvement is implemented. - Original and protected requirements are preserved. - Navigation and all visible controls work. - Search and filters return and clear meaningful results when requested. - Forms validate and display loading, success, and error states. - Mobile, tablet, and desktop layouts are usable. - SEO and accessibility basics are present. - No fabricated claims or fake integrations remain.",
    "## Delivery",
    "Implement the complete website in Lovable. Before finishing, verify each acceptance criterion. Summarize what was built, assumptions made, and any remaining dependencies. Do not stop after producing a static mockup."
  ].join("\n\n");
  return { content: [{ type: "text", text: improved }] };
});

return server;
}

export default async function handler(req: any, res: any) {
  const server = createServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true
  });
  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("VibeCoder MCP request failed:", error);
    if (!res.headersSent) {
      res.statusCode = 500;
      res.setHeader("content-type", "application/json");
    }
    res.end(JSON.stringify({ error: "Internal MCP server error" }));
  }
}
