import { MenuIcon, PencilIcon, SearchIcon, XIcon } from "@heroicons/react/outline";
import React, { useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAppSelector } from "../app/hooks";
import { useApi } from "../lib/api";
import { signOut } from "../lib/session";
import { Category } from "../types";
import Avatar from "./Avatar";
import Menu, { menuItem } from "./Menu";
import SignInButton from "./SignInButton";
import ThemeChoice from "./ThemeChoice";
import Wordmark from "./Wordmark";

const links = [
  { to: "/articles", label: "Articles" },
  { to: "/saved", label: "Saved" },
];

// The current page is marked on the stroke above the word, not under it.
const navClass = ({ isActive }: { isActive: boolean }) =>
  `relative flex h-full items-end pb-3 font-semibold transition-colors hover:text-accent before:absolute before:inset-x-0 before:top-[var(--stroke-top)] before:h-[var(--stroke)] before:transition-colors ${
    isActive ? "text-accent before:bg-accent" : "before:bg-transparent"
  }`;

function MobileMenu() {
  const dialog = useRef<HTMLDialogElement>(null);
  const { pathname, search } = useLocation();
  const status = useAppSelector((state) => state.user.status);
  const { data: categories } = useApi<Category[]>("/categories");
  const topics = (categories || []).filter((item) => item.count);
  const close = () => dialog.current?.close();
  useEffect(close, [pathname, search]);

  const pages = [{ to: "/", label: "Home" }, ...links, { to: "/search", label: "Search" }, { to: "/write", label: "Write" }];
  if (status === "in") pages.push({ to: "/studio", label: "Your writing" }, { to: "/profile", label: "Profile" });

  return (
    <div className="md:hidden">
      <button type="button" className="icon-btn" aria-label="Open menu" onClick={() => dialog.current?.showModal()}>
        <MenuIcon className="h-7 w-7" aria-hidden="true" />
      </button>
      <dialog
        ref={dialog}
        aria-label="Menu"
        className="m-0 ml-auto h-full max-h-full w-full max-w-sm bg-paper p-0 text-ink"
        onClick={(event) => {
          // Links to the current page don't navigate, but should still close the menu.
          if ((event.target as HTMLElement).closest("a")) close();
        }}
      >
        <div className="flex justify-end px-4 pt-4">
          <button type="button" className="icon-btn" aria-label="Close menu" onClick={close}>
            <XIcon className="h-7 w-7" aria-hidden="true" />
          </button>
        </div>
        <nav aria-label="Menu" className="px-6 pb-10">
          <ul className="text-3xl font-bold">
            {pages.map((item) => (
              <li key={item.to}>
                <NavLink end to={item.to} className={({ isActive }) => `block py-2 ${isActive ? "text-accent" : ""}`}>
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
          {topics.length > 0 && (
            <>
              <h2 className="mb-1 mt-8 text-muted">Topics</h2>
              <ul className="grid grid-cols-2 gap-x-4">
                {topics.map((item) => (
                  <li key={item.slug}>
                    <Link to={`/topics/${item.slug}`} className="flex min-h-[2.75rem] items-center text-lg font-semibold">
                      {item.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="mt-8">
            <ThemeChoice />
          </div>
        </nav>
      </dialog>
    </div>
  );
}

function Account() {
  const navigate = useNavigate();
  const { status, user, profile } = useAppSelector((state) => state.user);
  if (status === "checking") return <span className="h-11 w-11" aria-hidden="true" />;
  if (status === "out") return <SignInButton className="h-11 whitespace-nowrap px-2 font-semibold hover:text-accent" />;

  const name = profile?.name || user?.name || user?.email;
  const leave = async () => {
    try {
      await signOut();
      toast.success("You're signed out");
      navigate("/");
    } catch {
      toast.error("We couldn't sign you out. Please try again.");
    }
  };
  return (
    <Menu
      label={`Account menu for ${name}`}
      button={<Avatar name={name} url={profile?.photoURL || user?.photoURL} className="h-9 w-9" />}
    >
      {(close) => (
        <>
          <p className="mb-1 border-b border-line px-4 pb-3 pt-1">
            <span className="block font-semibold">{name}</span>
            <span className="block text-[0.9375rem] text-muted">{user?.email}</span>
          </p>
          <Link to="/studio" className={menuItem} onClick={close}>
            Your writing
          </Link>
          <Link to="/profile" className={menuItem} onClick={close}>
            Profile
          </Link>
          <button type="button" className={menuItem} onClick={leave}>
            Sign out
          </button>
        </>
      )}
    </Menu>
  );
}

function Header() {
  return (
    <header className="sticky top-0 z-20 h-[var(--header)] bg-paper">
      <div className="absolute inset-x-0 top-[var(--stroke-top)] h-[var(--stroke)] bg-ink" aria-hidden="true">
        {/* Article pages fill this in as the reader moves down the text. */}
        <div id="progress" className="h-full origin-left scale-x-0 bg-accent" />
      </div>
      <div className="page relative flex h-full items-stretch gap-6">
        <Link to="/" aria-label="Aalekha, home" className="block h-fit shrink-0 pt-[var(--stroke-top)] hover:text-accent">
          <Wordmark className="h-[var(--wordmark)] w-auto" />
        </Link>
        <nav aria-label="Main" className="hidden gap-7 pl-4 md:flex">
          {links.map((item) => (
            <NavLink key={item.to} to={item.to} className={navClass}>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-end gap-1 sm:gap-2">
          <Link to="/search" className="icon-btn [@media(max-width:359px)]:hidden" aria-label="Search">
            <SearchIcon className="h-6 w-6" aria-hidden="true" />
          </Link>
          <Link
            to="/write"
            className="hidden h-11 items-center gap-2 px-2 font-semibold transition-colors hover:text-accent md:flex"
          >
            <PencilIcon className="h-5 w-5" aria-hidden="true" />
            Write
          </Link>
          <Account />
          <MobileMenu />
        </div>
      </div>
    </header>
  );
}

export default Header;
