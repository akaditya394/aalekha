import React from "react";
import { Link, useLocation } from "react-router-dom";
import { API_URL, useApi } from "../lib/api";
import { Category } from "../types";
import ThemeChoice from "./ThemeChoice";
import Wordmark from "./Wordmark";

const links = [
  ["/articles", "All articles"],
  ["/search", "Search"],
  ["/saved", "Saved"],
  ["/write", "Write"],
];
const linkClass = "inline-block py-1.5 hover:underline";

function Footer() {
  const { pathname } = useLocation();
  const { data: categories } = useApi<Category[]>("/categories");
  const topics = (categories || []).filter((item) => item.count);
  if (pathname.startsWith("/write")) return null;

  return (
    <footer className="bg-paper py-14 text-ink">
      <div className="page grid gap-10 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1.3fr_1.2fr]">
        <div>
          <Wordmark className="mt-5 h-14 w-auto" />
          <p className="mt-6 max-w-xs text-ink/80">
            Ālekh: a piece of writing. An open journal for essays, stories and ideas.
          </p>
        </div>
        <nav aria-label="Footer">
          <h2 className="mb-2 text-ink/70">Read and write</h2>
          <ul className="font-semibold">
            {links.map(([to, label]) => (
              <li key={to}>
                <Link to={to} className={linkClass}>
                  {label}
                </Link>
              </li>
            ))}
            <li>
              <a href={`${API_URL}/rss.xml`} className={linkClass}>
                RSS feed
              </a>
            </li>
          </ul>
        </nav>
        {topics.length > 0 && (
          <nav aria-label="Footer topics">
            <h2 className="mb-2 text-ink/70">Topics</h2>
            <ul className="columns-2 font-semibold">
              {topics.map((item) => (
                <li key={item.slug}>
                  <Link to={`/topics/${item.slug}`} className={linkClass}>
                    {item.name}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <ThemeChoice />
      </div>
    </footer>
  );
}

export default Footer;
