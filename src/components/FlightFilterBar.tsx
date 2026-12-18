"use client";

import { useState, type ReactNode } from "react";

type Filters = {
  nonStop: boolean;
  oneStop: boolean;
  earlyMorning: boolean;
  morning: boolean;
  afternoon: boolean;
  evening: boolean;
};

type Props = {
  filters: Filters;
  setFilters: (f: Filters) => void;
  maxStops: number | null;
  setMaxStops: (n: number | null) => void;
  airlines: string[];
  selectedAirlines: string[];
  setSelectedAirlines: (a: string[]) => void;
  priceLimit: number;
  setPriceLimit: (n: number) => void;
  sliderMax: number;
  durationLimit: number | null;
  setDurationLimit: (n: number | null) => void;
  durationRange: [number, number];
  onClearAll: () => void;
  resultCount: number;
};

const TIMES = [
  { key: "earlyMorning", label: "Early morning", range: "12 AM – 6 AM" },
  { key: "morning", label: "Morning", range: "6 AM – 12 PM" },
  { key: "afternoon", label: "Afternoon", range: "12 PM – 6 PM" },
  { key: "evening", label: "Evening", range: "6 PM – 12 AM" },
] as const;

const fmtDur = (m: number) => `${Math.floor(m / 60)}h ${m % 60}m`;

