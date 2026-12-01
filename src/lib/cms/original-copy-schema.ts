import { z } from "zod";
const copyText = z.string().max(30000);
export const originalBlockSchema = z.object({
  id: z.string().max(100),
  type: z.enum(["heading", "paragraph", "list", "table", "link"]),
  level: z.number().int().min(1).max(6).default(2),
  text: copyText.default(""),
  ordered: z.boolean().default(false),
  items: z.array(copyText).max(300).default([]),
  rows: z.array(z.array(copyText).max(30)).max(300).default([]),
  headerRows: z.number().int().min(0).max(10).default(0),
  href: z
    .string()
    .max(2000)
    .refine(
      (v) =>
        !v ||
        (/^\/(?!\/)/.test(v) && !/[\\\x00-\x20]/.test(v)) ||
        /^https:\/\/[^\s]+$/.test(v) ||
        /^mailto:[^\s]+$/.test(v) ||
        /^tel:\+?[\d ()-]+$/.test(v) ||
        /^#[a-zA-Z0-9_-]+$/.test(v),
      "Use a safe website, email, phone or section link.",
    )
    .default(""),
});
// Images restored from the original pages, placed before or after one of the page's text blocks.
export const MEDIA_LAYOUTS = ["photo", "pair", "gallery", "logos", "captioned", "icon", "portrait", "avatar"] as const;
// Same rule as other site images: site folders or uploads, spaces written as %20.
const imagePath = z.string().max(2000).refine(v => /^\/(?:citybond|images|stock|assets|blog\/wp-content|soffit-panels\/assets|api\/media)\/[a-zA-Z0-9_./%-]+$/.test(v) || /^https:\/\/[^\s]+$/.test(v), "Use an uploaded image or an HTTPS image URL.");
export const originalMediaSchema = z.object({
  at: z.string().max(100),
  place: z.enum(["before", "after"]).default("after"),
  layout: z.enum(MEDIA_LAYOUTS).default("photo"),
  images: z.array(z.object({ image: imagePath, imageAlt: z.string().max(300).default("") })).min(1).max(40),
});
export const originalPageSchema = z.object({
  route: z.string().max(220),
  title: z.string().max(1000),
  description: copyText,
  metaTitle: z.string().max(1000),
  metaDescription: copyText,
  sourceUrl: z.url(),
  importedAt: z.string(),
  blocks: z.array(originalBlockSchema).max(500),
  media: z.array(originalMediaSchema).max(60).default([]),
});
export type OriginalPage = z.infer<typeof originalPageSchema>;
export type OriginalBlock = z.infer<typeof originalBlockSchema>;
export type OriginalMedia = z.infer<typeof originalMediaSchema>;
