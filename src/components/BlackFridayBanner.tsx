import { X } from "lucide-react";
import { useState, useEffect } from "react";
import { toZonedTime } from "date-fns-tz";
import { isWithinInterval } from "date-fns";
import { Link } from "react-router-dom";

const BlackFridayBanner = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    // Check if user has dismissed the banner in this session
    const dismissed = sessionStorage.getItem("bf-banner-dismissed");
    if (dismissed) {
      setIsDismissed(true);
      return;
    }

    // Black Friday sale disabled
    setIsVisible(false);
  }, []);

  const handleDismiss = () => {
    setIsDismissed(true);
    sessionStorage.setItem("bf-banner-dismissed", "true");
  };

  if (!isVisible || isDismissed) return null;

  return (
    <div className="relative bg-gradient-to-r from-pink-100 via-peach/30 to-lavender/20 py-4 px-4 shadow-soft animate-fade-in border-b-2 border-pink-200">
      <div className="container mx-auto flex items-center justify-center gap-4 text-center relative">
        <div className="flex-1">
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4">
            <span className="text-xl sm:text-2xl font-serif font-bold bg-gradient-to-r from-pink-500 via-rose-400 to-orange-400 bg-clip-text text-transparent flex items-center gap-2">
              ✨ Black Friday Magic ✨
            </span>
            <div className="flex flex-wrap items-center justify-center gap-2 text-xs sm:text-sm">
              <Link 
                to="/shop?category=spe-pumpkin-patch"
                className="bg-gradient-to-r from-orange-400 to-amber-500 text-white px-3 py-1.5 rounded-full font-semibold shadow-soft hover:scale-105 transition-transform cursor-pointer"
              >
                🎃 25% OFF Pumpkin
              </Link>
              <Link 
                to="/shop?category=blind-box"
                className="bg-gradient-to-r from-yellow-400 to-amber-400 text-white px-3 py-1.5 rounded-full font-semibold shadow-soft hover:scale-105 transition-transform cursor-pointer"
              >
                📦 20% OFF Blind Box
              </Link>
              <Link 
                to="/shop?category=opened"
                className="bg-gradient-to-r from-rose-400 to-pink-500 text-white px-3 py-1.5 rounded-full font-semibold shadow-soft hover:scale-105 transition-transform cursor-pointer"
              >
                🔥 50% OFF Opened
              </Link>
            </div>
          </div>
          <p className="text-sm mt-2 text-gray-600 font-medium">Nov 28 - Dec 1 💕 Limited Time Only!</p>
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

export default BlackFridayBanner;
