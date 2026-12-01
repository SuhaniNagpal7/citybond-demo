import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import seed from "../src/data/site.json";
import { validateContent } from "../src/lib/cms/schema";
import { importOriginalCopy } from "../src/lib/cms/original-copy";
import { originalMediaSchema } from "../src/lib/cms/original-copy-schema";

const c = validateContent(seed);

test("restored images point at real files beside real text blocks", () => {
  const withMedia = c.originalPages.filter(p => p.media.length);
  assert.ok(withMedia.length >= 14);
  for (const page of withMedia)
    for (const group of page.media) {
      assert.ok(page.blocks.some(b => b.id === group.at), `${page.route} ${group.at}`);
      for (const { image } of group.images) assert.ok(existsSync("public" + decodeURIComponent(image)), image);
    }
  const awards = c.originalPages.find(p => p.route === "awards")!;
  assert.equal(awards.media.filter(m => m.layout === "captioned").length, 9);
  assert.equal(c.originalPages.find(p => p.route === "about/infrastructure")!.media.find(m => m.layout === "logos")!.images.length, 5);
});

test("stored pages without images get them once; owner changes are kept", () => {
  const old = structuredClone(seed) as Record<string, unknown> & { originalPages: { route: string; media?: unknown[] }[] };
  delete old.mediaRevision;
  for (const page of old.originalPages) delete page.media;
  const upgraded = validateContent(old);
  assert.equal(upgraded.originalPages.find(p => p.route === "awards")!.media.length, 9);
  const edited = structuredClone(upgraded);
  edited.originalPages.find(p => p.route === "awards")!.media = [];
  assert.equal(validateContent(edited).originalPages.find(p => p.route === "awards")!.media.length, 0);
});

test("re-importing the original wording keeps placed images", () => {
  const imported = importOriginalCopy(c).content;
  assert.deepEqual(imported.originalPages.find(p => p.route === "awards")!.media, c.originalPages.find(p => p.route === "awards")!.media);
});

test("image paths follow the same rules as other site images", () => {
  const ok = { at: "original-0001", images: [{ image: "/assets/images/awards/Award-citybond-1b.webp" }] };
  assert.equal(originalMediaSchema.safeParse(ok).success, true);
  for (const image of ["javascript:alert(1)", "//evil.test/x.png", "/assets/images/a b.png"])
    assert.equal(originalMediaSchema.safeParse({ ...ok, images: [{ image }] }).success, false, image);
});
