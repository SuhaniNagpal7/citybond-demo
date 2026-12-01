import { test } from "node:test";
import assert from "node:assert/strict";
import seed from "../src/data/site.json";
import { validateContent } from "../src/lib/cms/schema";
import { COPY_FIXES, fixCopy } from "../src/lib/cms/copy-fixes";

const visible = (c: unknown) => JSON.stringify(c);

test("the published copy has none of the reviewed misspellings", () => {
  const c = validateContent(seed);
  const text = JSON.stringify([c.originalPages, c.pages, c.projects, c.seoPages, c.products]);
  for (const [from] of COPY_FIXES)
    if (from !== "Residencial") assert.ok(!text.includes(from), from);
  assert.ok(visible(c).includes("Make in India Icons Award 2023"));
});

test("fixes change visible text only, never addresses or image paths", () => {
  const fixed = fixCopy({ name: "Residencial Project", slug: "gallery-residencial-project", image: "/x/Residencial%20Project.webp", imageAlt: "Residencial Project", href: "/luxury-Appartments" });
  assert.deepEqual(fixed, { name: "Residential Project", slug: "gallery-residencial-project", image: "/x/Residencial%20Project.webp", imageAlt: "Residential Project", href: "/luxury-Appartments" });
});

test("stored content is corrected once and later owner edits are kept", () => {
  const old = structuredClone(seed) as Record<string, unknown> & { originalPages: { blocks: { text: string }[] }[] };
  delete old.copyRevision;
  const block = old.originalPages.flatMap(p => p.blocks).find(b => b.text === "Make in India Icons Award 2023")!;
  block.text = "Make in Inida Icons Award 2023";
  const upgraded = validateContent(old);
  assert.ok(!JSON.stringify(upgraded.originalPages).includes("Inida"));
  const edited = structuredClone(upgraded);
  edited.originalPages.flatMap(p => p.blocks).find(b => b.text === "Make in India Icons Award 2023")!.text = "Owner wording: Make in Inida";
  assert.ok(JSON.stringify(validateContent(edited).originalPages).includes("Owner wording: Make in Inida"));
});
