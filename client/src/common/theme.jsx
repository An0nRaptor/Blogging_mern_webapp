import { useEffect, useState } from "react";

// Light/dark theme. index.html applies the saved choice before paint; this
// keeps React in sync and saves the user's choice.
export const useTheme = () => {
  const [dark, setDark] = useState(() => typeof document !== "undefined" && document.documentElement.classList.contains("dark"));

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = dark ? "#131210" : "#f9f8f5";
  }, [dark]);

  const toggle = () => {
    setDark(d => {
      try {
        localStorage.setItem("theme", d ? "light" : "dark");
      } catch {
        /* private mode: the choice just isn't remembered */
      }
      return !d;
    });
  };

  return { dark, toggle };
};

// Sets the browser tab title for a page.
export const useDocumentTitle = title => {
  useEffect(() => {
    document.title = title ? `${title} · Blogspace` : "Blogspace · Stories worth your time";
  }, [title]);
};

// Names are stored lower-case; show them as "Asha Menon".
export const titleCase = s => String(s || "").replace(/(^|\s)\S/g, c => c.toUpperCase());

// "1 follower", "3 followers".
export const plural = (n, one, many = one + "s") => `${(n || 0).toLocaleString()} ${n === 1 ? one : many}`;
