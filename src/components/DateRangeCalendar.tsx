"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  departure: string; // YYYY-MM-DD
  returnDate: string;
  today: string;
  oneWay: boolean;
  start: "dep" | "ret";
  onChange: (departure: string, returnDate: string) => void;
  onClose: () => void;
  className?: string;
};

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const DAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function Month({
  year, month, departure, returnDate, minDate, oneWay, onPick,
}: {
  year: number; month: number; departure: string; returnDate: string;
  minDate: string; oneWay: boolean; onPick: (d: string) => void;
}) {
  const first = new Date(year, month, 1).getDay();
  const count = new Date(year, month + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: count }, (_, i) => i + 1)];

  return (
    <div className="min-w-[250px] flex-1">
      <p className="mb-2 text-center font-semibold text-white">
        {new Date(year, month, 1).toLocaleString("en-IN", { month: "long", year: "numeric" })}
      </p>
      <div className="grid grid-cols-7 text-center text-xs text-slate-500">
        {DAYS.map((d) => <span key={d} className="py-1">{d}</span>)}
      </div>
      <div className="grid grid-cols-7 text-center text-sm">
        {cells.map((day, i) => {
          if (!day) return <span key={i} />;
          const value = iso(year, month, day);
          const disabled = value < minDate;
          const isDep = value === departure;
          const isRet = !oneWay && value === returnDate;
          const inRange = !oneWay && departure && returnDate && value > departure && value < returnDate;
          return (
            <button
              key={i}
              type="button"
              disabled={disabled}
              onClick={() => onPick(value)}
              className={`m-0.5 h-9 rounded-full transition ${
                isDep || isRet
                  ? "bg-blue-600 font-semibold text-white"
                  : inRange
                  ? "bg-blue-500/20 text-white"
                  : disabled
                  ? "cursor-not-allowed text-slate-700"
                  : "text-slate-200 hover:bg-slate-700"
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default function DateRangeCalendar({
  departure, returnDate, today, oneWay, start, onChange, onClose, className = "",
}: Props) {
  const base = departure || today;
  const [year, setYear] = useState(Number(base.slice(0, 4)));
  const [month, setMonth] = useState(Number(base.slice(5, 7)) - 1);
  const [picking, setPicking] = useState<"dep" | "ret">(oneWay ? "dep" : start);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, []);

  useEffect(() => {
    const out = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) onClose();
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("pointerdown", out);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", out);
      document.removeEventListener("keydown", esc);
    };
  }, [onClose]);

  const shift = (by: number) => {
    const d = new Date(year, month + by, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  };
  const next = new Date(year, month + 1, 1);

  const pick = (d: string) => {
    if (oneWay) {
      onChange(d, "");
      return;
    }
    if (picking === "dep" || !departure || d < departure) {
      onChange(d, returnDate && returnDate >= d ? returnDate : "");
      setPicking("ret");
    } else {
      onChange(departure, d);
      onClose();
    }
  };

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="Choose dates"
      className={`z-[60] rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl ${className}`}
    >
      <div className="mb-2 flex items-center justify-between">
        <button type="button" aria-label="Previous month" onClick={() => shift(-1)} className="h-9 w-9 rounded-full text-white hover:bg-slate-800">‹</button>
        <p className="text-xs text-slate-400">
          {oneWay ? "Select departure date" : picking === "dep" ? "Select departure date" : "Select return date"}
        </p>
        <button type="button" aria-label="Next month" onClick={() => shift(1)} className="h-9 w-9 rounded-full text-white hover:bg-slate-800">›</button>
      </div>

      <div className="flex max-h-[19rem] flex-col gap-4 overflow-y-auto sm:flex-row sm:overflow-visible">
        <Month year={year} month={month} departure={departure} returnDate={returnDate}
          minDate={picking === "ret" && departure ? departure : today} oneWay={oneWay} onPick={pick} />
        <Month year={next.getFullYear()} month={next.getMonth()} departure={departure} returnDate={returnDate}
          minDate={picking === "ret" && departure ? departure : today} oneWay={oneWay} onPick={pick} />
      </div>

      <div className="mt-3 flex justify-end gap-2">
        <button type="button" onClick={() => { onChange("", ""); setPicking("dep"); }} className="rounded-lg px-4 py-2 text-sm text-slate-300 hover:bg-slate-800">Reset</button>
        <button type="button" onClick={onClose} className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500">Done</button>
      </div>
    </div>
  );
}
