import { fixCopy } from "./copy-fixes";
import { z } from "zod";
import seed from "@/data/site.json";
import { cleanArticleHtml } from "./rich-text";
import { originalPageSchema } from "./original-copy-schema";
import { roleSections } from "../role-sections";
const text = z.string().max(12000);
const short = z.string().max(300);
const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(100);
export const safeUrl = z
  .string()
  .max(2000)
  .refine(
    (v) =>
      !v ||
      (v.startsWith("/") && !v.startsWith("//") && !/[\\\x00-\x20]/.test(v)) ||
      /^https:\/\/[^\s]+$/.test(v) ||
      /^mailto:[^\s@]+@[^\s@]+$/.test(v) ||
      /^tel:\+?[\d ()-]+$/.test(v),
    "Use a relative path, HTTPS URL, email or phone link.",
  );
const image = z
  .string()
  .max(2000)
  .refine(
    (v) =>
      !v ||
      /^\/(?:citybond|images|stock|assets|blog\/wp-content|soffit-panels\/assets|api\/media)\/[a-zA-Z0-9_./%-]+$/.test(v) ||
      /^https:\/\/[^\s]+$/.test(v),
    "Use an uploaded image or an HTTPS image URL.",
  );
const link = z.object({ label: short, href: safeUrl });
const navLink = link.extend({
  children: z
    .array(link.extend({ group: short.default("") }))
    .max(100)
    .default([]),
});
const stat = z.object({ value: short, label: short });
const block = z.object({ title: short, text, image, imageAlt: short });
export const blogSchema = z.object({
  kind: z.enum(["article", "story"]).default("article"),
  sourceId: z.number().int().nonnegative().default(0),
  categories: z.array(z.object({name: short, slug: slug})).max(50).default([]),
  tags: z.array(z.object({name: short, slug: slug})).max(100).default([]),
  storyPages: z.array(z.object({id: short, contentHtml: z.string().max(50000).transform(cleanArticleHtml), image, imageAlt: z.string().max(2000), href: safeUrl.default("")})).max(50).default([]),
  metaTitle: z.string().max(1000).default(""),
  metaDescription: text.default(""),
  modifiedAt: z.string().max(40).default(""),
  source: safeUrl.default(""),
  contentHtml: z.string().max(500000).transform(cleanArticleHtml).default(""),
  slug: z
    .string()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(220),
  title: short.min(1),
  description: text,
  image,
  imageAlt: short,
  author: short.min(1),
  authorSlug: slug,
  category: short.min(1),
  categorySlug: slug,
  publishedAt: z.iso.date(),
  status: z.enum(["draft", "published"]),
  example: z.boolean(),
  body: z.array(block).max(200).default([]),
});
export const productSchema = z.object({
  slug,
  name: short,
  category: short,
  menuCategory: short.trim().default(""),
  collection: short,
  description: text,
  image,
  imageAlt: short,
  body: z.array(text).max(20),
  applications: z.array(short).max(20),
  segments: z.array(z.enum(["residential", "commercial"])).min(1),
  specs: z.array(z.object({ label: short, value: text })).max(30),
  finishes: z
    .array(
      z.object({
        name: short,
        image,
        hex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      }),
    )
    .max(60),
  source: safeUrl,
});
export const pageSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+(?:\/[a-z0-9-]+)*$/),
  eyebrow: short,
  title: short,
  accent: short,
  description: text,
  image,
  imageAlt: short,
  body: z.array(text).max(20),
  blocks: z.array(block).max(30),
  cta: link,
  source: safeUrl,
});
/** A job opening on the Careers page, edited from the portal's Careers tab. */
export const jobSchema = z.object({
  slug,
  title: short.min(1),
  status: z.enum(["open", "closed"]).default("open"),
  department: short.default(""),
  location: short.default(""),
  employment: short.default("Full-time"),
  experience: short.default(""),
  openings: z.number().int().min(1).max(99).default(1),
  summary: text.default(""),
  responsibilities: z.array(text).max(30).default([]),
  requirements: z.array(text).max(30).default([]),
  postedAt: z.string().max(40).default(""),
});
export type Job = z.infer<typeof jobSchema>;
export const contentSchema = z.object({
  schemaVersion: z.literal(1),
  sourceRevision: z.literal(1).default(1),
  routeRevision: z.literal(2).default(2),
  navRevision: z.literal(4).default(4),
  copyRevision: z.literal(1).default(1),
  mediaRevision: z.literal(1).default(1),
  productMenuCategories: z.array(short.trim().min(1)).max(80).default([]),
  originalPages: z.array(originalPageSchema).max(150).default([]),
  seoPages: z.array(z.object({path: z.string().max(2000), title: z.string().max(1000), description: text, canonical: safeUrl, robots: short.default("")})).max(1000).default([]),
  site: z.object({
    name: short,
    tagline: short,
    logo: image,
    storyLogo: image.default("/citybond/story-logo.png"),
    footerLogo: image.default("/citybond/brand-lockup-white.svg"),
    headerStyle: z.enum(["white", "tinted"]).default("tinted"),
    phone: short,
    email: short,
    address: text,
    footer: text,
    nav: z.array(navLink).min(1).max(12),
    footerLinks: z.array(link.extend({ group: short.default("Explore") })).max(20),
    social: z.array(link).max(10),
  }),
  ui: z.record(z.string(), text),
  blog: z
    .object({
      title: short,
      description: text,
      postsPerPage: z.number().int().min(1).max(24),
      emptyTitle: short,
      emptyDescription: text,
    })
    .default({
      title: "Ideas, materials & perspectives.",
      description: "Explore the details behind architectural surfaces.",
      postsPerPage: 6,
      emptyTitle: "More stories to come.",
      emptyDescription:
        "There are no published articles in this archive yet. Explore the latest stories or return soon.",
    }),
  blogs: z.array(blogSchema).max(500).default([]),
  home: z.object({
    eyebrow: short,
    title: short,
    accent: short,
    description: text,
    image,
    imageAlt: short,
    rolePrompt: short,
    roleDescription: text,
    scrollEyebrow: short,
    scrollTitle: short,
    scrollAccent: short,
    scrollImage: image,
    scrollImageAlt: short,
    chapters: z.array(z.object({ title: short, text })).length(3),
    stats: z.array(stat).max(6),
    productsTitle: short,
    productsDescription: text,
    projectsTitle: short,
    projectsDescription: text,
    aboutTitle: short,
    aboutDescription: text,
    aboutImage: image,
    aboutImageAlt: short,
    contactTitle: short,
    contactDescription: text,
  }),
  roles: z
    .array(
      z.object({
        id: slug,
        label: short,
        hint: short,
        title: short,
        accent: short,
        description: text,
        image,
        imageAlt: short,
        cta: link,
        secondaryCta: link.optional(),
        projectCategories: z.array(short).max(20).default([]),
        sections: z
          .array(z.enum(roleSections))
          .max(16),
      }),
    )
    .min(1)
    .max(12),
  products: z.array(productSchema).min(1).max(100),
  projects: z
    .array(
      z.object({
        slug,
        name: short,
        location: short,
        category: short,
        description: text,
        image,
        imageAlt: short,
        products: z.array(slug).max(20),
        source: safeUrl,
      }),
    )
    .max(100),
  pages: z.array(pageSchema).min(1).max(150),
  resources: z
    .array(
      z.object({
        slug,
        title: short,
        type: z.enum(["catalogue", "magazine", "article", "report", "podcast"]),
        description: text,
        image,
        imageAlt: short,
        body: z.array(text).max(30),
        href: safeUrl,
        source: safeUrl,
      }),
    )
    .max(100),
  team: z
    .array(
      z.object({
        name: short,
        role: short,
        description: text,
        image,
        imageAlt: short,
      }),
    )
    .max(20),
  offices: z
    .array(
      z.object({
        state: short,
        city: short,
        address: text,
        phone: short,
        email: short,
        x: z.number().min(0).max(100),
        y: z.number().min(0).max(100),
      }),
    )
    .max(100),
  testimonials: z
    .array(
      z.object({
        quote: text,
        name: short,
        company: short,
        image,
        imageAlt: short,
        source: safeUrl,
      }),
    )
    .max(30),
  brands: z.array(z.object({ name: short, image, imageAlt: short })).max(50),
  jobs: z.array(jobSchema).max(50).default([]),
});
export type SiteContent = z.infer<typeof contentSchema>;
export type Product = z.infer<typeof productSchema>;
export type ContentPage = z.infer<typeof pageSchema>;
export type BlogPost = z.infer<typeof blogSchema>;
export function validateContent(input: unknown) {
  let raw =
    input && typeof input === "object"
      ? (input as Record<string, unknown>)
      : {};
  // Existing published/draft revisions remain in storage as rollback evidence.
  // Upgrade the earlier demo snapshot once; subsequent owner edits are preserved.
  if (raw.sourceRevision !== 1) {
    const merge = (key: "products" | "pages" | "resources" | "projects") => {
      const previous = Array.isArray(raw[key]) ? raw[key] as {slug:string}[] : [];
      return [...seed[key], ...previous.filter(p => !seed[key].some(s => s.slug === p.slug))];
    };
    const previousPosts = Array.isArray(raw.blogs) ? raw.blogs as {slug:string;kind?:string;example?:boolean}[] : [];
    raw = {...raw, sourceRevision:1, originalPages:seed.originalPages, seoPages:seed.seoPages,
      products:merge("products"), pages:merge("pages"), resources:merge("resources"),projects:merge("projects"),
      blogs:[...seed.blogs,...previousPosts.filter(p => !p.example && !seed.blogs.some(s => s.slug===p.slug && s.kind===(p.kind || "article")))],
      blog:{...(raw.blog && typeof raw.blog === "object" ? raw.blog : seed.blog),postsPerPage:9},
      brands:seed.brands,testimonials:seed.testimonials,
    };
  }
  // The petrol-pump web story's "Learn more" pointed back at the story itself; send it to the matching article.
  if (Array.isArray(raw.blogs)) raw = { ...raw, blogs: (raw.blogs as { kind?: string; storyPages?: { href?: string }[] }[]).map(post =>
    post.kind === "story" && post.storyPages?.some(page => page.href === "/blog/best-acp-sheets-for-petrol-pump-canopies/")
      ? { ...post, storyPages: post.storyPages.map(page => page.href === "/blog/best-acp-sheets-for-petrol-pump-canopies/" ? { ...page, href: "/blog/top-acp-sheets-for-petrol-pump-canopies/" } : page) }
      : post) };
  // Award photos sat small inside wide transparent margins; point them at trimmed copies (originals are kept).
  {
    const trim = (url: unknown) => typeof url === "string" && /^\/assets\/images\/awards\/.+(?<!-trim)\.webp$/.test(url) ? url.replace(/\.webp$/, "-trim.webp") : url;
    if (Array.isArray(raw.originalPages)) raw = { ...raw, originalPages: (raw.originalPages as { route?: string; media?: { images?: { image?: string }[] }[] }[]).map(page => page.route === "awards" && Array.isArray(page.media)
      ? { ...page, media: page.media.map(m => ({ ...m, images: (m.images || []).map(img => ({ ...img, image: trim(img.image) as string })) })) } : page) };
    // The Awards hero repeated the gallery's first photo; it now uses a stock trophy (only if still the old photo).
    const oldHero = /^\/assets\/images\/awards\/Make%20In%20India%20Icon%20Award-1b(-trim)?\.webp$/;
    if (Array.isArray(raw.pages)) raw = { ...raw, pages: (raw.pages as { slug?: string; image?: string; imageAlt?: string }[]).map(page => page.slug !== "awards" ? page
      : oldHero.test(page.image || "") ? { ...page, image: "/stock/gold-trophy.webp", imageAlt: "A gold trophy on a soft grey background" } : { ...page, image: trim(page.image) as string }) };
  }
  // Two Quality Assurance points on Infrastructure carried product-benefit titles that didn't match their text.
  if (Array.isArray(raw.originalPages)) {
    const retitle = (text: unknown) => typeof text !== "string" ? text : text
      .replace(/^Long-term Savings on Maintenance and Requires Minimal Upkeep: (We follow an inline process check)/, "Inline process check: $1")
      .replace(/^Available in a Range of Colors & Finishes with Sleek & Modern Designs: (Before being dispatched)/, "Final inspection before dispatch: $1");
    raw = { ...raw, originalPages: (raw.originalPages as { route?: string; blocks?: { text?: string }[] }[]).map(page => page.route === "about/infrastructure" && Array.isArray(page.blocks)
      ? { ...page, blocks: page.blocks.map(b => ({ ...b, text: retitle(b.text) as string })) } : page) };
  }
  // The blog list moved to three columns: nine posts a page instead of the earlier eight.
  if (raw.blog && typeof raw.blog === "object" && (raw.blog as { postsPerPage?: number }).postsPerPage === 8) raw = { ...raw, blog: { ...raw.blog, postsPerPage: 9 } };
  // One-time menu and layout updates for stored content (each step is safe to repeat):
  // 1. the sitemap moves from the Resources menu to a footer link;
  // 2. a top-level Visualizer link and its page are added after Our network;
  // 3. Resources gains a Planning tools group, every journey shows the visualizer,
  //    and the visualizer no longer carries the Third Eye View label;
  // 4. the top-level Visualizer link leaves the menu (it is now a button beside Let's talk).
  if (raw.navRevision !== 3 && raw.navRevision !== 4 && raw.site && typeof raw.site === "object") {
    type NavItem = { href: string; children?: { href: string }[] };
    const site = raw.site as { nav?: NavItem[]; footerLinks?: { href: string }[] };
    const footerLinks = Array.isArray(site.footerLinks) ? site.footerLinks : [];
    let nav: NavItem[] | undefined = Array.isArray(site.nav) ? site.nav.map(item => Array.isArray(item.children) ? { ...item, children: item.children.filter(child => child.href !== "/sitemap.html") } : item) : site.nav;
    const visualizerLink = seed.site.nav.find(item => item.href === "/visualizer");
    if (nav && visualizerLink && !nav.some(item => item.href === "/visualizer")) {
      const network = nav.findIndex(item => item.href === "/network");
      nav = network >= 0 ? [...nav.slice(0, network + 1), visualizerLink, ...nav.slice(network + 1)] : [...nav, visualizerLink];
    }
    const planningTools = (seed.site.nav.find(item => item.href === "/resources")?.children || []).filter(child => child.group === "Planning tools");
    if (nav) nav = nav.map(item => item.href === "/resources" && Array.isArray(item.children) && !item.children.some(child => child.href === "/visualizer") ? { ...item, children: [...item.children, ...planningTools] } : item);
    const pages = Array.isArray(raw.pages) ? raw.pages as { slug: string }[] : undefined;
    const visualizerPage = seed.pages.find(page => page.slug === "visualizer");
    const roles = Array.isArray(raw.roles) ? (raw.roles as { id: string; sections?: string[] }[]).map(role => {
      const seedSections = seed.roles.find(item => item.id === role.id)?.sections as string[] | undefined;
      if (!Array.isArray(role.sections) || role.sections.includes("visualiser") || !seedSections?.includes("visualiser")) return role;
      // Place it after the same section as in the seed journey, else just before contact.
      const before = seedSections[seedSections.indexOf("visualiser") - 1];
      const contact = role.sections.indexOf("contact");
      const index = !before ? 0 : role.sections.includes(before) ? role.sections.indexOf(before) + 1 : contact >= 0 ? contact : role.sections.length;
      return { ...role, sections: [...role.sections.slice(0, index), "visualiser", ...role.sections.slice(index)] };
    }) : raw.roles;
    const ui = raw.ui && typeof raw.ui === "object" ? raw.ui as Record<string, unknown> : undefined;
    raw = { ...raw, navRevision: 3, roles,
      ...(pages && visualizerPage && !pages.some(page => page.slug === "visualizer") ? { pages: [...pages, visualizerPage] } : {}),
      ...(ui?.visualizerEyebrow === "CityBond / Third Eye View" ? { ui: { ...ui, visualizerEyebrow: seed.ui.visualizerEyebrow } } : {}),
      site: { ...site, nav,
        footerLinks: footerLinks.some(link => link.href === "/sitemap.html") ? footerLinks : [...footerLinks, { label: "Sitemap", href: "/sitemap.html", group: "Information" }],
      } };
  }
  // The catalogue card used a small brochure cut-out; swap in the full catalogue cover photo, unless the owner changed it.
  if (Array.isArray(raw.resources)) raw = { ...raw, resources: (raw.resources as { slug?: string; image?: string }[]).map(r =>
    r.slug === "product-catalogue" && r.image === "/assets/images/homepage/brochure.png" ? { ...r, image: "/citybond/catalogue-cover.webp" } : r) };
  if (raw.navRevision !== 4 && raw.site && typeof raw.site === "object") {
    const site = raw.site as { nav?: { href: string; children?: unknown[] }[] };
    const nav = Array.isArray(site.nav) ? site.nav.filter(item => item.href !== "/visualizer" || (Array.isArray(item.children) && item.children.length > 0)) : site.nav;
    raw = { ...raw, navRevision: 4, site: { ...site, nav } };
  }
  // One-time spelling fixes in imported copy (see copy-fixes.ts); later owner edits are kept.
  if (raw.copyRevision !== 1) {
    const fixed: Record<string, unknown> = { copyRevision: 1 };
    for (const key of ["originalPages", "pages", "projects", "seoPages", "products"] as const)
      if (Array.isArray(raw[key])) fixed[key] = fixCopy(raw[key]);
    raw = { ...raw, ...fixed };
  }
  // One-time: restore images from the original website onto pages that have none yet.
  if (raw.mediaRevision !== 1 && Array.isArray(raw.originalPages)) {
    raw = { ...raw, mediaRevision: 1, originalPages: (raw.originalPages as { route: string; blocks?: { id: string }[]; media?: unknown[] }[]).map(page => {
      const media = (seed.originalPages.find(item => item.route === page.route) as { media?: { at: string }[] } | undefined)?.media || [];
      if (page.media?.length || !media.length) return page;
      const ids = new Set((page.blocks || []).map(block => block.id));
      return { ...page, media: media.filter(item => ids.has(item.at)) };
    }) };
  }
  // The footer is navy, so the dark lockup (the earlier default) is swapped for the white one.
  const site = raw.site && typeof raw.site === "object" ? raw.site as Record<string, unknown> : undefined;
  if (site && (!site.footerLogo || site.footerLogo === "/citybond/brand-lockup.svg"))
    raw = { ...raw, site: { ...site, footerLogo: "/citybond/brand-lockup-white.svg" } };
  // Job openings arrived with the Careers tab; stored content without them starts from the current openings.
  if (!Array.isArray(raw.jobs)) raw = { ...raw, jobs: seed.jobs };
  const c = contentSchema.parse({
    ...raw,
    ...(raw.routeRevision !== 2
      ? {
          pages: Array.isArray(raw.pages)
            ? [
                ...raw.pages,
                ...seed.pages.filter(
                  (p) =>
                    !raw.pages ||
                    !(raw.pages as { slug: string }[]).some(
                      (old) => old.slug === p.slug,
                    ),
                ),
              ]
            : raw.pages,
          blog: raw.blog ?? seed.blog,
          blogs: raw.blogs ?? seed.blogs,
          site:
            raw.site && typeof raw.site === "object"
              ? { ...raw.site, nav: seed.site.nav }
              : raw.site,
        }
      : {}),
    ui: { ...seed.ui, ...(raw.ui && typeof raw.ui === "object" ? raw.ui : {}) },
  });
  const requiredPages = seed.pages.map((p) => p.slug);
  if (
    new Set(c.originalPages.map((p) => p.route)).size !== c.originalPages.length
  )
    throw new Error("Duplicate original page routes.");
  for (const slug of requiredPages)
    if (!c.pages.some((p) => p.slug === slug))
      throw new Error(`Required page missing: ${slug}`);
  for (const product of seed.products.filter(p => p.source))
    if (!c.products.some(p => p.slug === product.slug)) throw new Error(`Required product URL missing: ${product.slug}`);
  for (const post of seed.blogs.filter(p => !p.example && p.source))
    if (!c.blogs.some(p => p.kind === post.kind && p.slug === post.slug && p.status === "published")) throw new Error(`Required original article URL missing: ${post.slug}`);
  for (const key of Object.keys(seed.ui))
    if (!(key in c.ui))
      throw new Error(`Required interface text missing: ${key}`);
  for (const p of c.pages)
    if (
      /^(?:api|studio-7c9e|for|blog|version)(?:\/|$)/.test(p.slug) ||
      /^(?:products|projects|resources)\//.test(p.slug)
    )
      throw new Error(`Reserved page path: ${p.slug}`);

  for (const name of [
    "products",
    "projects",
    "pages",
    "resources",
    "roles",
    "blogs",
  ] as const) {
    const ids = c[name].map((item) => ("slug" in item ? ("kind" in item ? item.kind + ":" : "") + item.slug : item.id));
    if (new Set(ids).size !== ids.length)
      throw new Error(`Duplicate identifiers in ${name}.`);
  }
  for (const p of c.blogs)
    if (
      ["page", "author", "category", "web-stories", "feed", "2023"].includes(
        p.slug,
      )
    )
      throw new Error(`Reserved blog slug: ${p.slug}`);
  const valid = new Set(c.products.map((p) => p.slug));
  for (const p of c.projects)
    if (p.products.some((id) => !valid.has(id)))
      throw new Error(`Unknown product in project ${p.name}.`);
  return c;
}
export const enquirySchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(200),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d ()-]{7,25}$/)
    .refine(value => value.replace(/\D/g, "").length >= 7, "Enter a valid phone number."),
  city: z.string().trim().min(2).max(160),
  role: z.string().trim().max(120).default(""),
  type: z.enum(["contact", "dealer", "sample", "visualiser", "third-eye", "career", "quiz"]),
  product: z.string().max(200).default(""),
  message: z.string().max(4000).default(""),
  context: z.record(z.string().max(100), z.string().max(1000)).refine(v => Object.keys(v).length <= 20).default({}),
  useCase: z.string().max(400).default(""),
  source: z.string().max(300).regex(/^(?:\/(?!\/)[a-zA-Z0-9_./%-]*)?$/).default(""),
  consent: z.literal(true),
  // Separate opt-in for marketing emails (e.g. Mailchimp). Required to use the visualizer.
  marketingConsent: z.boolean().default(false),
  website: z.string().max(200).default(""),
}).superRefine((data, ctx) => {
  if (data.type !== "career" && !data.role)
    ctx.addIssue({ code: "custom", path: ["role"], message: "Choose your role." });
  if (data.type === "visualiser" && !data.marketingConsent)
    ctx.addIssue({ code: "custom", path: ["marketingConsent"], message: "Agree to receive marketing emails to use the visualizer." });
});
