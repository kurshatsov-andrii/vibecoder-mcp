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
  description: "Turn an existing website prompt and requested changes into a feature-specific, implementation-ready Lovable specification with explicit UI, data, interaction, and acceptance requirements.",
  inputSchema: { current_prompt: z.string(), desired_change: z.string().optional(), preserve: z.string().optional() },
  annotations
}, async ({ current_prompt, desired_change, preserve }) => {
  const source = current_prompt + "\n" + (desired_change || "");
  const has = (pattern: RegExp) => pattern.test(source);
  const isEvents = has(/event|race|run club|running club|running|біг|забіг|поді|старт/i);
  const wantsCards = has(/card|cards|картк/i) || isEvents;
  const wantsSearch = has(/search|пошук/i);
  const wantsFilters = has(/filter|фільтр/i);
  const wantsRegistration = has(/registration|register|sign.?up|реєстрац|запис/i);
  const wantsForm = wantsRegistration || has(/form|форма/i);
  const wantsSEO = has(/seo|search engine|пошуков/i);
  const wantsAccessibility = has(/accessibility|accessible|доступн|wcag/i);
  const wantsMobile = has(/mobile|mobile.?first|responsive|адаптив|мобіл/i);
  const changes = desired_change || "Improve clarity, completeness, UX, and implementation precision without expanding product scope.";
  const protectedDetails = preserve || "Preserve every stated business requirement, brand fact, content item, and functional constraint.";
  const featureSpecs: string[] = [];
  if (isEvents && wantsCards) featureSpecs.push(
    "EVENT LIST AND EVENT CARD SPECIFICATION: Each event card must show the event name, date and start time when provided, venue/city, distance or race format when provided, current registration status, and a clear event-detail action. Use consistent date formatting. Visually distinguish open, sold-out, completed, and postponed states only when the underlying data supports them. Clicking a card opens its matching event detail page, not a generic page."
  );
  if (wantsSearch) featureSpecs.push(
    "SEARCH SPECIFICATION: Provide a visible search field with a clear label and placeholder. Search the relevant displayed records by their meaningful text fields (such as event name, location, or description, where those fields exist). Update results as the user types or submits, show a useful no-results state, and provide a clear-search control. Do not make a decorative, non-functional search box."
  );
  if (wantsFilters) featureSpecs.push(
    "FILTER SPECIFICATION: Derive filters from fields that actually exist in the brief or data model. For events, suitable filters may include date/time period, city or location, distance, event type, and registration availability, but implement only those supported by the product requirements. Filters must combine predictably, update the visible result count, show active selections, offer a reset-all action, and have usable mobile controls."
  );
  if (wantsRegistration && isEvents) featureSpecs.push(
    "EVENT REGISTRATION FLOW: From an event detail page, the user selects the registration action and sees a form tied to that specific event. Collect only necessary participant details; use name and email as the minimum only if no more specific fields are supplied. If distance/category selection is relevant, make it explicit. Validate required fields and email format, prevent duplicate submissions while processing, preserve entered values after recoverable errors, and show a confirmation state identifying the selected event. Do not claim a registration is stored or confirmed unless a real backend/API is connected. If no backend is specified, implement a clearly labeled demo flow and state what backend endpoint is required for production."
  );
  else if (wantsForm) featureSpecs.push(
    "FORM SPECIFICATION: List every field implied by the brief, mark required versus optional, define input type and validation rule for each, provide inline error text, disable or guard duplicate submission while processing, and show explicit success and failure states. Preserve entered values after recoverable errors. Connect submission to a real configured service; otherwise label the behavior as a demo and identify the missing production integration."
  );
  if (isEvents) featureSpecs.push(
    "EVENT DATA MODEL: Define an Event record with stable id, title, description, start date/time, location, event type/distance where applicable, image, registration status, and detail content. Only require fields supported by the brief. The event list, detail page, search, filters, and registration flow must use the same event record so selected event details remain consistent. Provide realistic sample data only as clearly identified demo content."
  );
  if (wantsSEO) featureSpecs.push(
    "SEO IMPLEMENTATION: Give each public page a unique title and meta description. Use descriptive, stable URLs for event detail pages, one clear H1 per page, logical H2/H3 hierarchy, canonical URLs where applicable, Open Graph metadata, descriptive internal links, and meaningful alt text. Do not generate fake structured data or index private/account/confirmation pages."
  );
  if (wantsAccessibility) featureSpecs.push(
    "ACCESSIBILITY IMPLEMENTATION: All functionality must work by keyboard. Use semantic buttons and links, associated labels, visible focus indicators, sufficient text/control contrast, announced validation and status messages, logical focus order, and reduced-motion preferences. Do not use color as the only status indicator."
  );
  if (wantsMobile) featureSpecs.push(
    "MOBILE-FIRST ACCEPTANCE: At narrow viewport widths, navigation must collapse into an accessible menu; cards must become a readable single-column layout; filters must remain discoverable without covering content; forms must use full-width controls; tap targets must be comfortably sized; and no page may have horizontal overflow. Verify tablet and desktop layouts as well."
  );
  const improved = [
    "# Lovable implementation specification",
    "Build and implement the complete website described below. Treat the original prompt as the source of truth. Do not return a plan instead of building the product. Do not omit requested features or replace functional behavior with decorative mockups.",
    "## 1. Original prompt — preserve exactly\n" + current_prompt,
    "## 2. Requested changes — implement each one\n" + changes,
    "## 3. Non-negotiable constraints\n" + protectedDetails,
    "## 4. Product structure and user journeys",
    "Identify the actual user types, primary business outcome, and primary user journey from the supplied requirements. Create the requested pages and navigation only. For each page, specify its purpose, key content, primary action, and destination after that action. Connect the homepage, listing pages, detail pages, and forms into one coherent journey where applicable. Do not invent extra pages or product capabilities.",
    "## 5. Feature-specific implementation requirements",
    featureSpecs.length ? featureSpecs.join("\n\n") : "Translate every feature named in the original prompt and requested changes into a concrete specification: identify its UI elements, input/output data, user action, resulting state, validation, and empty/error/success behavior. Do not add features that were not requested.",
    "## 6. Visual system and page composition",
    "Define a product-appropriate visual direction and explicit design tokens for colors, typography, spacing, content width, grid, borders, radii, shadows, icons, and button variants. Use a consistent header, navigation, footer, page headings, and content hierarchy. Use supplied brand colors/assets if present. Avoid generic template styling and excessive gradients. Explain the visual hierarchy of each requested page.",
    "## 7. Functional behavior and states",
    "For every interactive element, specify its trigger and exact result. All links, buttons, menus, tabs, filters, dialogs, and form controls must work. Define loading, empty, disabled, validation, success, and error states wherever relevant. Keep state consistent between related pages. Never simulate a successful payment, account creation, registration, or data save unless a real service performs it.",
    "## 8. Content rules",
    "Write clear, specific copy in the language requested by the original prompt. Use only supplied facts for prices, dates, locations, partners, testimonials, statistics, and claims. Mark unknown content as an editable placeholder; do not fabricate proof or business facts.",
    "## 9. Responsive implementation",
    "Implement mobile-first layouts, then verify tablet and desktop. Specify breakpoint behavior for navigation, grids, content spacing, images, forms, and filters. Prevent horizontal overflow and preserve readable line lengths and touch-friendly controls.",
    "## 10. SEO, accessibility, security, and performance",
    "Implement the requested SEO and accessibility improvements as working page-level requirements, not just general intentions. Use semantic HTML, keyboard access, visible focus, labeled inputs, accessible status/error announcements, optimized images, lazy loading for non-critical media, and no exposed secrets. Use only integrations required by the brief; document credentials and backend dependencies.",
    "## 11. Acceptance checklist — verify before completion",
    "- Every page explicitly requested in the original prompt exists and is reachable.",
    "- Every requested improvement is implemented as a working feature.",
    "- The main user journey can be completed from its entry point to its intended outcome.",
    "- Cards display the specified data and open the correct detail content, where cards are requested.",
    "- Search and filters change the actual displayed results, where requested.",
    "- Forms validate each field and show processing, success, and failure states.",
    "- No visible control is decorative or non-functional.",
    "- Mobile, tablet, and desktop layouts are usable and have no horizontal overflow.",
    "- SEO and accessibility requirements are implemented on the relevant pages.",
    "- No fabricated business claims or fake integrations remain.",
    "## 12. Delivery instructions",
    "Build the website in Lovable now. After implementation, test the main journey and each requested interaction against the checklist. Report what is implemented, what assumptions were necessary, and which real backend services, credentials, or content are still required. Do not stop at a wireframe, static mockup, or another planning document."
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
