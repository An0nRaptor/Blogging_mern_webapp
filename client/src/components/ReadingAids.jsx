import { useEffect, useRef, useState } from "react";

// Thin bar under the navbar showing how far through the article you are.
export const ReadingProgress = ({ targetRef }) => {
  const bar = useRef(null);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const el = targetRef.current;
      if (!el || !bar.current) return;
      const { top, height } = el.getBoundingClientRect();
      const total = height - window.innerHeight * 0.6;
      const p = total > 0 ? Math.min(1, Math.max(0, -top / total)) : 1;
      bar.current.style.transform = `scaleX(${p})`;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [targetRef]);

  return (
    <div className="fixed left-0 right-0 top-[72px] z-40 h-[3px]" aria-hidden="true">
      <div ref={bar} className="h-full origin-left scale-x-0 bg-primary" />
    </div>
  );
};

// "On this page" list of the post's headings; highlights the one in view.
export const TableOfContents = ({ headings }) => {
  const [active, setActive] = useState(headings[0]?.id);

  useEffect(() => {
    const els = headings.map(h => document.getElementById(h.id)).filter(Boolean);
    if (!els.length) return;
    const io = new IntersectionObserver(
      entries => {
        const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-90px 0px -65% 0px" }
    );
    els.forEach(el => io.observe(el));
    return () => io.disconnect();
  }, [headings]);

  const go = (e, id) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", "#" + id);
    setActive(id);
  };

  return (
    <nav aria-label="On this page">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-muted-foreground">On this page</p>
      <ul className="mt-3 border-l border-border">
        {headings.map(h => (
          <li key={h.id}>
            <a
              href={"#" + h.id}
              onClick={e => go(e, h.id)}
              aria-current={active === h.id ? "location" : undefined}
              className={
                "-ml-px block border-l py-1.5 text-[15px] leading-snug transition-colors " +
                (h.level === 3 ? "pl-7 " : "pl-4 ") +
                (active === h.id ? "border-primary font-medium text-black" : "border-transparent text-muted-foreground hover:text-black")
              }>
              {h.text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
};
