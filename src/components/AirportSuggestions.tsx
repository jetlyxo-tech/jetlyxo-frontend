"use client";

export type AirportOption = {
  airport_code: string;
  airport_name: string;
  city: string;
  city_code: string;
  country: string;
  display_name: string;
};

type Props = {
  airports: AirportOption[];
  onSelect: (airport: AirportOption) => void;
};

/** Suggestions grouped by city: a city heading, then indented airport rows */
export default function AirportSuggestions({ airports, onSelect }: Props) {
  const groups = new Map<string, AirportOption[]>();
  for (const a of airports) {
    const key = a.city_code || a.city;
    groups.set(key, [...(groups.get(key) ?? []), a]);
  }

  return (
    <>
      {[...groups.entries()].map(([key, list]) => (
        <div key={key} className="border-b border-slate-800 last:border-0">
          <p className="px-4 pt-3 pb-1 text-sm font-semibold text-white">
            {list[0].city}
            <span className="ml-1 font-normal text-slate-400">
              — City in {list[0].country}
            </span>
          </p>
          {list.map((a) => (
            <button
              key={`${a.airport_code}-${a.city}`}
              type="button"
              onClick={() => onSelect(a)}
              className="flex w-full items-center gap-2 py-2 pl-8 pr-4 text-left text-sm text-slate-200 transition hover:bg-slate-800"
            >
              <span aria-hidden className="shrink-0 text-blue-400">✈</span>
              <span className="min-w-0 flex-1 truncate">{a.airport_name}</span>
              <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 text-xs font-semibold text-slate-300">
                {a.airport_code}
              </span>
            </button>
          ))}
        </div>
      ))}
    </>
  );
}
