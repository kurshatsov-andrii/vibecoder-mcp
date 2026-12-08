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
    const value = match && (match[1] || match[2] || match[3]);
    return value ? value.trim().replace(/[.]+$/, "") : fallback;
  };
  const name = get("project name", capture(/called\s+([^.;,]+)/i, "the requested website"));
  const type = get("project type", capture(/\b(sports event platform|e-commerce platform|online store|online shop|ecommerce(?: website| store)?|landing page|business website|portfolio|SaaS platform)\b/i, "website"));
  const goal = get("primary goal", capture(/(?:primary goal|goal)\\s*:\\s*([^\\n.]+)|((?:the store )?sells?\\s+[^.\\n]+|selling\\s+[^.\\n]+|purchase\\s+[^.\\n]+|buy\\s+[^.\\n]+|helps?\\s+[^.\\n]+|allows?\\s+[^.\\n]+|enables?\\s+[^.\\n]+)/i, "Help visitors understand the offer and complete the main action"));
  const audience = get("audience", captureAfter("Target audience", "the audience described in the brief"));
  const style = get("visual style", captureAfter("Visual style", "modern, clear, and distinctive"));
  const themeRaw = get("theme", capture(/\btheme\s*:\s*(light|dark)\b/i, brief.match(/\b(light|dark)\s+theme\b/i)?.[1] || ""));
  const theme = themeRaw ? themeRaw.charAt(0).toUpperCase() + themeRaw.slice(1).toLowerCase() : "a coherent theme appropriate to the brand";
  const colors = get("brand colors", captureAfter("Brand colors", "derive a restrained palette from the supplied brand identity"));
  const pages = get("pages and sections", captureAfter("Pages", "Create the pages and sections required by the brief"));
  const action = get("primary action", captureAfter("Primary CTA", "Complete the main conversion action"));
  const isEcommerce = /online store|online shop|e-commerce|ecommerce|інтернет-магазин|магазин/i.test(type + " " + brief);
  const domainSpecs = isEcommerce ? [
    "ECOMMERCE PRODUCT CATALOG: Create product categories and category filters, product cards with real product name, image, price, availability, and clear add-to-cart action. Product detail pages must show description, specifications, variants where supplied, price, stock status, quantity selector, and related products only when supported by data.",
    "SHOPPING CART AND CHECKOUT: Persist cart contents across navigation and refresh using the selected application architecture. Support quantity updates, item removal, subtotal, delivery cost when known, and a transparent total. Checkout must collect only necessary customer, delivery, and contact details; validate fields; show order review; prevent duplicate submissions; and provide clear confirmation and error states.",
    "ORDERS, INVENTORY, AND PAYMENTS: Define Product, Category, Cart, CartItem, Order, OrderItem, Customer, and Payment data entities with IDs, prices, quantities, currency, stock status, and timestamps. Prices and totals must be recalculated and validated on the server. Do not mark an order paid based only on a browser redirect. Keep payment provider credentials server-side and use verified provider callbacks/webhooks. If no provider or credentials are specified, implement a clearly documented integration boundary rather than a fake payment flow.",
    "STORE OPERATIONS: Provide product search, category filters, sorting where relevant, empty search results, out-of-stock states, order status, and an admin workflow for managing products and orders only if an admin panel is in scope. Never invent product prices, stock levels, delivery terms, or payment methods."
  ] : [];
  const prompt = [
    "# Build " + name + " in Lovable",
    "Act as a senior product designer, UX architect, and full-stack engineer. Build a complete, responsive " + type + ", not a static mockup.",
    "## Project overview", "- Goal: " + goal, "- Audience: " + audience, "- Required pages: " + pages, "- Primary CTA: " + action, "- Interface language: " + output_language,
    "## 1. Product structure and user journeys", "Create a clear page hierarchy using these requested pages: " + pages + ". Map the primary journey from discovery to " + action + ". Include empty, loading, validation, success, and error states.",
    "## 2. Design system", "Visual direction: " + style + ". Theme: " + theme + ". Brand colors: " + colors + ". Define accessible color tokens, typography, spacing, grid, radii, borders, shadows, icon style, and reusable component variants.",
    "## 3. Layout and responsive behavior", "Design mobile-first, then adapt for tablet and desktop. Specify navigation, responsive grids, content widths, image behavior, touch targets, and overflow prevention.",
    "## 4. Components and interactions", isEcommerce ? "Build reusable product cards, category navigation, search, filters, product gallery, quantity selector, cart drawer or page, checkout form, order summary, account controls, alerts, dialogs, and footer. Define hover, focus, active, disabled, loading, success, empty, out-of-stock, and error states. Every visible control must work." : "Build reusable navigation, domain-specific cards and detail views, search and filters where relevant, forms, alerts, dialogs, and footer. Define hover, focus, active, disabled, loading, success, and error states. Every visible control must work.",
    "## 5. Forms, data, and integrations", isEcommerce ? "Implement catalog, cart, checkout, customer account, order persistence, and payment flows required by the brief. Validate all user input and calculate authoritative prices and totals on the server. Do not fake payments, submissions, authentication, stock, or integrations. Document missing credentials and dependencies." : "Implement the data and user-action flows required by the brief with validation. Do not fake payments, submissions, authentication, or integrations. Document missing credentials and dependencies.",
    ...domainSpecs,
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
  description: "Turn an existing website prompt and requested changes into a feature-specific, implementation-ready Lovable specification with explicit UI, data, interaction, integration, and acceptance requirements.",
  inputSchema: { current_prompt: z.string(), desired_change: z.string().optional(), preserve: z.string().optional() },
  annotations
}, async ({ current_prompt, desired_change, preserve }) => {
  const source = current_prompt + "\n" + (desired_change || "");
  const has = (pattern: RegExp) => pattern.test(source);
  const isEvents = has(/event|race|run club|running club|running|біг|забіг|поді|старт/i);
  const wantsSearch = has(/search|пошук/i);
  const wantsFilters = has(/filter|фільтр/i);
  const wantsRegistration = has(/registration|register|sign.?up|реєстрац|запис/i);
  const wantsPayments = has(/payment|pay|checkout|платіж|оплат|wayforpay|liqpay/i);
  const wantsMap = has(/interactive map|map of events|карта|мап[аі]/i);
  const wantsStrava = has(/strava/i);
  const wantsCertificates = has(/certificate|сертифікат|диплом/i);
  const wantsFavorites = has(/favorite|favourite|saved event|bookmark|обран|збережен/i);
  const wantsLikes = has(/like|вподобан/i);
  const wantsCompare = has(/compar|compare|порівня/i);
  const wantsReminders = has(/reminder|notification|нагадув|сповіщ/i);
  const wantsProfiles = has(/profile|account|кабінет|профіл|акаунт/i);
  const wantsSEO = has(/seo|search engine|пошуков/i);
  const wantsAccessibility = has(/accessibility|accessible|доступн|wcag/i);
  const wantsMobile = has(/mobile|mobile.?first|responsive|адаптив|мобіл/i);
  const changes = desired_change || "Improve clarity, completeness, UX, and implementation precision without expanding product scope.";
  const protectedDetails = preserve || "Preserve every stated business requirement, brand fact, content item, and functional constraint.";
  const specs: string[] = [];
  if (isEvents) {
    specs.push("EVENT PLATFORM CORE AND DATA MODEL: Define relational entities and foreign keys for users, events, event locations, event distances/categories, registrations, and uploaded media. Specify stable IDs, required fields, ownership, timestamps, indexes for common filters, and status enums. The event catalog, event detail, map, saved list, comparison, and registration must read the same canonical event records. Do not invent production data; mark seed records as demo data.");
    specs.push("EVENT CARDS AND DETAILS: Each card displays event title, date/time, city/location, distances or formats, image when available, registration availability, and a clear detail action. The detail page shows the full event description, organizer-provided location, schedule, available categories/distances, registration conditions, and CTA. Only display facts present in event data. Sold-out, closed, completed, and postponed statuses must be data-driven and text-labeled, not color-only.");
  }
  if (wantsSearch) specs.push("SEARCH: Search event title, city, venue, and description fields that exist. Define whether search is immediate or submitted, debounce if appropriate, preserve the query in the URL when useful, support clearing, show result counts, and show an accessible no-results state.");
  if (wantsFilters) specs.push("FILTERS: Specify only supported filters. For an event platform, implement city/location, date range, distance/category, event type, and registration availability only where corresponding data exists. Filters combine with AND semantics unless the product explicitly requires otherwise. Show active filter chips, result count, reset-all, and a mobile-friendly filter panel. Keep filters and URL state consistent if deep linking is supported.");
  if (wantsMap) specs.push("INTERACTIVE EVENT MAP: Display event locations using verified latitude/longitude or geocoded addresses from stored event data. Provide map markers and a synchronized event list; selecting a marker opens a compact event preview, and selecting the preview opens the matching event detail page. Define loading, location-missing, map-provider failure, and empty states. Cluster markers at low zoom if supported by the chosen map provider. Name the required map provider and environment variables as dependencies; do not invent API keys or claim the map works without configuration.");
  if (wantsRegistration) specs.push("REGISTRATION: Start registration from the selected event detail and retain that event ID throughout the flow. Specify participant fields from the actual brief; define required/optional status, email and other field validation, event category/distance selection where applicable, consent capture only where legally/product-required, duplicate-registration handling, capacity checks, and clear processing/success/failure states. Create a registration record only after a real backend confirms it. If no backend exists, label the flow as a demo and specify the endpoint and persistence still required.");
  if (wantsPayments) specs.push("PAYMENTS — WAYFORPAY / LIQPAY: Treat each payment provider as an external integration, not a frontend simulation. Define a Payment record linked to registration and user, with amount/currency, provider, provider transaction reference, idempotency key, and statuses such as pending, paid, failed, expired, and refunded where supported. The backend creates a payment session using server-side credentials; the browser redirects or opens the provider checkout; a verified server callback/webhook updates payment status; the frontend displays the authoritative status. Validate callback signatures according to each provider's official integration requirements, handle duplicate/out-of-order callbacks idempotently, and never expose merchant secrets in client code. List credentials, callback URLs, sandbox/live mode, and provider documentation as external setup dependencies. Do not invent API endpoints or claim integration is complete without credentials and tests.");
  if (wantsStrava) specs.push("STRAVA INTEGRATION: Implement an explicit connect/disconnect flow using Strava's supported OAuth authorization and token exchange on the backend. Store tokens securely server-side, request only necessary scopes, show connection state, handle denied consent, expired/revoked tokens, rate limits, and sync errors. Define which user activity fields are imported and how they relate to the user's account. Do not assume access to private activities or unsupported API capabilities. Treat Strava developer credentials, approved scopes, and current API limits as external dependencies.");
  if (wantsCertificates) specs.push("CERTIFICATES: Define eligibility before issuing a certificate (for example, a completed/verified registration or result only if that rule is supplied). Generate a personalized certificate using trusted participant and event data, with a stable certificate ID and template version. Provide PNG and PDF downloads, accessible download labels, and clear unavailable/error states. Prevent users from retrieving another participant's certificate by guessing an ID; enforce ownership/authorization on the backend. Do not fabricate race results or completion status.");
  if (wantsFavorites || wantsLikes) specs.push("SAVED EVENTS AND LIKES: Distinguish a private saved-event/bookmark action from a public like/reaction if both are required. Persist the relationship between user and event with uniqueness constraints to prevent duplicates. Define signed-in and signed-out behavior, toggle state, count visibility, optimistic UI rollback on errors, and a dedicated saved-events view only if requested. Do not imply persistence for anonymous users unless a real mechanism is specified.");
  if (wantsCompare) specs.push("EVENT COMPARISON: Allow selection of no more than three distinct events. Define a comparison tray, add/remove actions, duplicate prevention, clear-all, and a comparison view with aligned comparable fields such as date, city, distance/category, price only if supplied, and registration status. Handle missing values explicitly; do not invent comparison values. On mobile, provide a usable stacked comparison layout.");
  if (wantsReminders) specs.push("REMINDERS AND NOTIFICATIONS: Define the reminder trigger and delivery channel from the requirements; do not assume email, push, or SMS credentials exist. Store reminder preferences and scheduled event references with user ownership, timezone-aware delivery time, cancellation, and delivery status. Prevent duplicate reminders and provide permission/consent handling where required. Identify the scheduler, messaging provider, templates, and credentials as dependencies. If no delivery integration is configured, show a clearly labeled local/demo reminder state rather than claiming a notification was sent.");
  if (wantsProfiles) specs.push("USER ACCOUNT AND PROFILE: Specify authentication method only if supplied; define profile fields, account ownership, session behavior, sign-out, and access control. The profile should show only the user's own registrations, payment states, saved events, connected Strava status, and eligible certificates as applicable. Protect private routes and enforce authorization on the backend, not only by hiding UI.");
  if (wantsSEO) specs.push("SEO: Add unique titles and meta descriptions, one H1 per public page, semantic heading hierarchy, descriptive stable URLs, canonical and Open Graph metadata, meaningful alt text, and structured data only when supported by verified event facts. Keep private account, registration confirmation, and user-specific pages out of indexing.");
  if (wantsAccessibility) specs.push("ACCESSIBILITY: Ensure keyboard operation, semantic links/buttons, labels, visible focus, adequate contrast, accessible validation and status announcements, logical focus management in dialogs/menus, and reduced-motion support. Do not communicate event/payment states by color alone.");
  if (wantsMobile) specs.push("MOBILE-FIRST: At narrow widths use accessible collapsed navigation, readable single-column event cards, discoverable filters, full-width form controls, touch-friendly controls, and no horizontal overflow. Adapt the map/list interaction for small screens. Verify tablet and desktop layouts.");
  const improved = [
    "# Lovable implementation specification",
    "Implement the complete product in Lovable. Treat the original prompt as the source of truth. Do not return only a plan, wireframe, or static mockup. Build functional pages and interactions where possible, and clearly identify every feature that requires external credentials, provider approval, backend setup, or user-supplied data.",
    "## 1. Original prompt — preserve exactly\n" + current_prompt,
    "## 2. Requested changes\n" + changes,
    "## 3. Non-negotiable constraints\n" + protectedDetails,
    "## 4. Product architecture and user journeys",
    "Identify the user roles and map the journeys for visitors, registered participants, and organizers only where those roles are supported by the brief. List each requested page, its purpose, key data, primary action, access rules, and navigation destination. Define the main path from event discovery to event detail, registration, payment if required, and confirmation. Define the participant path to profile, saved events, comparison, reminders, and certificates where requested. Do not invent unrelated product areas.",
    "## 5. Feature-by-feature implementation specifications\n" + (specs.length ? specs.join("\n\n") : "For each feature explicitly named in the brief, specify its UI, data inputs/outputs, user actions, backend behavior, validation, permissions, and loading/empty/success/error states. Do not omit any named feature."),
    "## 6. Database Architect — concrete schema deliverables",
    "Act as a database architect. Produce an implementation-ready relational schema, not just a list of suggested entities. For every table, provide a table with: column name, SQL type, nullable/default, primary/foreign/unique key, and purpose. Include created_at/updated_at where appropriate, explicit foreign-key delete behavior, unique constraints to prevent duplicate registrations/saves/likes/reminders, indexes justified by actual search/filter/query patterns, and enum or check constraints for statuses. Show all relationships and cardinalities in a compact ERD-style text diagram. Separate required tables from optional tables. Include concrete SQL DDL or Supabase migration SQL that can be applied, plus seed data clearly marked as demo only. Define row-level security policies per table: who can select, insert, update, and delete. Do not invent business rules, pricing, legal consent requirements, or fields not supported by the brief; label unresolved decisions as questions.",
    "## 7. API Architect — endpoint contract",
    "Act as an API architect. Produce an endpoint inventory grouped by feature. For every endpoint specify HTTP method, path, purpose, authentication/role, request body/query parameters with types and required status, successful response example, validation rules, relevant HTTP error codes, and side effects. Include pagination, filtering, sorting, idempotency, and rate limiting only where appropriate. Explicitly define server-side endpoints for sensitive operations such as payment session creation and provider callbacks/webhooks, OAuth code exchange/token refresh, certificate authorization/generation, and scheduled notifications. Distinguish internal application endpoints from third-party provider endpoints. Never invent provider URL paths, undocumented API behavior, secrets, or credentials; mark provider-specific contracts as requiring verification against official documentation. Include an environment-variable checklist with names and purpose, but no values.",
    "## 7. State consistency and security",
    "Use a single source of truth for event, registration, and payment status. Define allowed status transitions and ensure the UI reflects server-confirmed state. Enforce user ownership and role-based access on the backend. Validate all inputs server-side, protect secrets, use idempotency for payment and registration operations, and log integration failures without exposing sensitive data.",
    "## 8. Visual system and content",
    "Define product-specific colors, typography, spacing, grid, component variants, buttons, forms, cards, navigation, and page hierarchy. Preserve supplied brand identity. Use the requested interface language. Use only verified supplied facts; mark unknown content and demo data clearly. Do not fabricate prices, event details, results, partners, testimonials, or integration success.",
    "## 9. Responsive behavior, SEO, and accessibility",
    "Implement mobile-first layouts and verify tablet/desktop. Apply page-specific SEO metadata to public pages. Use semantic HTML, keyboard support, visible focus, labeled controls, accessible status/errors, sufficient contrast, meaningful alt text, and reduced-motion support.",
    "## 10. External dependencies and implementation status",
    "Create a dependency checklist for each external service: provider, purpose, required account/approval, credentials/environment variables, callback/webhook URLs, backend endpoint, and test/sandbox requirement. Separate what Lovable can implement now, what can run with clearly labeled demo data, and what cannot operate until credentials or backend services are supplied. Never place secrets in frontend code.",
    "## 12. QA Architect — executable test specification",
    "Act as a QA architect. Produce a test matrix with a unique test ID, feature, preconditions/fixtures, Given, When, Then, expected API/database effect, and priority. Write concrete Given/When/Then cases for every feature named in the brief, not generic statements. Include happy path, boundary values, empty state, invalid input, unauthenticated/unauthorized access, duplicate submission, concurrent updates, network timeout, provider rejection, webhook replay/out-of-order delivery, and recovery cases where relevant. Include mobile, tablet, desktop, keyboard-only, and screen-reader checks for key journeys. Add integration tests for real provider sandboxes only after credentials are configured; otherwise mark them blocked and provide mock-contract tests clearly labeled as mocks. Include acceptance criteria that can be checked manually or automated, and identify which tests cannot run until external dependencies are configured.",
    "## 13. Delivery and architecture handoff",
    "Build the working product in Lovable. Deliver the page and component implementation together with the database schema/migrations, API contract, security/RLS rules, and QA test matrix. Implement only what can be completed with the available project configuration. Before finishing, report implemented features, demo-only features, assumptions, unresolved product decisions, blocked tests, external dependencies, and required credentials. Do not claim an external integration is operational until it has been configured and tested."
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
