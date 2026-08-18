import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatVariantName(variantType: string): string {
  const variantNames: Record<string, string> = {
    blind_box: "Blind Box",
    full_sealed_case: "Full Sealed Case",
    full_unsealed_case: "Full Unsealed Case",
    full_package: "Full Package (Free Shipping)",
    ready_to_ship: "Ready to Ship",
    pre_order: "Pre-order",
  };
  return variantNames[variantType] || variantType;
}
