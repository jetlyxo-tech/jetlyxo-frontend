"use client";

import { useEffect, useId, useRef, useState } from "react";

export type SelectOption = {
  value: string;
  label: string;
  keywords?: string;
};

type Props = {
  options: SelectOption[];
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  placeholder?: string;
  className?: string;
  /** Text shown on the closed button (defaults to the option label) */
  display?: string;
};

const clean = (text: string) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

// Lower is better: exact word, then word prefix, then anywhere in the text
function rank(option: SelectOption, query: string): number {
  const label = clean(option.label);
  const text = clean(`${option.value} ${option.label} ${option.keywords ?? ""}`);
  const words = text.split(/[\s/(),.-]+/);

  if (words.includes(query) || words.includes(`+${query}`)) return 0;
  if (label.startsWith(query)) return 1;
  if (words.some((w) => w.startsWith(query) || w.startsWith(`+${query}`))) return 2;
  if (query.length > 2 && text.includes(query)) return 3;
  return -1;
}

export default function SearchableSelect({
  options,
  value,
  onChange,
  ariaLabel,
  placeholder = "Type to search...",
  className = "",
  display,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const listId = useId();

  const q = clean(query.trim());
  const matches = q
    ? options
        .map((option, index) => ({ option, index, score: rank(option, q) }))
        .filter((m) => m.score >= 0)
        .sort((a, b) => a.score - b.score || a.index - b.index)
        .map((m) => m.option)
    : options;

  const selected = options.find((o) => o.value === value);

  const openWith = (text: string) => {
    setQuery(text);
    setActive(0);
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  const choose = (next: string) => {
    onChange(next);
    close();
    buttonRef.current?.focus();
  };

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) close();
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  useEffect(() => {
    const item = listRef.current?.children[active] as HTMLElement | undefined;
    item?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => (open ? close() : openWith(""))}
        onKeyDown={(e) => {
          if (e.ctrlKey || e.metaKey || e.altKey) return;
          // Start searching as soon as the user types on the closed field
          if (e.key.length === 1 && e.key !== " ") {
            e.preventDefault();
            openWith(e.key);
          } else if (e.key === "ArrowDown") {
            e.preventDefault();
            openWith("");
          }
        }}
        className="w-full h-11 px-3 flex items-center justify-between gap-2 rounded-lg bg-slate-800 border border-slate-700 text-left focus:border-blue-500 focus:outline-none"
      >
        <span className="truncate">{display ?? selected?.label ?? "Select"}</span>
        <span className="text-slate-400 text-xs">▼</span>
      </button>

      {open && (
        <div className="absolute left-0 z-50 mt-1 w-full min-w-[17rem] rounded-lg border border-slate-700 bg-slate-900 shadow-2xl">
          <input
            autoFocus
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-label={`Search ${ariaLabel}`}
            value={query}
            placeholder={placeholder}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setActive((i) => Math.min(i + 1, matches.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setActive((i) => Math.max(i - 1, 0));
              } else if (e.key === "Enter") {
                e.preventDefault();
                if (matches[active]) choose(matches[active].value);
              } else if (e.key === "Escape") {
                close();
                buttonRef.current?.focus();
              } else if (e.key === "Tab") {
                close();
              }
            }}
            className="w-full h-10 px-3 bg-slate-800 border-b border-slate-700 rounded-t-lg focus:outline-none"
          />
          <ul ref={listRef} id={listId} role="listbox" className="max-h-60 overflow-y-auto py-1">
            {matches.map((option, i) => (
              <li
                key={option.value}
                role="option"
                aria-selected={option.value === value}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(option.value)}
                className={`px-3 py-2 cursor-pointer text-sm ${
                  i === active ? "bg-blue-600 text-white" : "text-slate-200"
                }`}
              >
                {option.label}
              </li>
            ))}
            {matches.length === 0 && (
              <li className="px-3 py-2 text-sm text-slate-400">No matches</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
