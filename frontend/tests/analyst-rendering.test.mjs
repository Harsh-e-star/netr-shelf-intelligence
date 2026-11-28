import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

const vite = await createServer({ server: { middlewareMode: true, ws: false }, appType: "custom", optimizeDeps: { noDiscovery: true, include: [] } });
after(() => vite.close());
const { default: Markdown } = await vite.ssrLoadModule("/src/components/AnalystMarkdown.tsx");
const { default: Metrics } = await vite.ssrLoadModule("/src/components/AnalystMetrics.tsx");
const markdown = (answer) => renderToStaticMarkup(createElement(Markdown, { answer }));

test("preserves multiline Markdown and renders GFM table semantics and numeric cells", () => {
  const html = markdown("## Findings\n\nFirst paragraph.\n\n| Keyword | Change |\n| --- | ---: |\n| Oats | **−2.5 pp** |\n\nSecond paragraph.");
  assert.match(html, /<h4>Findings<\/h4>/);
  assert.match(html, /<p>First paragraph\.<\/p>/);
  assert.match(html, /role="region".*tabindex="0"/);
  assert.match(html, /<th scope="col"[^>]*>Change<\/th>/);
  assert.match(html, /data-numeric="true" data-direction="loss"><strong>−2.5 pp/);
  assert.match(html, /<p>Second paragraph\.<\/p>/);
});

test("retains lists, nested formatting, quotes, code, links and dividers", () => {
  const html = markdown("1. **First**\n   - *Nested*\n\n> Evidence\n\n`code` and [source](https://example.test).\n\n```sql\nSELECT 1;\n```\n\n---");
  for (const tag of ["ol", "ul", "strong", "em", "blockquote", "code", "pre", "a", "hr"]) {
    assert.match(html, new RegExp(`<${tag}(?:\\s|>|/)`));
  }
});

test("renders malformed table-like text safely as text", () => {
  const html = markdown("Left | Right\n--- | bad delimiter\nA | B");
  assert.doesNotMatch(html, /<table/);
  assert.match(html, /bad delimiter/);
});

test("wraps wide and long tables without dropping rows", () => {
  const columns = Array.from({ length: 12 }, (_, index) => `Column ${index + 1}`);
  const rows = Array.from({ length: 60 }, (_, index) => `| ${columns.map(() => index).join(" | ")} |`);
  const html = markdown([`| ${columns.join(" | ")} |`, `| ${columns.map(() => "---").join(" | ")} |`, ...rows].join("\n"));
  assert.match(html, /class="analyst-table-scroll"/);
  assert.equal((html.match(/<tr>/g) ?? []).length, 61);
});

test("does not render raw HTML, images or unsafe URLs", () => {
  const html = markdown("<script>alert(1)</script>\n\n<iframe src='x'></iframe>\n\n[bad](javascript:alert) ![tracker](https://example.test/pixel)\n\n[valid](https://example.test)");
  assert.doesNotMatch(html, /<script|<iframe|<img|href="javascript:/);
  assert.match(html, /href="https:\/\/example\.test"/);
});

test("charts use structured in-range measurements and skip ambiguous or invalid data", () => {
  const trace = { tool: "get_visibility", arguments: {}, result: { organic_visibility: 25.04, sponsored_visibility: 1.41 } };
  const render = (traces) => renderToStaticMarkup(createElement(Metrics, { traces }));
  assert.match(render([trace]), /25\.04%/);
  assert.equal(render([trace, trace]), "");
  assert.equal(render([{ ...trace, result: { ...trace.result, organic_visibility: "25.04" } }]), "");
  assert.equal(render([{ ...trace, result: { ...trace.result, sponsored_visibility: Infinity } }]), "");
});
