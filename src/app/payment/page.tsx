"use client";

import { getToken } from "@/lib/auth";
import { SESSION_EXPIRED_MESSAGE } from "@/lib/session";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  createOrder,
  getBookingById,
  verifyPayment,
  markPaymentFailed,
} from "@/lib/api";

import { toast } from "sonner";
declare global {
  interface Window {
    Razorpay?: any;
  }
}

/* =========================
   PAYMENT CONTENT
========================= */
function PaymentPageContent() {
  const params = useSearchParams();
  const router = useRouter();

  const bookingId = params.get("bookingId");

  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    if (document.getElementById("razorpay-sdk")) return;
  
    const script = document.createElement("script");
  
    script.id = "razorpay-sdk";
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
  
    document.body.appendChild(script);
  
    return () => {
      script.remove();
    };
  }, []);

  useEffect(() => {
    if (!bookingId) {
      setLoading(false);
      return;
    }
  
    const loadBooking = async () => {
      try {
        const res = await getBookingById(
          Number(bookingId)
        );
  
        setBooking(res ?? null);
      } catch (err) {
        console.error(err);
        setBooking(null);
      } finally {
        setLoading(false);
      }
    };
  
    loadBooking();
  }, [bookingId]);

  /* Finish verifying a payment that was interrupted by an expired session */
  useEffect(() => {
    if (!bookingId || !getToken()) return;

    const key = `pendingPayment:${bookingId}`;
    const saved = sessionStorage.getItem(key);
    if (!saved) return;

    sessionStorage.removeItem(key);
    setProcessing(true);

    verifyPayment(JSON.parse(saved))
      .then(() => {
        toast.success("Payment successful.");
        router.push(`/ticket?bookingId=${bookingId}`);
      })
      .catch((error: any) => {
        // Keep the details so the payment is never lost or charged twice
        sessionStorage.setItem(key, saved);
        toast.error(
          error.message ??
            "We could not confirm your payment. Do not pay again; contact support."
        );
      });
  }, [bookingId, router]);

  /* =========================
     JOURNEY LABEL
  ========================= */
  const journeyLabel = useMemo(() => {
    if (!booking) return "Travel Booking";

    if (booking.flight?.airline) return booking.flight.airline;
    if (booking.bus?.busName) return booking.bus.busName;
    if (booking.train?.trainName) return booking.train.trainName;

    return `${booking.bookingType || "Travel"} Booking`;
  }, [booking]);

  /* =========================
     HANDLE PAYMENT
  ========================= */
  const handlePayment = async () => {
    if (!bookingId || processing) return;

    try {
      setProcessing(true);

      /* Create Razorpay Order */
      const { order } = await createOrder(
        Number(bookingId)
    );
    
    if (!order?.id) {
        throw new Error("Order creation failed");
    }

      if (!window.Razorpay) {
        throw new Error(
          "Payment gateway not loaded. Refresh page."
        );
      }

      const razorpay = new window.Razorpay({
        key:
          process.env
            .NEXT_PUBLIC_RAZORPAY_KEY_ID ,

        amount: order.amount,
        currency: order.currency || "INR",
        order_id: order.id,

        name: "JetlyXO",
        description: `Booking #${bookingId}`,

        prefill: {
          name: booking?.passengerName ?? "Guest User",
          email: booking?.passengerEmail ?? "",
          contact: booking?.passengerPhone ?? "",
        },

        notes: {
          bookingId,
        },

        modal: {
          escape: true,
          backdropclose: false,
          ondismiss: async () => {
        
            try {
              await markPaymentFailed(bookingId);
            } finally {
              setProcessing(false);
            }
        
          }
        },

        theme: {
          color: "#2563eb",
        },

        handler: async (response: any) => {
          const key = `pendingPayment:${bookingId}`;
          const details = { ...response, bookingId: Number(bookingId) };
          sessionStorage.setItem(key, JSON.stringify(details));

          try {
            await verifyPayment(details);
            sessionStorage.removeItem(key);

            toast.success("Payment successful.");

setTimeout(() => {
  router.push(`/ticket?bookingId=${bookingId}`);
}, 800);
          } catch (error: any) {

            console.error(error);

            // Money has been taken: don't mark it failed, verify after sign-in
            if (error.message === SESSION_EXPIRED_MESSAGE) return;

            sessionStorage.removeItem(key);
        
            await markPaymentFailed(
                Number(bookingId)
            );
        
            toast.error(
                error.message ??
                "Payment verification failed."
            );
        
            setProcessing(false);
        }
        },
      });

      razorpay.open();
    } catch (error: any) {
      console.error(error);

      toast.error(
        error?.response?.data?.message ??
        error?.message ??
        "Payment failed."
      );

      setProcessing(false);
    }
  };

  /* =========================
     LOADING
  ========================= */
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
        <div className="text-lg animate-pulse">
          Loading payment...
        </div>
      </div>
    );
  }

  /* =========================
     NOT FOUND
  ========================= */
  if (!bookingId || !booking) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white text-lg">
        Booking not found
      </div>
    );
  }

  /* =========================
     UI
  ========================= */
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 to-slate-900 text-white flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg bg-slate-900 border border-white/10 rounded-2xl p-6 sm:p-8 shadow-2xl">

        {/* Header */}
        <div className="mb-6">
          <p className="text-blue-400 text-sm">
            Secure Checkout
          </p>

          <h1 className="text-2xl sm:text-3xl font-bold mt-1">
            Complete Payment
          </h1>
        </div>
        

        {/* Booking Card */}
        <div className="bg-slate-800 border border-white/10 rounded-xl p-4 space-y-3 text-sm sm:text-base">

          <Row
            label="Booking ID"
            value={booking.id}
          />

          <Row
            label="Journey"
            value={journeyLabel}
          />

          <Row
            label="Passenger"
            value={
              booking.passengerName || "Guest"
            }
          />

          <Row
            label="Status"
            value={booking.status}
          />

          <div className="flex justify-between pt-3 border-t border-white/10 text-lg font-semibold">
            <span>Amount</span>
            <span>
              ₹{booking.totalPrice}
            </span>
          </div>
        </div>

        {/* Buttons */}
        <div className="mt-6 space-y-3">

          <button
            onClick={handlePayment}
            disabled={processing}
            className="w-full bg-blue-600 hover:bg-blue-700 py-3 rounded-xl font-semibold transition disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {processing
              ? "Opening payment..."
              : "Pay with Razorpay"}
          </button>

          <button
            onClick={() =>
              router.push("/my-bookings")
            }
            disabled={processing}
            className="w-full border border-white/15 py-3 rounded-xl hover:bg-white/5 text-white/80"
          >
            Back to bookings
          </button>

        </div>
      </div>
    </div>
  );

}/* =========================
   REUSABLE ROW
========================= */
function Row({
  label,
  value,
}: {
  label: string;
  value: any;
}) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-white/60">
        {label}
      </span>

      <span className="font-medium text-right max-w-[60%] truncate">
        {value}
      </span>
    </div>
  );
}

/* =========================
   MAIN EXPORT
========================= */
export default function PaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-950 text-white">
          Loading payment...
        </div>
      }
    >
      <PaymentPageContent />
    </Suspense>
  );
}