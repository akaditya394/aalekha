import React, { lazy, Suspense, useEffect, useRef } from "react";
import { Toaster } from "react-hot-toast";
import { Navigate, Route, Routes, useLocation, useNavigationType } from "react-router-dom";
import ErrorBoundary from "./components/ErrorBoundary";
import Footer from "./components/Footer";
import Header from "./components/Header";
import RequireAuth from "./components/RequireAuth";
import { LoadingNote } from "./components/States";
import { startSession } from "./lib/session";
import ArticlesPage from "./pages/ArticlesPage";
import Home from "./pages/Home";

// Article and writing pages carry the Markdown code, so they load when first opened.
const ArticlePage = lazy(() => import("./pages/ArticlePage"));
const AuthorPage = lazy(() => import("./pages/AuthorPage"));
const SavedPage = lazy(() => import("./pages/SavedPage"));
const WritePage = lazy(() => import("./pages/WritePage"));
const StudioPage = lazy(() => import("./pages/StudioPage"));
const ProfilePage = lazy(() => import("./pages/ProfilePage"));
const UnsubscribePage = lazy(() => import("./pages/UnsubscribePage"));
const OldPostPage = lazy(() => import("./pages/OldPostPage"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage"));

/** Starts each new page at the top, with keyboard and screen reader focus on its content. */
function usePageStart() {
  const { pathname, search } = useLocation();
  const action = useNavigationType();
  const main = useRef<HTMLElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (action !== "PUSH") return;
    window.scrollTo(0, 0);
    main.current?.focus({ preventScroll: true });
  }, [pathname, search, action]);
  return main;
}

function App() {
  const main = usePageStart();
  const { pathname } = useLocation();

  useEffect(() => {
    let stop: (() => void) | undefined;
    let unmounted = false;
    startSession().then((unsubscribe) => {
      if (unmounted) unsubscribe();
      else stop = unsubscribe;
    });
    return () => {
      unmounted = true;
      stop?.();
    };
  }, []);

  const signedIn = (page: JSX.Element) => <RequireAuth>{page}</RequireAuth>;

  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="btn btn-solid absolute left-4 top-2 z-40 -translate-y-20 focus:translate-y-0"
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
      >
        Skip to content
      </a>
      <Header />
      <main id="main" ref={main} tabIndex={-1} className="flex min-h-[70vh] flex-1 flex-col outline-none">
        <ErrorBoundary resetKey={pathname}>
          <Suspense
            fallback={
              <div className="page py-16">
                <LoadingNote />
              </div>
            }
          >
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/articles" element={<ArticlesPage />} />
              <Route path="/topics/:category" element={<ArticlesPage />} />
              <Route path="/tags/:tag" element={<ArticlesPage />} />
              <Route path="/search" element={<ArticlesPage searching />} />
              <Route path="/article/:slug" element={<ArticlePage />} />
              <Route path="/author/:handle" element={<AuthorPage />} />
              <Route path="/saved" element={<SavedPage />} />
              <Route path="/unsubscribe" element={<UnsubscribePage />} />
              <Route path="/write" element={signedIn(<WritePage />)} />
              <Route path="/write/:id" element={signedIn(<WritePage />)} />
              <Route path="/studio" element={signedIn(<StudioPage />)} />
              <Route path="/profile" element={signedIn(<ProfilePage />)} />
              <Route path="/create" element={<Navigate to="/write" replace />} />
              <Route path="/post/:postId" element={<OldPostPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <Toaster
        position="bottom-center"
        toastOptions={{
          duration: 3500,
          style: {
            background: "rgb(var(--ink))",
            color: "rgb(var(--paper))",
            borderRadius: 0,
            fontWeight: 600,
            maxWidth: "28rem",
          },
          iconTheme: { primary: "rgb(var(--paper))", secondary: "rgb(var(--ink))" },
        }}
      />
    </div>
  );
}

export default App;
