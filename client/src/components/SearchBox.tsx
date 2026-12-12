import { SearchIcon } from "@heroicons/react/outline";
import React, { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";

/** Keeps the query in the address, so results can be shared and survive the back button. */
function SearchBox() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") || "";
  const [value, setValue] = useState(query);
  const input = useRef<HTMLInputElement>(null);
  const searched = useRef(query);

  // Follow the address when it changes by other means.
  useEffect(() => {
    if (query === searched.current) return;
    searched.current = query;
    setValue(query);
  }, [query]);

  // After the page change has moved focus to the content, so it isn't taken back.
  useEffect(() => {
    const timer = setTimeout(() => input.current?.focus({ preventScroll: true }), 0);
    return () => clearTimeout(timer);
  }, []);

  const search = (next: string) => {
    searched.current = next.trim();
    setParams(searched.current ? { q: searched.current } : {}, { replace: true });
  };

  useEffect(() => {
    if (value.trim() === searched.current) return undefined;
    const timer = setTimeout(() => search(value), 350);
    return () => clearTimeout(timer);
  });

  return (
    <form
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        search(value);
      }}
    >
      <label htmlFor="search" className="sr-only">
        Search articles
      </label>
      <div className="relative">
        <SearchIcon
          className="pointer-events-none absolute left-0 top-1/2 h-7 w-7 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />
        <input
          ref={input}
          id="search"
          type="search"
          enterKeyHint="search"
          autoComplete="off"
          placeholder="Search titles, tags and text"
          className="w-full rounded-none border-b-2 border-ink bg-transparent py-3 pl-11 text-2xl font-semibold placeholder:font-normal placeholder:text-muted focus:border-accent focus:outline-none sm:text-4xl"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </div>
    </form>
  );
}

export default SearchBox;
