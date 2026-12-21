"use client";

import { useEffect, useState, useRef } from "react";
import PillMenu from "./PillMenu";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin,
  CalendarDays,
  Users,
  Briefcase,
  ArrowRightLeft,
  Search,
  X,
  ChevronDown,
  ShieldCheck,
  Zap,
  Bot,
  Headphones,
  RotateCcw,
} from "lucide-react";

import {
  searchFlights,
  searchI2SpaceBuses,
} from "@/lib/api";
import type { Flight } from "@/types";
import type { Bus } from "@/types/bus";
import type { Train } from "@/types/train";

type Tab = "one-way" | "round-trip" | "multi-city";

const TABS = [
  { id: "one-way", label: "One Way" },
  { id: "round-trip", label: "Round Trip" },
  { id: "multi-city", label: "Multi City" },
] as const;

type Service = "flights" | "trains" | "buses";

type Props = {
  service?: Service;

  onFlightResults?: (results: Flight[]) => void;
  onScrollToResults?: () => void;

  onFlightResultsAction?: (
    results: Flight[] | Bus[] | Train[]
  ) => void;

  onScrollToResultsAction?: () => void;
};

type Airport = {
  airport_code: string;
  airport_name: string;
  city: string;
  city_code: string;
  country: string;
  country_code: string;
  display_name: string;
};

const FARES = [
  "Regular",
  "Student",
  "Defence",
  "Business",
  "Senior",
  "Medical",
];

const CABINS = [
  { value: "economy", label: "Economy" },
  { value: "premium", label: "Premium Economy" },
  { value: "business", label: "Business" },
  { value: "first", label: "First Class" },
];

