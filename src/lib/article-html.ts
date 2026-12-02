/** Shapes imported article HTML for the article template:
 *  - every <h2> gets an id, and the list of them feeds "On this page";
 *  - a "Frequently asked questions" section becomes an accordion (bold questions ending in "?" with the
 *    paragraphs that follow as answers), and a bold heading after the questions ("Ready to upgrade…?") starts a
 *    closing card for the rest of that section;
 *  - a paragraph of links separated by "|" becomes a row of buttons. */
const text = (html: string) => html.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
const slug = (value: string) => value.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "section";
/** A paragraph that is only bold text, e.g. <p><strong>Is it waterproof?</strong></p>. */
const boldOnly = (p: string) => {
  const m = p.match(/^<p>\s*<(strong|b)>([\s\S]*?)<\/\1>\s*<\/p>$/);
  return m ? m[2] : null;
};
export function shapeArticle(html: string) {
  // Imported posts leave empty headings behind (<h3></h3>); drop them.
  html = html.replace(/<(h[1-6])[^>]*>\s*(?:<(strong|b|span)>\s*<\/\2>\s*)*<\/\1>/g, "");
  const sections: { id: string; title: string }[] = [];
  const used = new Set<string>();
  let out = html.replace(/<h2([^>]*)>([\s\S]*?)<\/h2>/g, (_, attrs: string, inner: string) => {
    const title = text(inner);
    let id = slug(title);
    for (let n = 2; used.has(id); n++) id = `${slug(title)}-${n}`;
    used.add(id);
    sections.push({ id, title });
    return `<h2${attrs.replace(/\sid="[^"]*"/, "")} id="${id}">${inner}</h2>`;
  });
  // FAQ: the blocks between the FAQ heading and the next <h2>.
  out = out.replace(/(<h2[^>]*>[\s\S]*?(?:frequently asked|faqs?\b)[\s\S]*?<\/h2>)([\s\S]*?)(?=<h2|$)/i, (_, heading: string, body: string) => {
    const blocks = body.match(/<(p|ul|ol|table|figure|blockquote|div)\b[\s\S]*?<\/\1>/g) || [];
    const items: { q: string; a: string[] }[] = [];
    let closing: string[] | null = null;
    const lead: string[] = [];
    for (const block of blocks) {
      const bold = boldOnly(block);
      if (closing) closing.push(block);
      else if (bold && /\?\s*$/.test(text(bold))) items.push({ q: bold, a: [] });
      else if (bold && items.length) closing = [`<h3>${bold}</h3>`];
      else if (items.length) items[items.length - 1].a.push(block);
      else lead.push(block);
    }
    // The last "question" is really a sign-off when it has no answer, or when its answer ends in the row of
    // links ("Ready to upgrade your space? … Explore | Contact us | Find a dealer"): it becomes the closing card.
    const last = items.at(-1);
    const linkRow = (block: string) => /^<p>[\s\S]*<a\b[\s\S]*\|[\s\S]*<a\b/.test(block);
    if (!closing && last && (last.a.length === 0 || last.a.some(linkRow))) { items.pop(); closing = [`<h3>${last.q}</h3>`, ...last.a]; }
    if (items.length < 2) return heading + body;
    const faq = items.map(item => `<details class="article-faq-item"><summary>${item.q}</summary><div>${item.a.join("")}</div></details>`).join("");
    return `${heading}${lead.join("")}<div class="article-faq">${faq}</div>${closing ? `<div class="article-closing">${closing.join("")}</div>` : ""}`;
  });
  // A paragraph of links separated by "|": a row of buttons.
  out = out.replace(/<p>((?:\s*(?:<strong>\s*\|\s*<\/strong>|\|)?\s*<a\b[^>]*>[\s\S]*?<\/a>)+)\s*<\/p>/g, (whole, inner: string) => {
    const links = inner.match(/<a\b[^>]*>[\s\S]*?<\/a>/g) || [];
    if (links.length < 2 || !/\|/.test(inner)) return whole;
    return `<p class="article-links">${links.map(a => a.replace(/<\/?strong>/g, "")).join("")}</p>`;
  });
  return { html: out, sections };
}
