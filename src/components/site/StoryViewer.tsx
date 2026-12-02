"use client";
import { createElement, useCallback, useEffect, useRef, useState } from "react";

/** Web stories open over the page in AMP's story player instead of navigating away, so closing (×, Esc or the
 *  browser's Back) returns to where you were, all in the same tab. The story's own address stays a normal AMP
 *  page for search engines and shared links. */
const PLAYER_JS = "https://cdn.ampproject.org/amp-story-player-v0.js";
const PLAYER_CSS = "https://cdn.ampproject.org/amp-story-player-v0.css";
function loadPlayer() {
  if (!document.querySelector(`script[src="${PLAYER_JS}"]`)) {
    const script = document.createElement("script");
    script.src = PLAYER_JS;
    script.async = true;
    document.head.appendChild(script);
  }
  if (!document.querySelector(`link[href="${PLAYER_CSS}"]`)) {
    const style = document.createElement("link");
    style.rel = "stylesheet";
    style.href = PLAYER_CSS;
    document.head.appendChild(style);
  }
}
/** Links marked data-story open in the viewer. Ctrl/Cmd-click and middle-click keep their usual behaviour. */
export function useStoryViewer() {
  const [story, setStory] = useState<{ href: string; title: string } | null>(null);
  const opened = useRef(false);
  const close = useCallback(() => {
    // Opening added a history entry, so going back closes it.
    if (opened.current) history.back();
    else setStory(null);
  }, []);
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest<HTMLAnchorElement>("a[data-story]");
      if (!link) return;
      event.preventDefault();
      loadPlayer();
      // A history entry at the same address (changing it would make the page underneath re-route to the story).
      history.pushState({ ...history.state, storyViewer: true }, "", location.href);
      opened.current = true;
      setStory({ href: link.pathname, title: link.dataset.story || "" });
    };
    const onPop = () => { opened.current = false; setStory(null); };
    document.addEventListener("click", onClick);
    window.addEventListener("popstate", onPop);
    return () => { document.removeEventListener("click", onClick); window.removeEventListener("popstate", onPop); };
  }, []);
  return { story, close };
}
export function StoryViewer({ story, close }: ReturnType<typeof useStoryViewer>) {
  const closeButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!story) return;
    const previous = document.activeElement as HTMLElement | null;
    closeButton.current?.focus();
    document.documentElement.classList.add("story-viewer-open");
    const onKey = (event: KeyboardEvent) => { if (event.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.classList.remove("story-viewer-open");
      document.removeEventListener("keydown", onKey);
      previous?.focus?.();
    };
  }, [story, close]);
  if (!story) return null;
  return (
    <div className="story-viewer" role="dialog" aria-modal="true" aria-label={story.title} onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <button ref={closeButton} type="button" className="story-viewer-close" aria-label="Close story" onClick={close}>
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
      </button>
      {createElement(
        "amp-story-player",
        { key: story.href, class: "story-viewer-player", style: { width: "100%", height: "100%" } },
        <a href={story.href}>{story.title}</a>,
      )}
    </div>
  );
}
