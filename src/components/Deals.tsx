"use client";

import Link from "next/link";
import { motion } from "framer-motion";

// Popular routes only: prices change daily, so no fixed fares are shown here.
const DEALS = [
  { from: "Delhi", to: "Dubai" },
  { from: "Mumbai", to: "Bangkok" },
  { from: "Hyderabad", to: "Singapore" },
];

export default function Deals() {
  return (
    <section className="py-16 px-4">
      <div className="container mx-auto">
        <motion.h2
          className="text-3xl font-bold text-center mb-10"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          Popular Routes
        </motion.h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {DEALS.map((deal, i) => (
            <motion.div
              key={deal.from + deal.to}
              className="glass-card p-6 hover:shadow-glow transition-shadow"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              whileHover={{ y: -4 }}
            >
              <p className="text-2xl font-bold text-white mb-2">
                {deal.from} → {deal.to}
              </p>
              <p className="text-white/60 text-sm mb-4">
                Search to see today&apos;s live fares.
              </p>
              <Link href="/dashboard" className="block w-full py-2.5 rounded-xl bg-jetly-accent hover:bg-jetly-accent/90 text-white font-medium text-center">
                Search flights
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
