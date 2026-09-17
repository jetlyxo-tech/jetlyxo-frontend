"use client";

import { useState } from "react";
import {
  searchI2SpaceBuses,
  selectI2SpaceBus,
  blockI2SpaceBus,
} from "@/lib/api";
import type { Bus } from "@/types/bus";

type TestSeat = {
  id?: string | number;
  status?: string;
  name?: string;
  fare?: number;
  row?: number;
  column?: number;
  x?: number;
  y?: number;
  [key: string]: unknown;
};

type BlockResponse = {
  success?: boolean;
  data?: {
    traceId?: string;
    trips?: Array<{
      status?: string;
      blockingId?: string;
      refNo?: string;
      payType?: string;
    }>;
  };
  [key: string]: unknown;
};

export default function BusTestPage() {
  const [from, setFrom] = useState("Hyderabad");
  const [to, setTo] = useState("Vijayawada");
  const [date, setDate] = useState("2026-09-13");

  const [buses, setBuses] = useState<Bus[]>([]);
  const [selectedBus, setSelectedBus] = useState<Bus | null>(null);

  const [seats, setSeats] = useState<TestSeat[]>([]);
  const [selectedSeat, setSelectedSeat] = useState<string | null>(null);
  const [tripKey, setTripKey] = useState("");

  const [name, setName] = useState("Test Passenger");
  const [age, setAge] = useState("25");
  const [gender, setGender] = useState("MALE");
  const [phone, setPhone] = useState("9999999999");
  const [email, setEmail] = useState("test@example.com");

  const [loading, setLoading] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [blocking, setBlocking] = useState(false);

  const [error, setError] = useState("");
  const [blockResult, setBlockResult] =
    useState<BlockResponse | null>(null);

  const handleSearch = async () => {
    setError("");
    setBlockResult(null);
    setSelectedBus(null);
    setSeats([]);
    setSelectedSeat(null);
    setTripKey("");

    if (!from || !to || !date) {
      setError("From, To and Date are required.");
      return;
    }

    try {
      setLoading(true);

      const results = await searchI2SpaceBuses({
        from,
        to,
        date,
      });

      setBuses(results);
    } catch (err) {
      console.error(err);

      setError(
        err instanceof Error
          ? err.message
          : "Bus search failed."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSelectBus = async (bus: Bus) => {
    setError("");
    setBlockResult(null);
    setSelectedSeat(null);
    setSeats([]);
    setTripKey("");

    const context = bus.providerContext;

    if (!context) {
      setError(
        "Provider context is missing from this bus result."
      );
      return;
    }

    if (
      !context.traceId ||
      !context.busId ||
      context.bpid === undefined ||
      context.bpid === null ||
      context.dpid === undefined ||
      context.dpid === null
    ) {
      setError(
        "Incomplete I2Space provider context. Check the backend search response."
      );
      return;
    }

    try {
      setSelecting(true);
      setSelectedBus(bus);

      console.log("I2Space Select request:", {
        traceId: context.traceId,
        busId: context.busId,
        bpid: context.bpid,
        dpid: context.dpid,
      });

      const result = await selectI2SpaceBus({
        traceId: context.traceId,
        busId: String(context.busId),
        bpid: context.bpid,
        dpid: context.dpid,
        layout: "Horizontal",
      });

      console.log("I2Space Select response:", result);

      const returnedTripKey =
        result?.tripKey ??
        result?.trips?.[0]?.tripKey ??
        result?.trip?.tripKey ??
        "";

      const returnedSeats =
        result?.seats ??
        result?.trip?.seats ??
        result?.trips?.[0]?.seats ??
        [];

      setTripKey(String(returnedTripKey));
      setSeats(Array.isArray(returnedSeats) ? returnedSeats : []);

      if (!returnedTripKey) {
        setError(
          "Select succeeded, but tripKey was not returned."
        );
      }

      if (!Array.isArray(returnedSeats) || !returnedSeats.length) {
        setError(
          "Select succeeded, but no seats were returned."
        );
      }
    } catch (err) {
      console.error(err);

      setError(
        err instanceof Error
          ? err.message
          : "I2Space seat selection failed."
      );
    } finally {
      setSelecting(false);
    }
  };

  const handleBlock = async () => {
    setError("");
    setBlockResult(null);

    if (!selectedBus) {
      setError("Please select a bus first.");
      return;
    }

    if (!selectedSeat) {
      setError("Please select a seat.");
      return;
    }

    if (!tripKey) {
      setError("tripKey is missing.");
      return;
    }

    const context = selectedBus.providerContext;

    if (
      !context?.traceId ||
      context.bpid === undefined ||
      context.bpid === null ||
      context.dpid === undefined ||
      context.dpid === null
    ) {
      setError("I2Space provider context is incomplete.");
      return;
    }

    if (!name || !age || !phone || !email) {
      setError("Please fill all passenger details.");
      return;
    }

    try {
      setBlocking(true);

      const result = await blockI2SpaceBus({
        traceId: context.traceId,
        tripKey,
        bpid: context.bpid,
        dpid: context.dpid,
        email,
        phone,
        pax: [
          {
            name,
            gender,
            age: Number(age),
            seatIds: [selectedSeat],
          },
        ],
      });

      console.log("I2Space Block response:", result);

      setBlockResult(result as BlockResponse);
    } catch (err) {
      console.error(err);

      setError(
        err instanceof Error
          ? err.message
          : "I2Space block failed."
      );
    } finally {
      setBlocking(false);
    }
  };

  const availableSeats = seats.filter(
    (seat) => seat.status === "AFA"
  );

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-10 text-white">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">
            🚌 I2Space Bus Test
          </h1>

          <p className="mt-2 text-white/60">
            Isolated testing page — Search → Select → Seat → Block
          </p>
        </div>

        {/* SEARCH */}
        <section className="rounded-xl border border-white/10 bg-white/5 p-6">
          <h2 className="mb-4 text-xl font-semibold">
            1. Search Buses
          </h2>

          <div className="grid gap-4 md:grid-cols-4">
            <div>
              <label className="mb-1 block text-sm text-white/60">
                From
              </label>

              <input
                value={from}
                onChange={(e) => setFrom(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 outline-none"
                placeholder="Hyderabad"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm text-white/60">
                To
              </label>

              <input
                value={to}
                onChange={(e) => setTo(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 outline-none"
                placeholder="Vijayawada"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm text-white/60">
                Journey Date
              </label>

              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2 outline-none"
              />
            </div>

            <div className="flex items-end">
              <button
                onClick={handleSearch}
                disabled={loading}
                className="w-full rounded-lg bg-blue-600 px-4 py-2 font-semibold hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? "Searching..." : "Search Buses"}
              </button>
            </div>
          </div>
        </section>

        {/* ERROR */}
        {error && (
          <div className="mt-5 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-red-300">
            <strong>Error:</strong> {error}
          </div>
        )}

        {/* SEARCH RESULTS */}
        {buses.length > 0 && (
          <section className="mt-8">
            <h2 className="mb-4 text-xl font-semibold">
              2. Select a Bus
            </h2>

            <div className="space-y-3">
              {buses.map((bus, index) => {
                const context = bus.providerContext;

                return (
                  <div
                    key={`${bus.id}-${index}`}
                    className={`rounded-xl border p-5 ${
                      selectedBus?.id === bus.id
                        ? "border-blue-500 bg-blue-500/10"
                        : "border-white/10 bg-white/5"
                    }`}
                  >
                    <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                      <div>
                        <h3 className="text-lg font-semibold">
                          {bus.busName || "Bus"}
                        </h3>

                        <p className="text-sm text-white/60">
                          {bus.fromCity} → {bus.toCity}
                        </p>

                        <p className="mt-1 text-sm text-white/60">
                          {bus.busType}
                        </p>

                        <p className="mt-1 text-sm text-white/60">
                          {bus.departure} → {bus.arrival}
                        </p>

                        <p className="mt-1 text-sm text-green-400">
                          ₹
                          {typeof bus.price === "number"
                            ? bus.price.toLocaleString("en-IN")
                            : "0"}
                        </p>

                        <p className="mt-1 text-xs text-white/40">
                          Bus ID: {String(bus.id)}
                        </p>

                        <p className="text-xs text-white/40">
                          Trace ID:{" "}
                          {context?.traceId || "MISSING"}
                        </p>
                      </div>

                      <button
                        onClick={() => handleSelectBus(bus)}
                        disabled={selecting}
                        className="rounded-lg bg-green-600 px-5 py-3 font-semibold hover:bg-green-700 disabled:opacity-50"
                      >
                        {selecting &&
                        selectedBus?.id === bus.id
                          ? "Loading Seats..."
                          : "Select Bus"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* SEATS */}
        {selectedBus && (
          <section className="mt-8 rounded-xl border border-white/10 bg-white/5 p-6">
            <h2 className="mb-2 text-xl font-semibold">
              3. Choose Seat
            </h2>

            <p className="mb-5 text-sm text-white/50">
              {selectedBus.busName} —{" "}
              {availableSeats.length} available seats
            </p>

            {seats.length > 0 ? (
              <>
                <div className="grid grid-cols-4 gap-3 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">
                  {seats.map((seat, index) => {
                    const seatId = String(
                      seat.id ?? index + 1
                    );

                    const available =
                      seat.status === "AFA";

                    const selected =
                      selectedSeat === seatId;

                    return (
                      <button
                        key={`${seatId}-${index}`}
                        disabled={!available}
                        onClick={() =>
                          setSelectedSeat(seatId)
                        }
                        className={`rounded-lg border px-3 py-3 text-sm font-semibold transition ${
                          selected
                            ? "border-yellow-400 bg-yellow-500 text-black"
                            : available
                            ? "border-green-500/50 bg-green-500/20 text-green-300 hover:bg-green-500/30"
                            : "cursor-not-allowed border-white/5 bg-white/5 text-white/20"
                        }`}
                      >
                        {seatId}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-5 flex flex-wrap gap-5 text-sm">
                  <span className="text-green-400">
                    ● Available
                  </span>

                  <span className="text-white/30">
                    ● Unavailable
                  </span>

                  <span className="text-yellow-400">
                    ● Selected
                  </span>
                </div>

                {selectedSeat && (
                  <p className="mt-5 font-semibold text-yellow-400">
                    Selected Seat: {selectedSeat}
                  </p>
                )}

                <p className="mt-2 text-xs text-white/40">
                  Trip Key: {tripKey || "MISSING"}
                </p>
              </>
            ) : (
              <p className="text-white/50">
                {selecting
                  ? "Loading live seat map..."
                  : "No seats returned."}
              </p>
            )}
          </section>
        )}

        {/* PASSENGER */}
        {selectedSeat && tripKey && (
          <section className="mt-8 rounded-xl border border-white/10 bg-white/5 p-6">
            <h2 className="mb-5 text-xl font-semibold">
              4. Test Passenger
            </h2>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1 block text-sm text-white/60">
                  Name
                </label>

                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm text-white/60">
                  Age
                </label>

                <input
                  type="number"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm text-white/60">
                  Gender
                </label>

                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-slate-900 px-3 py-2"
                >
                  <option value="MALE">Male</option>
                  <option value="FEMALE">Female</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm text-white/60">
                  Phone
                </label>

                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1 block text-sm text-white/60">
                  Email
                </label>

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2"
                />
              </div>
            </div>

            <button
              onClick={handleBlock}
              disabled={blocking}
              className="mt-6 w-full rounded-lg bg-orange-600 px-5 py-3 font-bold hover:bg-orange-700 disabled:opacity-50"
            >
              {blocking
                ? "Blocking Seat..."
                : `Block Seat ${selectedSeat}`}
            </button>
          </section>
        )}

        {/* BLOCK RESULT */}
        {blockResult && (
          <section className="mt-8 rounded-xl border border-green-500/40 bg-green-500/10 p-6">
            <h2 className="mb-4 text-2xl font-bold text-green-400">
              ✅ I2Space Block Successful
            </h2>

            <div className="space-y-2">
              <p>
                <strong>Status:</strong>{" "}
                {blockResult.data?.trips?.[0]?.status ||
                  "UNKNOWN"}
              </p>

              <p>
                <strong>Blocking ID:</strong>{" "}
                {blockResult.data?.trips?.[0]?.blockingId ||
                  "N/A"}
              </p>

              <p>
                <strong>Reference No:</strong>{" "}
                {blockResult.data?.trips?.[0]?.refNo ||
                  "N/A"}
              </p>

              <p>
                <strong>Payment Type:</strong>{" "}
                {blockResult.data?.trips?.[0]?.payType ||
                  "N/A"}
              </p>
            </div>

            <details className="mt-5">
              <summary className="cursor-pointer text-sm text-white/60">
                Show full response
              </summary>

              <pre className="mt-3 overflow-auto rounded-lg bg-black/40 p-4 text-xs text-white/70">
                {JSON.stringify(blockResult, null, 2)}
              </pre>
            </details>

            <p className="mt-5 rounded-lg bg-black/20 p-3 text-sm text-yellow-300">
              ⚠️ Test completed. Do not proceed to Book/Payment
              from this test page.
            </p>
          </section>
        )}
      </div>
    </main>
  );
}