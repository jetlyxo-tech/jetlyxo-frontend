"use client";

import { useEffect, useRef, useState } from "react";

type Option = { value: string; label: string };

type Props = {
  label: string;
  options?: Option[];
  value?: string;
  onChange?: (value: string) => void;
  /** Use as a plain button (no menu), e.g. to open the travellers panel */
  onClick?: () => void;
  icon?: string;
  ariaLabel: string;
};

export default function PillMenu({
  label,
  options,
  value,
  onChange,
  onClick,
  icon,
  ariaLabel,
}: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup={options ? "listbox" : undefined}
        aria-expanded={options ? open : undefined}
        onClick={() => (options ? setOpen(!open) : onClick?.())}
        className="flex items-center gap-1 whitespace-nowrap rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-2 text-[13px] font-medium sm:gap-1.5 sm:px-3.5 sm:text-sm text-slate-100 transition hover:bg-slate-700/70"
      >
        {icon && <span aria-hidden>{icon}</span>}
        {label}
        <span className="text-xs text-slate-400">▾</span>
      </button>

      {open && options && (
        <ul
          role="listbox"
          className="absolute left-0 z-[60] mt-2 min-w-[11rem] overflow-hidden rounded-xl border border-slate-700 bg-slate-900 py-1 shadow-2xl"
        >
          {options.map((o) => (
            <li key={o.value}>
              <button
                type="button"
                role="option"
                aria-selected={o.value === value}
                onClick={() => {
                  onChange?.(o.value);
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm text-slate-100 hover:bg-slate-800"
              >
                <span className="w-4 text-blue-400">
                  {o.value === value ? "✓" : ""}
                </span>
                {o.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
