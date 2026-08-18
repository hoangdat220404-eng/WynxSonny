import { X } from "lucide-react";
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";

const PROMO_START = new Date("2026-05-01T00:00:00Z");
const PROMO_END = new Date("2026-06-01T00:00:00Z");

const CustomShippingPromoBanner = () => {
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    const dismissed = sessionStorage.getItem("custom-shipping-promo-dismissed");
    if (dismissed) setIsDismissed(true);
  }, []);

  const now = new Date();
  const isActive = now >= PROMO_START && now < PROMO_END;
  if (!isActive || isDismissed) return null;

  const handleDismiss = () => {
    setIsDismissed(true);
    sessionStorage.setItem("custom-shipping-promo-dismissed", "true");
  };

  return (
    <div className="relative bg-gradient-to-r from-lavender/30 via-pink-100 to-peach/30 py-3 px-4 shadow-soft animate-fade-in border-b-2 border-pink-200">
      <div className="container mx-auto flex items-center justify-center gap-4 text-center relative">
        <div className="flex-1 flex flex-col sm:flex-row items-center justify-center gap-2 sm:gap-3">
          <span className="text-lg sm:text-xl font-serif font-bold bg-gradient-to-r from-rose-500 via-pink-500 to-purple-500 bg-clip-text text-transparent">
            🎨 May Custom Promo
          </span>
          <span className="text-sm sm:text-base text-gray-700 font-medium">
            Free shipping on every order with a custom product!
          </span>
          <Link
            to="/shop?category=custom"
            className="bg-gradient-to-r from-pink-500 to-rose-500 text-white px-3 py-1.5 rounded-full text-xs sm:text-sm font-semibold shadow-soft hover:scale-105 transition-transform"
          >
            Shop Custom →
          </Link>
        </div>
        <button
          onClick={handleDismiss}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 hover:bg-pink-200/50 rounded-full transition-colors"
          aria-label="Dismiss banner"
        >
          <X className="h-4 w-4 text-gray-600" />
        </button>
      </div>
    </div>
  );
};

export default CustomShippingPromoBanner;