export default function SearchWidget({
  service = "flights",
  onFlightResults,
  onScrollToResults,
  onFlightResultsAction,
  onScrollToResultsAction,
}: Props) {
  const API_BASE =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

  const [activeTab, setActiveTab] = useState<Tab>("one-way");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  
  const [fromAirports, setFromAirports] = useState<Airport[]>([]);
  const [toAirports, setToAirports] = useState<Airport[]>([]);

  const [showFromAirports, setShowFromAirports] = useState(false);
  const [showToAirports, setShowToAirports] = useState(false);

  const [selectedFromCode, setSelectedFromCode] = useState("");
  const [selectedToCode, setSelectedToCode] = useState("");

  const fromRequestRef = useRef(0);
  const toRequestRef = useRef(0);

  const [departure, setDeparture] = useState("");
  const [returnDate, setReturnDate] = useState("");

const [adults, setAdults] = useState(1);
const [children, setChildren] = useState(0);
const [infants, setInfants] = useState(0);
const [cabin, setCabin] = useState("economy");

  const [selectedFare, setSelectedFare] = useState("Regular");

  const [showTravellerPanel, setShowTravellerPanel] = useState(false);
  const travellerSnapshot = useRef({ adults: 1, children: 0, infants: 0, cabin: "economy" });
  useEffect(() => {
    if (showTravellerPanel) {
      travellerSnapshot.current = { adults, children, infants, cabin };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showTravellerPanel]);

 const publish = (results: Flight[] | Bus[] | Train[]) => {
  if (service === "flights") {
    onFlightResults?.(results as Flight[]);
  }

  onFlightResultsAction?.(results);
};

  const scroll = () => {
    onScrollToResults?.();
    onScrollToResultsAction?.();
  };

  useEffect(() => {
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const r = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${coords.latitude}&lon=${coords.longitude}&format=json`
          );

          const j = await r.json();

          setFrom(
            j.address?.city ||
              j.address?.town ||
              j.address?.state ||
              ""
          );
        } catch {
          // Ignore location lookup failures
        }
      },
      () => {
        // User denied location access
      }
    );
  }, []);

const searchAirportSuggestions = async (
  keyword: string,
  type: "from" | "to"
) => {
  const search = keyword.trim();

  if (search.length < 2) {
    if (type === "from") {
      setFromAirports([]);
      setShowFromAirports(false);
    } else {
      setToAirports([]);
      setShowToAirports(false);
    }

    return;
  }

  const requestId =
    type === "from"
      ? ++fromRequestRef.current
      : ++toRequestRef.current;

  try {
    const response = await fetch(
      `${API_BASE}/airports/search?keyword=${encodeURIComponent(search)}`
    );

    if (!response.ok) {
      throw new Error("Failed to fetch airports");
    }

    const result = await response.json();

    // Ignore stale response
    if (
      type === "from" &&
      requestId !== fromRequestRef.current
    ) {
      return;
    }

    if (
      type === "to" &&
      requestId !== toRequestRef.current
    ) {
      return;
    }

    const airports: Airport[] =
      result.data ?? [];

    if (type === "from") {
      setFromAirports(airports);
      setShowFromAirports(true);
    } else {
      setToAirports(airports);
      setShowToAirports(true);
    }
  } catch (error) {
    console.error(
      "Airport search failed:",
      error
    );
  }
};

useEffect(() => {
  const timer = setTimeout(() => {
    searchAirportSuggestions(from, "from");
  }, 400);

  return () => clearTimeout(timer);
}, [from]);

useEffect(() => {
  const timer = setTimeout(() => {
    searchAirportSuggestions(to, "to");
  }, 400);

  return () => clearTimeout(timer);
}, [to]);

 async function handleSearch(e?: React.FormEvent) {
  e?.preventDefault();

  if (loading) return;

if (!from.trim()) {
  setError(
    service === "buses"
      ? "Please enter a departure city."
      : "Please select a departure airport."
  );
  return;
}

if (!to.trim()) {
  setError(
    service === "buses"
      ? "Please enter a destination city."
      : "Please select a destination airport."
  );
  return;
}

if (service !== "buses" && !selectedFromCode) {
  setError("Please select a departure airport from the suggestions.");
  return;
}

if (service !== "buses" && !selectedToCode) {
  setError("Please select a destination airport from the suggestions.");
  return;
}

if (
  service !== "buses" &&
  selectedFromCode === selectedToCode
) {
  setError("Departure and destination airports cannot be the same.");
  return;
}

if (!departure) {
  setError("Please select a departure date.");
  return;
}  

if (
  activeTab === "round-trip" &&
  !returnDate
) {
  setError("Please select a return date.");
  return;
}

setLoading(true);
setError("");

    try {
      fetch(`${API_BASE}/behavior/track`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          action: "SEARCH",
          metadata: {
            from,
            to,
          },
        }),
      }).catch(() => {});

   const params = {
  from: selectedFromCode || from,
  to: selectedToCode || to,
  departureDate: departure,
  returnDate: activeTab === "round-trip" ? returnDate : undefined,

  // Passenger counts
  travellers: adults + children + infants,
  adults,
  children,
  infants,

  cabin,
  fareType: selectedFare,

  tripType:
    activeTab === "one-way" ? "ONE_WAY" : "ROUND_TRIP",
};

if (service === "buses") {
  const results = await searchI2SpaceBuses({
    from: from.trim(),
    to: to.trim(),
    date: departure,
  });

  publish(results);

  if (results.length === 0) {
    setError(`No buses found from ${from} to ${to}.`);
  }

  scroll();
  return;
}

const results = await searchFlights(params as any);

publish(results);

if (results.length === 0) {
  setError("No flights found.");
}

scroll();

} catch (err: any) {
      console.error(err);
      setError(err.message || "Search failed");
    } finally {
      setLoading(false);
    }
  }

 const swapLocations = () => {
  const tempFrom = from;
  const tempFromCode = selectedFromCode;

  setFrom(to);
  setSelectedFromCode(selectedToCode);

  setTo(tempFrom);
  setSelectedToCode(tempFromCode);

  setShowFromAirports(false);
  setShowToAirports(false);
};

  const getCabinLabel = () => {
    return (
      CABINS.find((item) => item.value === cabin)?.label ||
      "Economy"
    );
  };

 const getTravellerLabel = () => {
  

  if (children === 0 && infants === 0) {
    return `${adults} Traveller${adults > 1 ? "s" : ""}`;
  }

  const parts: string[] = [];

  if (adults > 0) {
    parts.push(`${adults} Adult${adults > 1 ? "s" : ""}`);
  }

  if (children > 0) {
    parts.push(`${children} Child${children > 1 ? "ren" : ""}`);
  }

  if (infants > 0) {
    parts.push(`${infants} Infant${infants > 1 ? "s" : ""}`);
  }

  return parts.join(", ");
};

  const today = new Date().toISOString().split("T")[0];

  return (
    <section
      id="search"
      className="relative mt-8 px-2 pb-12 sm:px-4"
    >
      <div className="max-w-7xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="
            relative
            overflow-visible
            rounded-3xl
            border border-slate-700/60
            bg-slate-950/95
            shadow-[0_25px_80px_rgba(0,0,0,0.35)]
          "
        >
          {/* =========================================================
              HEADER
          ========================================================== */}

          <div className="px-4 pt-6 sm:px-5 md:px-7 md:pt-7 lg:px-8">
            <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-white">
                  Search Flights
                </h2>

                <p className="mt-1.5 text-sm text-slate-400">
                  Search, compare and book flights at the best prices.
                </p>
              </div>

              {/* Trust badge */}
              <div
                className="
                  hidden
                  md:flex
                  items-center
                  gap-2
                  rounded-full
                  border border-emerald-500/20
                  bg-emerald-500/10
                  px-4
                  py-2
                  text-sm
                  font-medium
                  text-emerald-300
                "
              >
                <ShieldCheck size={17} />
                Hassle-Free Bookings
              </div>
            </div>

            {/* =========================================================
                TRIP TYPE TABS
            ========================================================== */}

            <div className="mt-6 flex flex-wrap items-center gap-1.5 sm:gap-2">
              <PillMenu
                ariaLabel="Trip type"
                label={TABS.find((t) => t.id === activeTab)?.label ?? "Trip"}
                value={activeTab}
                options={TABS.map((t) => ({ value: t.id, label: t.label }))}
                onChange={(v) => setActiveTab(v as Tab)}
              />
              <PillMenu
                ariaLabel="Travellers"
                icon="👤"
                label={String(adults + children + infants)}
                onClick={() => {
                  setShowTravellerPanel(true);
                  document
                    .getElementById("travellers-field")
                    ?.scrollIntoView({ block: "center", behavior: "smooth" });
                }}
              />
              <PillMenu
                ariaLabel="Cabin class"
                label={getCabinLabel()}
                value={cabin}
                options={CABINS}
                onChange={setCabin}
              />
            </div>
          </div>

          {/* =========================================================
              SEARCH AREA
          ========================================================== */}

          <form
            onSubmit={handleSearch}
            className="px-3 pb-6 pt-5 sm:px-5 md:px-7 md:pb-7 lg:px-8"
          >
            <div
              className="
                rounded-2xl
                border border-slate-700/70
                bg-slate-900/80
                p-2
                shadow-inner
              "
            >
              {/* =====================================================
                  MAIN SEARCH BAR
              ====================================================== */}

              <div
                className={`
                  flex
                  flex-col
                  gap-2
                  lg:flex-row
                  lg:items-stretch
                `}
              >
                {/* ===================================================
                    FROM
                ==================================================== */}

                <div className="relative min-w-0 flex-[1.35]">
                  <div
                    className="
                      group
                      relative
                      h-[78px]
                      rounded-xl
                      border border-slate-700
                      bg-slate-800/80
                      px-4
                      py-3
                      transition
                      hover:border-slate-600
                      focus-within:border-blue-500
                      focus-within:ring-2
                      focus-within:ring-blue-500/20
                    "
                  >
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                      From
                    </span>

                    <div className="mt-1 flex items-center gap-2">
                      <MapPin
                        size={17}
                        className="shrink-0 text-blue-400"
                      />

                     <input
  value={from}
  onChange={(e) => {
    const value = e.target.value;

    setFrom(value);
    setSelectedFromCode("");
    setShowFromAirports(true);
  }}
  onFocus={() => {
    if (from.length >= 2) {
      setShowFromAirports(true);
    }
  }}
  placeholder="City or Airport"
                        className="
                          min-w-0
                          w-full
                          bg-transparent
                          text-base
                          font-semibold
                          text-white
                          outline-none
                          placeholder:text-sm
                          placeholder:font-normal
                          placeholder:text-slate-500
                        "
                      />

                      {from && (
                        <button
                          type="button"
                          onClick={() => {
  setFrom("");
  setSelectedFromCode("");
  setFromAirports([]);
  setShowFromAirports(false);
}}
                          className="
                            shrink-0
                            rounded-full
                            p-1
                            text-slate-500
                            transition
                            hover:bg-slate-700
                            hover:text-white
                          "
                          aria-label="Clear departure location"
                        >
                          <X size={15} />
                        </button>
                      )}



                    </div>
                  </div>

{showFromAirports &&
  fromAirports.length > 0 && (
    <div
      className="
        absolute
        left-0
        right-0
        top-[82px]
        z-50
        max-h-72
        overflow-y-auto
        rounded-xl
        border
        border-slate-700
        bg-slate-900
        shadow-2xl
      "
    >
      {fromAirports.map((airport) => (
        <button
          key={`${airport.airport_code}-${airport.city}`}
          type="button"
          onClick={() => {
            setFrom(airport.display_name);
            setSelectedFromCode(
              airport.airport_code
            );
            setShowFromAirports(false);
          }}
          className="
            w-full
            px-4
            py-3
            text-left
            transition
            hover:bg-slate-800
          "
        >
          <div className="flex items-center gap-3">
            <MapPin
              size={16}
              className="text-blue-400 shrink-0"
            />

            <div className="min-w-0">
              <p className="font-semibold text-white">
                {airport.display_name}
              </p>

              <p className="text-xs text-slate-400 truncate">
                {airport.airport_name}
                {" • "}
                {airport.country}
              </p>
            </div>
          </div>
        </button>
      ))}
    </div>
  )}

                  {/* =================================================
                      SWAP BUTTON
                  ================================================== */}

<button
                    type="button"
                    onClick={swapLocations}
                    className="
  absolute
  z-20
  right-4
  top-full
  flex
  h-10
  w-10
  -translate-y-1/2
  translate-x-0
  lg:right-0
  lg:top-1/2
  lg:translate-x-1/2
  items-center
  justify-center
  rounded-full
  border
  border-slate-300
  bg-white
  text-slate-800
  shadow-lg
"
                    aria-label="Swap departure and destination"
                  >
                    <ArrowRightLeft size={17} />
                    </button>
                </div>

                {/* ===================================================
                    TO
                ==================================================== */}

                <div className="relative min-w-0 flex-[1.35]">
                  <div
                    className="
                      group
                      relative
                      h-[78px]
                      rounded-xl
                      border border-slate-700
                      bg-slate-800/80
                      px-4
                      py-3
                      transition
                      hover:border-slate-600
                      focus-within:border-blue-500
                      focus-within:ring-2
                      focus-within:ring-blue-500/20
                    "
                  >
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                      To
                    </span>

                    <div className="mt-1 flex items-center gap-2">
                      <MapPin
                        size={17}
                        className="shrink-0 text-indigo-400"
                      />

<input
  value={to}
  onChange={(e) => {
    const value = e.target.value;

    setTo(value);
    setSelectedToCode("");
    setShowToAirports(true);
  }}
  onFocus={() => {
    if (to.length >= 2) {
      setShowToAirports(true);
    }
  }}
                        placeholder="City or Airport"
                        className="
                          min-w-0
                          w-full
                          bg-transparent
                          text-base
                          font-semibold
                          text-white
                          outline-none
                          placeholder:text-sm
                          placeholder:font-normal
                          placeholder:text-slate-500
                        "
                      />

                      {to && (
                        <button
                          type="button"
                          onClick={() => {
  setTo("");
  setSelectedToCode("");
  setToAirports([]);
  setShowToAirports(false);
}}
                          className="
                            shrink-0
                            rounded-full
                            p-1
                            text-slate-500
                            transition
                            hover:bg-slate-700
                            hover:text-white
                          "
                          aria-label="Clear destination"
                        >
                          <X size={15} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

{showToAirports &&
  toAirports.length > 0 && (
    <div
      className="
        absolute
        left-0
        right-0
        top-[82px]
        z-50
        max-h-72
        overflow-y-auto
        rounded-xl
        border
        border-slate-700
        bg-slate-900
        shadow-2xl
      "
    >
      {toAirports.map((airport) => (
        <button
          key={`${airport.airport_code}-${airport.city}`}
          type="button"
          onClick={() => {
            setTo(airport.display_name);
            setSelectedToCode(airport.airport_code);
            setShowToAirports(false);
          }}
          className="
            w-full
            px-4
            py-3
            text-left
            transition
            hover:bg-slate-800
          "
        >
          <div className="flex items-center gap-3">
            <MapPin
              size={16}
              className="shrink-0 text-indigo-400"
            />

            <div className="min-w-0">
              <p className="font-semibold text-white">
                {airport.display_name}
              </p>

              <p className="truncate text-xs text-slate-400">
                {airport.airport_name}
                {" • "}
                {airport.country}
              </p>
            </div>
          </div>
        </button>
      ))}
    </div>
  )}

                {/* ===================================================
                    DEPARTURE
                ==================================================== */}

                <div className="min-w-0 flex-[0.9]">
                  <label
                    className="
                      flex
                      h-[78px]
                      cursor-pointer
                      flex-col
                      justify-center
                      rounded-xl
                      border border-slate-700
                      bg-slate-800/80
                      px-4
                      transition
                      hover:border-slate-600
                      focus-within:border-blue-500
                      focus-within:ring-2
                      focus-within:ring-blue-500/20
                    "
                  >
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Departure
                    </span>

                    <div className="mt-1 flex items-center gap-2">
                      <CalendarDays
                        size={17}
                        className="shrink-0 text-blue-400"
                      />

                      <input
                        type="date"
                        value={departure}
                        min={today}
                        onChange={(e) =>
                          setDeparture(e.target.value)
                        }
                        className="
                          min-w-0
                          w-full
                          bg-transparent
                          text-sm
                          font-semibold
                          text-white
                          outline-none
                          [color-scheme:dark]
                          text-left
                          [&::-webkit-date-and-time-value]:text-left
                        "
                      />
                    </div>
                  </label>
                </div>

                {/* ===================================================
                    RETURN - ONLY ROUND TRIP / MULTI CITY
                ==================================================== */}

                {activeTab !== "one-way" && (
                  <div className="min-w-0 flex-[0.9]">
                    <label
                      className="
                        flex
                        h-[78px]
                        cursor-pointer
                        flex-col
                        justify-center
                        rounded-xl
                        border border-slate-700
                        bg-slate-800/80
                        px-4
                        transition
                        hover:border-slate-600
                        focus-within:border-blue-500
                        focus-within:ring-2
                        focus-within:ring-blue-500/20
                      "
                    >
                      <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                        Return
                      </span>

                      <div className="mt-1 flex items-center gap-2">
                        <RotateCcw
                          size={17}
                          className="shrink-0 text-indigo-400"
                        />

                        <input
                          type="date"
                          value={returnDate}
                          min={departure || today}
                          onChange={(e) =>
                            setReturnDate(e.target.value)
                          }
                          className="
                            min-w-0
                            w-full
                            bg-transparent
                            text-sm
                            font-semibold
                            text-white
                            outline-none
                            [color-scheme:dark]
                          text-left
                          [&::-webkit-date-and-time-value]:text-left
                          "
                        />
                      </div>
                    </label>
                  </div>
                )}

                {/* ===================================================
                    TRAVELLERS + CABIN
                ==================================================== */}

                <div className="relative min-w-0 flex-[1]">
                  <button
                    type="button"
                    id="travellers-field"
                    onClick={() =>
                      setShowTravellerPanel(
                        !showTravellerPanel
                      )
                    }
                    className="
                      flex
                      h-[78px]
                      w-full
                      flex-col
                      justify-center
                      rounded-xl
                      border
                      border-slate-700
                      bg-slate-800/80
                      px-4
                      text-left
                      transition
                      hover:border-slate-600
                      focus:border-blue-500
                      focus:outline-none
                      focus:ring-2
                      focus:ring-blue-500/20
                    "
                  >
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500">
                      Travellers & Class
                    </span>

                    <div className="mt-1 flex items-center gap-2">
                      <Users
                        size={17}
                        className="shrink-0 text-blue-400"
                      />

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-white">
                          {getTravellerLabel()}
                        </p>

                        <p className="truncate text-xs text-slate-400">
                          {getCabinLabel()}
                        </p>
                      </div>

                      <ChevronDown
                        size={17}
                        className={`
                          shrink-0
                          text-slate-500
                          transition-transform
                          ${
                            showTravellerPanel
                              ? "rotate-180"
                              : ""
                          }
                        `}
                      />
                    </div>
                  </button>

                  {/* =================================================
                      TRAVELLER POPOVER
                  ================================================== */}

                  <AnimatePresence>
                    {showTravellerPanel && (
                      <motion.div
                        initial={{
                          opacity: 0,
                          y: -8,
                          scale: 0.98,
                        }}
                        animate={{
                          opacity: 1,
                          y: 0,
                          scale: 1,
                        }}
                        exit={{
                          opacity: 0,
                          y: -8,
                          scale: 0.98,
                        }}
                        transition={{ duration: 0.18 }}
                        className="
                          absolute
                          right-0
                          top-[calc(100%+10px)]
                          z-50
                          w-full
                          min-w-[280px]
                          rounded-2xl
                          border
                          border-slate-700
                          bg-slate-900
                          p-5
                          shadow-2xl
                        "
                      >
                        <div className="mb-4">
                          <h3 className="text-sm font-semibold text-white">
                            Travellers
                          </h3>
 
                          <p className="mt-1 text-xs text-slate-500">
                            Select the number of travellers
                          </p>
                        </div>
{/* ADULTS */}
<div className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-800/70 p-3">
  <div className="flex items-center gap-3">
    <div className="rounded-lg bg-blue-500/10 p-2">
      <Users
        size={18}
        className="text-blue-400"
      />
    </div>

    <div>
      <p className="text-sm font-medium text-white">
        Adults
      </p>
      <p className="text-xs text-slate-500">
        12+ years
      </p>
    </div>
  </div>

  <div className="flex items-center gap-2">
    <button
      type="button"
      disabled={adults <= 1}
      onClick={() =>
        setAdults(Math.max(1, adults - 1))
      }
      className="
        flex h-8 w-8 items-center justify-center
        rounded-full border border-slate-600
        text-white transition
        hover:border-blue-500 hover:bg-blue-500/10
        disabled:cursor-not-allowed disabled:opacity-40
      "
    >
      −
    </button>

    <span className="w-6 text-center text-sm font-semibold text-white">
      {adults}
    </span>

    <button
      type="button"
      disabled={adults >= 6}
      onClick={() =>
        setAdults(Math.min(6, adults + 1))
      }
      className="
        flex h-8 w-8 items-center justify-center
        rounded-full border border-slate-600
        text-white transition
        hover:border-blue-500 hover:bg-blue-500/10
        disabled:cursor-not-allowed disabled:opacity-40
      "
    >
      +
    </button>
  </div>
</div>

{/* CHILDREN */}
<div className="mt-3 flex items-center justify-between rounded-xl border border-slate-700 bg-slate-800/70 p-3">
  <div className="flex items-center gap-3">
    <div className="rounded-lg bg-indigo-500/10 p-2 text-lg">
      👦
    </div>

    <div>
      <p className="text-sm font-medium text-white">
        Children
      </p>
      <p className="text-xs text-slate-500">
        Aged 2–11
      </p>
    </div>
  </div>

  <div className="flex items-center gap-2">
    <button
      type="button"
      disabled={children <= 0}
      onClick={() =>
        setChildren(Math.max(0, children - 1))
      }
      className="
        flex h-8 w-8 items-center justify-center
        rounded-full border border-slate-600
        text-white transition
        hover:border-blue-500 hover:bg-blue-500/10
        disabled:cursor-not-allowed disabled:opacity-40
      "
    >
      −
    </button>

    <span className="w-6 text-center text-sm font-semibold text-white">
      {children}
    </span>

    <button
      type="button"
      disabled={children >= 6}
      onClick={() =>
        setChildren(Math.min(6, children + 1))
      }
      className="
        flex h-8 w-8 items-center justify-center
        rounded-full border border-slate-600
        text-white transition
        hover:border-blue-500 hover:bg-blue-500/10
        disabled:cursor-not-allowed disabled:opacity-40
      "
    >
      +
    </button>
  </div>
</div>

{/* INFANTS */}
<div className="mt-3 flex items-center justify-between rounded-xl border border-slate-700 bg-slate-800/70 p-3">
  <div className="flex items-center gap-3">
    <div className="rounded-lg bg-pink-500/10 p-2 text-lg">
      👶
    </div>

    <div>
      <p className="text-sm font-medium text-white">
        Infants
      </p>
      <p className="text-xs text-slate-500">
        Under 2, on lap
      </p>
    </div>
  </div>

  <div className="flex items-center gap-2">
    <button
      type="button"
      disabled={infants <= 0}
      onClick={() =>
        setInfants(Math.max(0, infants - 1))
      }
      className="
        flex h-8 w-8 items-center justify-center
        rounded-full border border-slate-600
        text-white transition
        hover:border-blue-500 hover:bg-blue-500/10
        disabled:cursor-not-allowed disabled:opacity-40
      "
    >
      −
    </button>

    <span className="w-6 text-center text-sm font-semibold text-white">
      {infants}
    </span>

    <button
      type="button"
      disabled={infants >= 6}
      onClick={() =>
        setInfants(Math.min(6, infants + 1))
      }
      className="
        flex h-8 w-8 items-center justify-center
        rounded-full border border-slate-600
        text-white transition
        hover:border-blue-500 hover:bg-blue-500/10
        disabled:cursor-not-allowed disabled:opacity-40
      "
    >
      +
    </button>
  </div>
</div>

                        <div className="mt-4">
                          <label className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                            <Briefcase size={14} />
                            Cabin Class
                          </label>

                          <select
                            value={cabin}
                            onChange={(e) =>
                              setCabin(e.target.value)
                            }
                            className="
                              h-11
                              w-full
                              rounded-xl
                              border
                              border-slate-700
                              bg-slate-800
                              px-3
                              text-sm
                              font-medium
                              text-white
                              outline-none
                              focus:border-blue-500
                              focus:ring-2
                              focus:ring-blue-500/20
                            "
                          >
                            {CABINS.map((item) => (
                              <option
                                key={item.value}
                                value={item.value}
                              >
                                {item.label}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="mt-4 flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const snap = travellerSnapshot.current;
                              setAdults(snap.adults);
                              setChildren(snap.children);
                              setInfants(snap.infants);
                              setCabin(snap.cabin);
                              setShowTravellerPanel(false);
                            }}
                            className="w-1/3 rounded-xl border border-slate-600 py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-slate-800"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowTravellerPanel(false)}
                            className="w-2/3 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-500"
                          >
                            Done
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* ===================================================
                    SEARCH BUTTON
                ==================================================== */}

                <motion.button
                  whileHover={{ scale: 1.015 }}
                  whileTap={{ scale: 0.985 }}
                  type="submit"
                  disabled={loading}
                  className="
                    flex
                    h-[78px]
                    min-w-[150px]
                    items-center
                    justify-center
                    gap-2
                    rounded-xl
                    bg-gradient-to-r
                    from-blue-600
                    via-indigo-600
                    to-violet-600
                    px-6
                    text-sm
                    font-bold
                    text-white
                    shadow-lg
                    shadow-blue-900/30
                    transition
                    hover:shadow-blue-500/20
                    disabled:cursor-not-allowed
                    disabled:opacity-60
                  "
                >
                  <Search size={19} />

                  <span>
                    {loading
                      ? "Searching..."
                      : "Search Flights"}
                  </span>
                </motion.button>
              </div>

              {/* =====================================================
                  SPECIAL FARES
              ====================================================== */}

              <div className="mt-3 flex flex-col gap-3 px-1 py-2 lg:flex-row lg:items-center">
                <div className="shrink-0">
                  <span className="text-sm font-semibold text-white">
                    Special Fares
                  </span>

                  <span className="ml-1 text-xs text-slate-500">
                    (Optional)
                  </span>
                </div>

                <div className="flex flex-wrap gap-2">
                  {FARES.map((fare) => (
                    <motion.button
                      whileTap={{ scale: 0.96 }}
                      key={fare}
                      type="button"
                      onClick={() =>
                        setSelectedFare(fare)
                      }
                      className={`
                        rounded-full
                        border
                        px-3.5
                        py-1.5
                        text-xs
                        font-medium
                        transition-all
                        ${
                          selectedFare === fare
                            ? "border-blue-500 bg-blue-600 text-white shadow-md shadow-blue-900/30"
                            : "border-slate-700 bg-slate-800/70 text-slate-400 hover:border-slate-500 hover:text-white"
                        }
                      `}
                    >
                      {fare}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* =====================================================
                  TRUST / SERVICE STRIP
              ====================================================== */}

              <div
                className="
                  mt-3
                  flex
                  flex-wrap
                  items-center
                  gap-x-4
                  gap-y-2
                  rounded-xl
                  border
                  border-blue-500/10
                  bg-blue-500/[0.06]
                  px-4
                  py-3
                  text-xs
                  text-slate-400
                "
              >
                <div className="flex items-center gap-2">
                  <ShieldCheck
                    size={15}
                    className="text-emerald-400"
                  />
                  <span className="font-medium text-slate-300">
                    Secure Payments
                  </span>
                </div>

                <span className="hidden text-slate-600 sm:block">
                  •
                </span>

                <div className="flex items-center gap-2">
                  <RotateCcw
                    size={15}
                    className="text-blue-400"
                  />
                  <span>Instant Refunds</span>
                </div>

                <span className="hidden text-slate-600 sm:block">
                  •
                </span>

                <div className="flex items-center gap-2">
                  <Headphones
                    size={15}
                    className="text-violet-400"
                  />
                  <span>Priority Customer Support</span>
                </div>

                <span className="hidden text-slate-600 sm:block">
                  •
                </span>

                <div className="flex items-center gap-2">
                  <Zap
                    size={15}
                    className="text-yellow-400"
                  />
                  <span>Fast Booking</span>
                </div>
              </div>
            </div>

            {/* =======================================================
                ERROR
            ======================================================== */}

            {error && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="
                  mt-4
                  rounded-xl
                  border
                  border-red-500/20
                  bg-red-500/10
                  px-4
                  py-3
                  text-center
                  text-sm
                  font-medium
                  text-red-400
                "
              >
                {error}
              </motion.div>
            )}

            {/* =======================================================
                FEATURES
            ======================================================== */}

            <div className="mt-5 grid grid-cols-1 gap-3 pb-1 md:grid-cols-3">
              {/* Instant Booking */}
              <motion.div
                whileHover={{ y: -3 }}
                className="
                  group
                  rounded-2xl
                  border
                  border-slate-700/70
                  bg-slate-800/40
                  p-4
                  transition-all
                  duration-300
                  hover:border-blue-500/40
                  hover:bg-slate-800/70
                "
              >
                <div className="flex items-center gap-3">
                  <div
                    className="
                      flex
                      h-10
                      w-10
                      shrink-0
                      items-center
                      justify-center
                      rounded-xl
                      bg-yellow-400/10
                    "
                  >
                    <Zap
                      size={19}
                      className="text-yellow-400"
                    />
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Instant Booking
                    </h3>

                    <p className="mt-0.5 text-xs text-slate-500">
                      Book your trip in seconds.
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* AI Powered */}
              <motion.div
                whileHover={{ y: -3 }}
                className="
                  group
                  rounded-2xl
                  border
                  border-slate-700/70
                  bg-slate-800/40
                  p-4
                  transition-all
                  duration-300
                  hover:border-blue-500/40
                  hover:bg-slate-800/70
                "
              >
                <div className="flex items-center gap-3">
                  <div
                    className="
                      flex
                      h-10
                      w-10
                      shrink-0
                      items-center
                      justify-center
                      rounded-xl
                      bg-violet-500/10
                    "
                  >
                    <Bot
                      size={19}
                      className="text-violet-400"
                    />
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      AI Powered
                    </h3>

                    <p className="mt-0.5 text-xs text-slate-500">
                      Smart travel recommendations.
                    </p>
                  </div>
                </div>
              </motion.div>

              {/* Secure Payments */}
              <motion.div
                whileHover={{ y: -3 }}
                className="
                  group
                  rounded-2xl
                  border
                  border-slate-700/70
                  bg-slate-800/40
                  p-4
                  transition-all
                  duration-300
                  hover:border-blue-500/40
                  hover:bg-slate-800/70
                "
              >
                <div className="flex items-center gap-3">
                  <div
                    className="
                      flex
                      h-10
                      w-10
                      shrink-0
                      items-center
                      justify-center
                      rounded-xl
                      bg-emerald-500/10
                    "
                  >
                    <ShieldCheck
                      size={19}
                      className="text-emerald-400"
                    />
                  </div>

                  <div>
                    <h3 className="text-sm 
font-semibold text-white">
                      Secure Payments
                    </h3>


                    <p className="mt-0.5 text-xs text-slate-500">
                      Safe & encrypted transactions.
                    </p>
                  </div>
                </div>
              </motion.div>
            </div>
          </form>
        </motion.div>
      </div>
    </section>
  );
}