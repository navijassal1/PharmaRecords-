"use client";

import { useRef, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";

interface Props {
  q?: string;
  from?: string;
  to?: string;
  sort: string;
  pageSize: number;
}

const DEBOUNCE_MS = 500;

export function RecordsFilter({ q, from, to, sort, pageSize }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [term, setTerm] = useState(q ?? "");

  function scheduleSubmit(delay = DEBOUNCE_MS) {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => formRef.current?.requestSubmit(), delay);
  }

  function clearSearch() {
    setTerm("");
    scheduleSubmit(0);
  }

  return (
    <form
      ref={formRef}
      className="card flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-end"
      action="/store/records"
      method="get"
    >
      <div className="relative w-full sm:min-w-52 sm:flex-1">
        <label className="label" htmlFor="f-q">
          Search
        </label>
        <Search className="pointer-events-none absolute bottom-2.5 left-3 h-4 w-4 text-[var(--color-ink-muted)]" aria-hidden />
        <input
          id="f-q"
          name="q"
          value={term}
          placeholder="Name, mobile or Aadhaar…"
          className="input input-icon text-sm"
          onChange={(e) => {
            setTerm(e.target.value);
            scheduleSubmit();
          }}
        />
        {term && (
          <button
            type="button"
            onClick={clearSearch}
            aria-label="Clear search"
            title="Clear search"
            className="absolute bottom-2 right-2.5 rounded p-0.5 text-[var(--color-ink-muted)] transition hover:text-[var(--color-ink)]"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
          </button>
        )}
      </div>
      <div className="w-full sm:w-auto">
        <label className="label" htmlFor="f-from">
          From
        </label>
        <input
          id="f-from"
          name="from"
          type="date"
          defaultValue={from ?? ""}
          className="input text-sm"
          onChange={() => scheduleSubmit()}
        />
      </div>
      <div className="w-full sm:w-auto">
        <label className="label" htmlFor="f-to">
          To
        </label>
        <input
          id="f-to"
          name="to"
          type="date"
          defaultValue={to ?? ""}
          className="input text-sm"
          onChange={() => scheduleSubmit()}
        />
      </div>
      <div className="w-full sm:w-auto">
        <label className="label" htmlFor="f-sort">
          Sort
        </label>
        <select
          id="f-sort"
          name="sort"
          defaultValue={sort}
          className="input select text-sm"
          onChange={() => scheduleSubmit(0)}
        >
          <option value="newest">Newest</option>
          <option value="oldest">Oldest</option>
          <option value="name">Name</option>
        </select>
      </div>
      <input type="hidden" name="pageSize" value={pageSize} />
      <button type="submit" className="btn btn-primary btn-sm w-full sm:w-auto" title="Apply filters">
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
        Filter
      </button>
    </form>
  );
}
