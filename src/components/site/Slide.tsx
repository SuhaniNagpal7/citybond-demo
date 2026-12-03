"use client";
import { useLayoutEffect, useRef, type RefObject } from "react";

const reducedMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Last positions by name, kept outside React so they survive a page change that remounts the component.
const remembered = new Map<string, number>();
/** Slide an element in when `position` changes: from the right when it goes up (Next), from the left when it
 *  goes down (Previous). `forced` overrides the direction, e.g. when Next wraps from the last item to the first.
 *  `memory` names the position so it carries over when a page change remounts the component. */
export function useSlideOnChange(ref: RefObject<HTMLElement | null>, position: number, forced?: number, memory?: string) {
  const last = useRef(position);
  useLayoutEffect(() => {
    const el = ref.current, from = memory ? remembered.get(memory) ?? position : last.current;
    last.current = position;
    if (memory) remembered.set(memory, position);
    if (!el || from === position || reducedMotion()) return;
    const dir = forced ?? (position > from ? 1 : -1);
    el.animate(
      [
        { transform: `translateX(${dir * 56}px)`, opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 520, easing: "cubic-bezier(.22, 1, .36, 1)" },
    );
    // `forced` is read for this change only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position, ref, memory]);
}

const tabSpots = new Map<string, { transform: string; width: string }>();
/** A red underline that slides to the active tab (aria-current="page" or aria-pressed="true") in its parent.
 *  `watch` should change whenever the active tab does; `memory` lets it slide across a page change.
 *  The parent needs `position: relative`. */
export function TabIndicator({ watch, memory }: { watch: unknown; memory?: string }) {
  const bar = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = bar.current, tabs = el?.parentElement;
    if (!el || !tabs) return;
    const place = () => {
      const active = tabs.querySelector<HTMLElement>('[aria-current="page"], [aria-pressed="true"]');
      if (!active) { el.style.opacity = "0"; return; }
      el.style.opacity = "1";
      el.style.width = `${active.offsetWidth}px`;
      el.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop + active.offsetHeight - el.offsetHeight}px)`;
      if (memory) tabSpots.set(memory, { transform: el.style.transform, width: el.style.width });
    };
    // A tab row that scrolls sideways (phones) starts with the current tab in view.
    const current = tabs.querySelector<HTMLElement>('[aria-current="page"], [aria-pressed="true"]');
    if (current && tabs.scrollWidth > tabs.clientWidth) tabs.scrollLeft = Math.max(0, current.offsetLeft - 16);
    // Tabs that are links to other pages remount: start from where the line was, then slide to the new tab.
    const before = memory ? tabSpots.get(memory) : undefined;
    let ready = 0;
    if (before && !el.classList.contains("is-ready")) {
      Object.assign(el.style, before, { opacity: "1" });
      void el.offsetWidth;
      el.classList.add("is-ready");
      ready = requestAnimationFrame(place);
    } else {
      place();
      // Turn the transition on after the first placement, so it doesn't sweep in on page load.
      ready = requestAnimationFrame(() => el.classList.add("is-ready"));
    }
    const resize = new ResizeObserver(place);
    resize.observe(tabs);
    return () => { cancelAnimationFrame(ready); resize.disconnect(); };
  }, [watch, memory]);
  return <span className="tab-indicator" ref={bar} aria-hidden="true" />;
}
