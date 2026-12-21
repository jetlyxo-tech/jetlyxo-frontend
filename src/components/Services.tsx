"use client";

import { motion } from "framer-motion";
import { toast } from "sonner";

const SERVICES = [
  { name: "Flights", icon: "✈️", api: "flights" as const },
  { name: "Hotels", icon: "🏨", api: null },
  { name: "Trains", icon: "🚄", api: "trains" as const },
  { name: "Buses", icon: "🚌", api: "buses" as const },
  { name: "Visa", icon: "📋", api: null },
  { name: "Holidays", icon: "🌴", api: null },
];

export type ServiceType = "flights" | "buses" | "trains";

type ServicesSectionProps = {
  activeService?: ServiceType;
  onFlightsClick?: () => void;
  onBusesClick?: () => void;
  onTrainsClick?: () => void;
};

export default function Services({
  activeService = "flights",
  onFlightsClick,
  onBusesClick,
  onTrainsClick,
}: ServicesSectionProps) {
  const handleClick = (api: (typeof SERVICES)[number]["api"]) => {
    if (api === "flights") onFlightsClick?.();
    if (api === "buses") onBusesClick?.();
    if (api === "trains") onTrainsClick?.();
  };

  return (
    <section className="w-full">
      <div className="max-w-4xl mx-auto">
        <div className="grid grid-cols-3 md:grid-cols-6 gap-2.5 sm:gap-3.5">
          {SERVICES.map((service, index) => {
            const isActive = service.api === activeService;
            return (
              <motion.div
                key={service.name}
                className="w-full"
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.04 }}
              >
                <motion.button
                  type="button"
                  onClick={() =>
                    service.api
                      ? handleClick(service.api)
                      : toast.info(`${service.name} is coming soon.`)
                  }
                  aria-disabled={!service.api}
                  whileHover={{ y: -3, scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className={`relative w-full h-[72px] sm:h-20 rounded-2xl glass-card flex flex-col items-center justify-center text-center transition-all ${
                    isActive
                      ? "border-blue-500/80 bg-blue-600/15 shadow-glow"
                      : service.api
                      ? "hover:shadow-glow hover:border-jetly-accent/30"
                      : "opacity-70"
                  }`}
                >
                  {!service.api && (
                    <span className="absolute right-1.5 top-1.5 rounded-full bg-slate-700/80 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-200">
                      Soon
                    </span>
                  )}
                  <span className="text-2xl sm:text-3xl mb-1 sm:mb-1.5">
                    {service.icon}
                  </span>
                  <span className="text-xs sm:text-sm font-semibold text-white">
                    {service.name}
                  </span>
                </motion.button>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