export default function FlightFilterBar(p: Props) {
  const [open, setOpen] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);

  const stopsValue = p.maxStops === 2 ? "2" : p.filters.nonStop && p.filters.oneStop ? "1" : p.filters.nonStop ? "0" : "any";
  const setStops = (v: string) => {
    p.setMaxStops(v === "2" ? 2 : null);
    p.setFilters({ ...p.filters, nonStop: v === "0" || v === "1", oneStop: v === "1" });
  };

  const timesActive = TIMES.some((t) => p.filters[t.key]);
  const priceActive = p.priceLimit > 0 && p.priceLimit < p.sliderMax;
  const active: Record<string, boolean> = {
    stops: stopsValue !== "any",
    airlines: p.selectedAirlines.length > 0,
    price: priceActive,
    times: timesActive,
    duration: p.durationLimit !== null,
  };
  const anyActive = Object.values(active).some(Boolean);

  const stopsUi = (
    <div className="space-y-2">
      {[["any", "Any number of stops"], ["0", "Nonstop only"], ["1", "1 stop or fewer"], ["2", "2 stops or fewer"]].map(([v, l]) => (
        <label key={v} className="flex cursor-pointer items-center gap-3 text-white">
          <input type="radio" name="stops" checked={stopsValue === v} onChange={() => setStops(v)} />
          {l}
        </label>
      ))}
    </div>
  );

  const allAirlines = p.airlines.length > 0 && p.selectedAirlines.length === p.airlines.length;
  const airlinesUi = (
    <div className="space-y-2">
      <label className="flex cursor-pointer items-center gap-3 font-medium text-white">
        <input type="checkbox" checked={allAirlines} onChange={() => p.setSelectedAirlines(allAirlines ? [] : [...p.airlines])} />
        Select all airlines
      </label>
      {p.airlines.map((a) => (
        <label key={a} className="flex cursor-pointer items-center gap-3 text-white">
          <input
            type="checkbox"
            checked={p.selectedAirlines.includes(a)}
            onChange={() => p.setSelectedAirlines(p.selectedAirlines.includes(a) ? p.selectedAirlines.filter((x) => x !== a) : [...p.selectedAirlines, a])}
          />
          {a}
        </label>
      ))}
    </div>
  );

  const priceUi = p.sliderMax > 0 && (
    <div className="text-white">
      <p className="mb-2 text-sm text-white/70">Up to ₹{(p.priceLimit || p.sliderMax).toLocaleString("en-IN")}</p>
      <input type="range" min={0} max={p.sliderMax} step={100} value={p.priceLimit || p.sliderMax} onChange={(e) => p.setPriceLimit(Number(e.target.value))} className="w-full" />
    </div>
  );

  const timesUi = (
    <div className="space-y-2">
      <p className="text-sm text-white/60">Departure time</p>
      {TIMES.map((t) => (
        <label key={t.key} className="flex cursor-pointer items-center gap-3 text-white">
          <input type="checkbox" checked={p.filters[t.key]} onChange={() => p.setFilters({ ...p.filters, [t.key]: !p.filters[t.key] })} />
          {t.label} <span className="text-xs text-white/50">{t.range}</span>
        </label>
      ))}
    </div>
  );

  const [dMin, dMax] = p.durationRange;
  const durationUi = dMax > dMin && (
    <div className="text-white">
      <p className="mb-2 text-sm text-white/70">Up to {fmtDur(p.durationLimit ?? dMax)}</p>
      <input type="range" min={dMin} max={dMax} step={10} value={p.durationLimit ?? dMax} onChange={(e) => p.setDurationLimit(Number(e.target.value) >= dMax ? null : Number(e.target.value))} className="w-full" />
    </div>
  );

  const chips: [string, string, ReactNode][] = [
    ["stops", "Stops", stopsUi],
    ["airlines", "Airlines", airlinesUi],
    ["price", "Price", priceUi],
    ["times", "Times", timesUi],
    ["duration", "Duration", durationUi],
  ];

  const chipCls = (on: boolean) =>
    `shrink-0 whitespace-nowrap rounded-full border px-4 py-2 text-sm transition ${on ? "border-cyan-400 bg-cyan-500/20 text-white" : "border-white/15 bg-white/5 text-white/80 hover:bg-white/10"}`;

  const section = (title: string, body: ReactNode) => (
    <div className="border-b border-white/10 py-4">
      <h4 className="mb-3 font-semibold text-white">{title}</h4>
      {body}
    </div>
  );

  return (
    <div className="mb-4">
      <div className="flex gap-2 overflow-x-auto pb-1">
        <button type="button" onClick={() => setDrawer(true)} className={chipCls(anyActive)}>☰ All filters</button>
        {chips.map(([id, label]) => (
          <button key={id} type="button" onClick={() => setOpen(open === id ? null : id)} className={chipCls(active[id] || open === id)}>
            {label} ▾
          </button>
        ))}
      </div>

      {open && (
        <div className="mt-3 max-h-72 overflow-y-auto rounded-2xl border border-white/10 bg-slate-900 p-4">
          {chips.find((c) => c[0] === open)?.[2]}
          <div className="mt-4 text-right">
            <button type="button" onClick={() => setOpen(null)} className="rounded-lg bg-blue-600 px-4 py-1.5 text-sm text-white">Done</button>
          </div>
        </div>
      )}

      {drawer && (
        <div className="fixed inset-0 z-50 flex" role="dialog" aria-label="Filters">
          <div className="flex h-full w-full max-w-sm flex-col bg-slate-950 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 p-4">
              <h3 className="text-lg font-semibold text-white">Filters</h3>
              <button type="button" aria-label="Close filters" onClick={() => setDrawer(false)} className="h-9 w-9 rounded-full text-white hover:bg-white/10">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto px-4">
              {section("Stops", stopsUi)}
              {section("Airlines", airlinesUi)}
              {priceUi && section("Price", priceUi)}
              {section("Times", timesUi)}
              {durationUi && section("Duration", durationUi)}
            </div>
            <div className="flex items-center justify-between gap-3 border-t border-white/10 p-4">
              <button type="button" onClick={p.onClearAll} className="text-sm text-cyan-300 underline">Clear all</button>
              <button type="button" onClick={() => setDrawer(false)} className="rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-5 py-2 font-semibold text-white">
                Show {p.resultCount} flights
              </button>
            </div>
          </div>
          <button type="button" aria-label="Close filters" className="flex-1 bg-black/60" onClick={() => setDrawer(false)} />
        </div>
      )}
    </div>
  );
}
