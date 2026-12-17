"use client";

import { COUNTRIES, DIAL_CODES } from "../../lib/countries";
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { fareQuote } from "@/lib/api";
import { getToken } from "@/lib/auth";
import { toast } from "sonner";

interface SearchableOption {
  value: string;
  label: string;
  searchText: string;
}

function SearchableDropdown({
  options,
  value,
  onChange,
  placeholder = "Search...",
  buttonClassName = "",
  dropdownWidthClass = "w-full",
  renderSelected,
}: {
  options: SearchableOption[];
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  buttonClassName?: string;
  dropdownWidthClass?: string;
  renderSelected?: (selected?: SearchableOption) => React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value),
    [options, value]
  );

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((opt) => opt.searchText.includes(q));
  }, [options, query]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (open) {
      setQuery("");
      setTimeout(() => inputRef.current?.focus(), 10);
    }
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`h-11 px-3 rounded-lg bg-slate-800 border border-slate-700 focus:border-blue-500 focus:outline-none flex items-center justify-between text-left text-white ${buttonClassName}`}
      >
        <span className="truncate">
          {renderSelected
            ? renderSelected(selectedOption)
            : selectedOption?.label || placeholder}
        </span>
        <span className="ml-2 text-slate-400 text-xs">▼</span>
      </button>

      {open && (
        <div
          className={`absolute z-50 mt-1 ${dropdownWidthClass} rounded-xl bg-slate-900 border border-slate-700 shadow-2xl overflow-hidden`}
        >
          <div className="p-2 border-b border-slate-800">
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && filteredOptions.length > 0) {
                  e.preventDefault();
                  onChange(filteredOptions[0].value);
                  setOpen(false);
                } else if (e.key === "Escape") {
                  setOpen(false);
                }
              }}
              placeholder={placeholder}
              className="w-full h-9 px-3 rounded-lg bg-slate-800 border border-slate-700 text-sm text-white placeholder-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-slate-800/50">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-3 text-sm text-slate-400">
                No match found
              </div>
            ) : (
              filteredOptions.map((opt) => (
                <button
                  key={`${opt.value}-${opt.label}`}
                  type="button"
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                  className={`w-full px-3 py-2.5 text-left text-sm hover:bg-slate-800 transition flex items-center justify-between ${
                    opt.value === value
                      ? "bg-blue-600/20 text-blue-300 font-medium"
                      : "text-slate-200"
                  }`}
                >
                  <span className="truncate">{opt.label}</span>
                  {opt.value === value && (
                    <span className="text-blue-400 text-xs ml-2">✓</span>
                  )}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function FlightPassengerPageContent() {
  const router = useRouter();
  const params = useSearchParams();

  const flightId = params.get("flightId") ?? "";
  const searchId = params.get("searchId") ?? "";
  const tId = params.get("tId") ?? "";
  const rawTripType = params.get("tripType") ?? "ONE_WAY";

  const tripType = rawTripType.toUpperCase().replace("-", "_");
  const returnFlightId = params.get("returnFlightId") ?? "";
  const returnTId = params.get("returnTId") ?? "";
  const adults = Number(params.get("adults") ?? "1");
  const children = Number(params.get("children") ?? "0");
  const infants = Number(params.get("infants") ?? "0");

  const airline = params.get("airline") || "Flight";
  const duration = params.get("duration") || "";
  const price = params.get("price") || "0";

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [age, setAge] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneCountryCode, setPhoneCountryCode] = useState("+91");
  const [email, setEmail] = useState("");
  const [title, setTitle] = useState("Ms");
  const [dob, setDob] = useState("");

  const [residence, setResidence] = useState("IN");
  const [pan, setPan] = useState("");
  const [passportNumber, setPassportNumber] = useState("");
  const [passportExpiry, setPassportExpiry] = useState("");
  const [passportCountry, setPassportCountry] = useState("");

  const [loading, setLoading] = useState(false);

  const countryOptions = useMemo<SearchableOption[]>(
    () =>
      COUNTRIES.map((c) => ({
        value: c.code,
        label: c.name,
        searchText: `${c.name} ${c.code}`.toLowerCase(),
      })),
    []
  );

  const passportCountryOptions = useMemo<SearchableOption[]>(
    () =>
      COUNTRIES.map((c) => ({
        value: c.name,
        label: c.name,
        searchText: `${c.name} ${c.code}`.toLowerCase(),
      })),
    []
  );

  const dialCodeOptions = useMemo<SearchableOption[]>(
    () =>
      DIAL_CODES.map((d) => ({
        value: d.dial,
        label: `${d.dial} (${d.label})`,
        searchText: `${d.dial} ${d.dial.replace("+", "")} ${d.label}`.toLowerCase(),
      })),
    []
  );

  const calculateAge = (dateOfBirth: string) => {
    if (!dateOfBirth) return "";

    const today = new Date();
    const birthDate = new Date(dateOfBirth);

    let years = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      years--;
    }

    return Math.max(0, years).toString();
  };

  const todayString = new Date().toISOString().split("T")[0];

  async function handleContinue() {
    try {
      setLoading(true);

      const token = getToken();

      if (!token) {
        toast.warning("Please login first.");
        router.push("/login");
        return;
      }

      if (!firstName.trim()) {
        toast.warning("Please enter your first name.");
        return;
      }

      if (!lastName.trim()) {
        toast.warning("Please enter your last name.");
        return;
      }

      if (!dob) {
        toast.warning("Please select your date of birth.");
        return;
      }

      if (!age) {
        toast.warning("Age could not be calculated.");
        return;
      }

      if (!residence) {
        toast.warning("Please select your country of residence.");
        return;
      }

      const normalizedPan = pan.trim().toUpperCase();

      if (residence === "IN") {
        if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(normalizedPan)) {
          toast.warning("Please enter a valid 10-character PAN number.");
          return;
        }
      }

      const normalizedPassport = passportNumber.trim().toUpperCase();
      const normalizedPassportCountry = passportCountry.trim().toUpperCase();

      if (residence !== "IN") {
        if (!normalizedPassport) {
          toast.warning("Please enter your passport number.");
          return;
        }

        if (!passportExpiry) {
          toast.warning("Please select your passport expiry date.");
          return;
        }

        if (!normalizedPassportCountry) {
          toast.warning("Please select your passport country.");
          return;
        }

        if (passportExpiry < todayString) {
          toast.warning("Passport must be valid on the travel date.");
          return;
        }
      }

      const normalizedPhone = phone.trim();

      if (!/^\d{7,15}$/.test(normalizedPhone)) {
        toast.warning("Please enter a valid phone number.");
        return;
      }

      const normalizedEmail = email.trim().toLowerCase();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        toast.warning("Please enter a valid email address.");
        return;
      }

      const quote = await fareQuote({
        id: flightId,
        searchId,
        tId,
        returnId: tripType === "ROUND_TRIP" ? returnFlightId : "",
        returnTId: tripType === "ROUND_TRIP" ? returnTId : "",
        adt: adults,
        chd: children,
        inf: infants,
      });

      const did =
        quote?.dId ??
        quote?.data?.dId ??
        quote?.data?.data?.dId ??
        quote?.data?.data?.data?.dId ??
        "";

      const isg =
        quote?.data?.isg ??
