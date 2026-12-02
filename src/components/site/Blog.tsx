"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef, useState } from "react";
import Link from "./SiteLink";
import { TabIndicator, useSlideOnChange } from "./Slide";
import { StoryViewer, useStoryViewer } from "./StoryViewer";
import { shapeArticle } from "@/lib/article-html";
import type { BlogView } from "@/lib/blog";
import { blogPagePath, blogPath, publicBlogs } from "@/lib/blog";
import type { SiteContent, BlogPost } from "@/lib/cms/schema";
const dateLabel = (date: string) =>
  new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date + "T00:00:00Z"));
const readTime = (post: BlogPost) =>
  Math.max(
    1,
    Math.ceil(
      (post.contentHtml ? post.contentHtml.replace(/<[^>]+>/g, " ") : post.body.map((b) => b.text).join(" "))
        .split(/\s+/).length / 200,
    ),
  );
/** Imported descriptions are excerpts ending in "[…]"; drop the marker (cards cut the text themselves). */
const excerpt = (text: string) => text.replace(/\s*\[(?:…|\.\.\.|&hellip;)\]\s*$/, "");
const isExcerpt = (text: string) => /\[(?:…|\.\.\.|&hellip;)\]\s*$/.test(text);
const ArrowIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d="M7 17 17 7M9 7h8v8" />
  </svg>
);
/** The whole image inside a fixed frame: blog images are banners with text in them and come in many shapes,
 *  so nothing is cropped. A soft blurred copy of the same image fills any space around it. */
function Frame({ src, alt, eager = false }: { src?: string; alt: string; eager?: boolean }) {
  if (!src) return <span className="blog-frame" />;
  const loading = eager ? "eager" : "lazy";
  return (
    <span className="blog-frame">
      <img className="blog-frame-fill" src={src} alt="" aria-hidden="true" loading={loading} />
      <img className="blog-frame-image" src={src} alt={alt} loading={loading} />
    </span>
  );
}
/** Web stories open in the on-page viewer (see StoryViewer), so they use a plain link it can intercept;
 *  articles use the site's own link. Both work without JavaScript. */
function PostLink({ p, href, className, hidden = false, children }: { p: BlogPost; href: string; className?: string; hidden?: boolean; children: React.ReactNode }) {
  const a11y = hidden ? { tabIndex: -1, "aria-hidden": true as const } : {};
  return p.kind === "story"
    ? <a href={href} data-story={p.title} className={className} {...a11y}>{children}</a>
    : <Link href={href} className={className} {...a11y}>{children}</Link>;
}
function PostCard({ p, href, showRead = true }: { p: BlogPost; href: (path: string) => string; showRead?: boolean }) {
  const link = href(blogPath(p.slug, p.kind));
  return (
    <article className={`blog-card${p.kind === "story" ? " is-story" : ""}`}>
      <PostLink p={p} href={link} className="blog-card-image" hidden>
        <Frame src={p.image} alt={p.imageAlt} />
        <span className="blog-card-arrow"><ArrowIcon /></span>
      </PostLink>
      <div className="blog-card-text">
        <div className="blog-meta">
          <span>{p.category}</span>
          {p.example && <span className="example-label">Sample article</span>}
        </div>
        <h2>
          <PostLink p={p} href={link}>{p.title}</PostLink>
        </h2>
        <p>{excerpt(p.description)}</p>
        <div className="blog-byline">
          <time dateTime={p.publishedAt}>{dateLabel(p.publishedAt)}</time>
          {showRead && <span>{readTime(p)} min read</span>}
        </div>
      </div>
    </article>
  );
}
/** "On this page" for an article: links to its sections, the one being read highlighted, plus a thin
 *  reading-progress bar at the top of the window. */
