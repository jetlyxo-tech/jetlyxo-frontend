"use client";

import { useRef, useState, useCallback, useEffect } from "react";

import Hero from "@/components/Hero";
import Services from "@/components/Services";
import SearchWidget from "@/components/SearchWidget";
import BusSearchWidget from "@/components/BusSearchWidget";
import FlightResults from "@/components/FlightResults";
import BusResults from "@/components/BusResults";
import TrainResults from "@/components/TrainResults";
import TrendingDestinations from "@/components/TrendingDestinations";
import Deals from "@/components/Deals";
import Features from "@/components/Features";
import Trust from "@/components/Trust";
import FlightAnimation from "@/components/FlightAnimation";
import type { Bus } from "@/types/bus";
import type { Train } from "@/types/train";
import { getToken } from "@/lib/auth";
import { useRouter } from "next/navigation";
import { searchTrains } from "@/lib/api";

export default function Home() {
  const router = useRouter();

  const resultsRef = useRef<HTMLDivElement>(null);
  const [flightResults, setFlightResults] = useState<any[] | null>(null);
  const [activeDepartureDate, setActiveDepartureDate] = useState<string>("");
  const [dateTrigger, setDateTrigger] = useState<{ date: string; seq: number } | null>(null);

  useEffect(() => {
    console.log("flightResults changed:", flightResults);
  }, [flightResults]);

  const [busResults, setBusResults] = useState<Bus[] | null>(null);
  const [trainResults, setTrainResults] = useState<Train[] | null>(null);

  const [showLoginModal, setShowLoginModal] = useState(false);

  const [loadingService, setLoadingService] = useState<
    "flights" | "buses" | "trains" | null
  >(null);

  const [selectedService, setSelectedService] = useState<
    "flights" | "buses" | "trains"
  >("flights");

  const [requestLock, setRequestLock] = useState(false);

  const scrollToResults = useCallback(() => {
    resultsRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  const dedupe = <T extends { id?: string | number }>(data: T[]): T[] => {
    return Array.from(new Map(data.map((i) => [i.id, i])).values());
  };

  const shiftDateByDays = (dateStr: string, days: number) => {
    const base = dateStr ? new Date(`${dateStr}T00:00:00`) : new Date();
    base.setDate(base.getDate() + days);
    return base.toISOString().split("T")[0];
  };

  const formatDisplayDate = (dateStr: string) => {
    if (!dateStr) return "";
    const parsed = new Date(`${dateStr}T00:00:00`);
    return parsed.toLocaleDateString("en-IN", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const todayStr = new Date().toISOString().split("T")[0];

  const handleBusesClick = useCallback(() => {
    setSelectedService("buses");
    setFlightResults(null);
    setBusResults(null);
    setTrainResults(null);
    setLoadingService(null);

    setTimeout(() => {
      document.getElementById("search")?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
  }, []);

  const handleTrainsClick = useCallback(async () => {
    const token = getToken();
    if (!token) {
      localStorage.setItem("redirectAfterLogin", "/");
      router.push("/login");
      return;
    }

    if (requestLock) return;
    setRequestLock(true);

    setFlightResults(null);
    setBusResults(null);
    setLoadingService("trains");

    try {
      const results = await searchTrains({
        from: "BLR",
        to: "MAA",
      });

      const formatted: Train[] = results.map((train: any) => ({
        id: Number(train.id),
        trainNumber: train.trainNumber,
        trainName: train.trainName,
        fromCity: train.fromCity,
        toCity: train.toCity,
        departure: train.departure,
        arrival: train.arrival,
        duration: train.duration ?? "",
        seatsAvailable: train.seatsAvailable ?? train.seats ?? 0,
        price: train.price,
        seats: train.seats,
      }));
      setTrainResults(dedupe(formatted));
    } catch {
      setTrainResults([]);
    } finally {
      scrollToResults();
      setLoadingService(null);
      setRequestLock(false);
    }
  }, [scrollToResults, requestLock, router]);

  return (
    <main className="min-h-screen bg-navy-950 overflow-x-hidden">
      <Hero>
        <Services
          onFlightsClick={() => {
            setSelectedService("flights");
            setFlightResults(null);
            setBusResults(null);
            setTrainResults(null);
            setLoadingService(null);

            setTimeout(() => {
              document.getElementById("search")?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              });
            }, 100);
          }}
          onBusesClick={() => {
            handleBusesClick();
          }}
          onTrainsClick={() => {
            setSelectedService("trains");
            handleTrainsClick();

            setTimeout(() => {
              document.getElementById("search")?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              });
            }, 100);
          }}
        />
      </Hero>

      <div id="search" className="w-full max-w-7xl mx-auto px-3 sm:px-6 py-4 sm:py-6">
        {selectedService === "buses" ? (
          <BusSearchWidget
            onResults={(results) => {
              setBusResults(results);
              setFlightResults(null);
              setTrainResults(null);
            }}
            onScrollToResults={scrollToResults}
          />
        ) : (
          <SearchWidget
            service={selectedService}
            externalDepartureDate={dateTrigger}
            onDepartureDateChange={setActiveDepartureDate}
            onFlightResultsAction={(results) => {
              if (selectedService === "flights") {
                setFlightResults(results);
                setBusResults(null);
                setTrainResults(null);
              }

              if (selectedService === "trains") {
                setTrainResults(results as Train[]);
                setFlightResults(null);
                setBusResults(null);
              }
            }}
            onScrollToResultsAction={scrollToResults}
          />
        )}
      </div>

      <section
        ref={resultsRef}
        className="py-6 sm:py-8 px-3 sm:px-6 max-w-7xl mx-auto"
      >
        {loadingService && (
          <p className="text-center text-jetly-accent py-4">
            Loading {loadingService}...
          </p>
        )}

        {!loadingService && flightResults !== null && activeDepartureDate && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-slate-900/90 px-4 py-2.5 text-sm text-white">
            <button
              type="button"
              disabled={activeDepartureDate <= todayStr}
              onClick={() => {
                const prev = shiftDateByDays(activeDepartureDate, -1);
                setActiveDepartureDate(prev);
                setDateTrigger((t) => ({ date: prev, seq: (t?.seq ?? 0) + 1 }));
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition"
              aria-label="Previous day"
            >
              <span>‹</span>
              <span>Prev day</span>
            </button>

            <span className="font-semibold text-cyan-300">
              {formatDisplayDate(activeDepartureDate)}
            </span>

            <button
              type="button"
              onClick={() => {
                const next = shiftDateByDays(activeDepartureDate, 1);
                setActiveDepartureDate(next);
                setDateTrigger((t) => ({ date: next, seq: (t?.seq ?? 0) + 1 }));
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition"
              aria-label="Next day"
            >
              <span>Next day</span>
              <span>›</span>
            </button>
          </div>
        )}

        {!loadingService && flightResults !== null && (
          <FlightResults
            flights={flightResults}
            departureDate={activeDepartureDate}
          />
        )}

        {!loadingService && busResults !== null && (
          <BusResults buses={busResults} />
        )}

        {!loadingService && trainResults !== null && (
          <TrainResults trains={trainResults} />
        )}
      </section>

      <TrendingDestinations />
      <Deals />
      <Features />
      <Trust />

      {showLoginModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="relative bg-white text-black rounded-xl p-6 w-full max-w-sm mx-4">
            <button
              onClick={() => setShowLoginModal(false)}
              className="absolute top-2 right-3 text-xl"
            >
              ✕
            </button>

            <h2 className="text-lg font-semibold mb-4">Login / Signup</h2>

            <input
              placeholder="+91 Enter Mobile Number"
              className="w-full border p-2 rounded mb-3"
            />

            <button className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg">
              Continue
            </button>

            <p className="text-xs text-gray-500 mt-3">
              By continuing, you agree to Jetly Terms
            </p>
          </div>
        </div>
      )}

      <FlightAnimation />
    </main>
  );
}