function ArticleContents({ sections, label }: { sections: { id: string; title: string }[]; label: string }) {
  const [active, setActive] = useState(sections[0]?.id || "");
  const bar = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const ids = [...document.querySelectorAll<HTMLAnchorElement>(".article-contents a")].map(a => a.hash.slice(1));
    const heads = ids.map(id => document.getElementById(id)).filter(Boolean) as HTMLElement[];
    const update = () => {
      // The section whose heading was last passed (within the top third of the window).
      let current = heads[0]?.id || "";
      for (const h of heads) if (h.getBoundingClientRect().top < innerHeight * .3) current = h.id;
      setActive(current);
      const body = document.querySelector(".blog-body");
      if (body && bar.current) {
        const r = body.getBoundingClientRect();
        const done = Math.min(1, Math.max(0, (innerHeight * .4 - r.top) / r.height));
        bar.current.style.transform = `scaleX(${done})`;
      }
    };
    update();
    addEventListener("scroll", update, { passive: true });
    addEventListener("resize", update);
    return () => { removeEventListener("scroll", update); removeEventListener("resize", update); };
  }, []);
  const list = <ol>{sections.map(s => <li key={s.id}><a href={`#${s.id}`} aria-current={active === s.id ? "location" : undefined}>{s.title}</a></li>)}</ol>;
  return <>
    <div className="article-progress" aria-hidden="true"><div ref={bar} /></div>
    <nav className="article-contents" aria-label={label}>
      <p>{label}</p>
      {list}
    </nav>
    <details className="article-contents-mobile">
      <summary>{label}</summary>
      {list}
    </details>
  </>;
}
export function Blog({
  view,
  c,
  preview = false,
}: {
  view: BlogView;
  c: SiteContent;
  preview?: boolean;
}) {
  const href = (path: string) =>
    preview ? path + (path.includes("?") ? "&" : "?") + "preview=1" : path;
  const viewer = useStoryViewer();
  // The list slides in from the right on Next and from the left on Previous (Web stories count as "after" Articles).
  const grid = useRef<HTMLElement>(null);
  const listStories = view.kind === "index" && (view.base.startsWith("/blog/web-stories/") || view.query.includes("web-story"));
  useSlideOnChange(grid, view.kind === "index" ? (listStories ? 1000 : 0) + view.page : 0, undefined, view.kind === "index" ? "blog-list" : undefined);
  if (view.kind === "post") {
    const p = view.post;
    const home = p.kind === "story" ? "/blog/web-stories/" : "/blog/";
    // Three more posts of the same kind: the same category first, then the latest.
    const others = publicBlogs(c, preview).filter((x) => x.kind === p.kind && x.slug !== p.slug);
    const related = [...others.filter((x) => x.categorySlug === p.categorySlug), ...others.filter((x) => x.categorySlug !== p.categorySlug)].slice(0, 3);
    const shaped = p.contentHtml ? shapeArticle(p.contentHtml) : null;
    const contents = shaped ? shaped.sections : p.body.flatMap((b, i) => b.title ? [{ id: `section-${i + 1}`, title: b.title }] : []);
    return (
      <article className={`blog-page blog-article${contents.length > 2 ? " has-contents" : ""}`}>
        <header className={`wrap blog-article-head${p.image ? " has-cover" : ""}`}>
          <div className="blog-article-intro">
          <nav className="blog-crumb" aria-label="Breadcrumb">
            <Link href={href(home)}>{p.kind === "story" ? "Web stories" : c.blog.title}</Link>
            <span aria-hidden="true">/</span>
            <Link href={href(`/blog/category/${p.categorySlug}/`)}>{p.category}</Link>
            {p.example && <span className="example-label">Sample article</span>}
            {p.status === "draft" && <span className="example-label">Draft preview</span>}
          </nav>
          <h1>{p.title}</h1>
          {!isExcerpt(p.description) && p.description && <p className="blog-deck">{p.description}</p>}
          <div className="blog-byline">
            <Link href={href(`/blog/author/${p.authorSlug}/`)}>{p.author}</Link>
            <time dateTime={p.publishedAt}>{dateLabel(p.publishedAt)}</time>
            <span>{readTime(p)} min read</span>
          </div>
          </div>
          {p.image && (
            <figure className="blog-cover">
              <img src={p.image} alt={p.imageAlt} />
            </figure>
          )}
        </header>
        <div className={`wrap blog-reading-layout${contents.length > 2 ? " has-contents" : ""}`}>
          {contents.length > 2 && <ArticleContents sections={contents} label="On this page" />}
          <div className="blog-body">
            {shaped && <div className="article-rich-content" dangerouslySetInnerHTML={{ __html: shaped.html }} />}
            {!p.contentHtml && p.body.map((b, i) => (
              <section id={`section-${i + 1}`} key={i}>
                {b.title && <h2>{b.title}</h2>}
                {b.text.split(/\n\s*\n/).map((para, j) => (
                  <p key={j}>{para}</p>
                ))}
                {b.image && (
                  <figure>
                    <img src={b.image} alt={b.imageAlt} />
                  </figure>
                )}
              </section>
            ))}
          </div>
          <aside className="article-help">
            <p className="article-help-eyebrow">{c.ui.articleHelpEyebrow}</p>
            <h2>{c.ui.articleHelpTitle}</h2>
            <p>{c.ui.articleHelpText}</p>
            <Link className="article-help-primary" href={href("/contact")}>{c.ui.articleHelpContact}<ArrowIcon /></Link>
            <Link className="article-help-secondary" href={href("/visualizer")}>{c.ui.articleHelpVisualize}</Link>
          </aside>
        </div>
        <StoryViewer {...viewer} />
        {related.length > 0 && (
          <section className="wrap blog-more">
            <div className="blog-more-head">
              <h2>More from the blog</h2>
              <Link className="blog-more-link" href={href(home)}>
                {p.kind === "story" ? "All web stories" : "All articles"}
                <ArrowIcon />
              </Link>
            </div>
            <div className="blog-grid">
              {related.map((x) => <PostCard key={x.slug} p={x} href={href} showRead={false} />)}
            </div>
          </section>
        )}
      </article>
    );
  }
  const pageNumbers = [
    ...new Set([1, view.page - 1, view.page, view.page + 1, view.totalPages]),
  ]
    .filter((n) => n >= 1 && n <= view.totalPages)
    .sort((a, b) => a - b);
  const stories = listStories;
  return (
    <div className="blog-page">
      <StoryViewer {...viewer} />
      <section className="wrap blog-intro">
        <p className="eyebrow">The CityBond journal</p>
        <h1>{view.title}</h1>
        <p>{c.blog.description}</p>
        <div className="blog-list-meta">
          <nav aria-label="Blog sections">
            <Link href={href("/blog/")} aria-current={!stories ? "page" : undefined}>Articles</Link>
            <Link href={href("/blog/web-stories/")} aria-current={stories ? "page" : undefined}>Web stories</Link>
            <TabIndicator watch={stories} memory="blog-tabs" />
          </nav>
          <span>
            {view.total} {stories ? (view.total === 1 ? "story" : "stories") : view.total === 1 ? "article" : "articles"}
            {view.page > 1 ? ` · Page ${view.page} of ${view.totalPages}` : ""}
          </span>
        </div>
      </section>
      <section ref={grid} className={`wrap blog-grid${stories ? " is-stories" : ""}`} aria-label={stories ? "Web stories" : "Articles"}>
        {view.posts.map((p) => <PostCard key={p.slug} p={p} href={href} />)}
      </section>
      {!view.posts.length && (
        <section className="wrap blog-empty">
          <h2>{c.blog.emptyTitle}</h2>
          <p>{c.blog.emptyDescription}</p>
          <Link className="button" href={href("/blog/")}>
            Explore the latest stories <span>↗</span>
          </Link>
        </section>
      )}
      {view.totalPages > 1 && (
        <nav className="wrap blog-pagination" aria-label="Blog pagination">
          {view.page > 1 && (
            <Link
              className="blog-page-step"
              href={href(
                blogPagePath(
                  view.base,
                  Math.min(view.page - 1, view.totalPages),
                  view.query,
                ),
              )}
            >
              ← Previous
            </Link>
          )}
          {pageNumbers.map((n, i) => (
            <span key={n} className="blog-page-number">
              {i > 0 && n - pageNumbers[i - 1] > 1 && <span className="blog-page-gap" aria-hidden="true">…</span>}
              <Link
                href={href(blogPagePath(view.base, n, view.query))}
                aria-current={n === view.page ? "page" : undefined}
              >
                {n}
              </Link>
            </span>
          ))}
          {view.page < view.totalPages && (
            <Link className="blog-page-step" href={href(blogPagePath(view.base, view.page + 1, view.query))}>
              Next →
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
