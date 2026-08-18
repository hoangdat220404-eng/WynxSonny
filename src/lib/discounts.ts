/**
 * Discount utilities for seasonal promotions
 */

import { toZonedTime } from "date-fns-tz";
import { isWithinInterval } from "date-fns";

/**
 * Checks if a product is part of the Pumpkin Patch series
 */
export const isPumpkinPatchProduct = (productId: string): boolean => {
  return productId === 'spe-pumpkin-patch';
};

/**
 * Checks if current date is within Black Friday sale period (Nov 26 - Dec 1, Eastern Time)
 */
export const isBlackFridaySale = (): boolean => {
  // Black Friday sale disabled
  return false;
};

/**
 * Checks if current date is in October or November (legacy discount check)
 */
export const isNovember = (): boolean => {
  const now = new Date();
  return now.getMonth() === 9 || now.getMonth() === 10; // 9 = October, 10 = November
};

/**
 * Gets the discount percentage for a product during Black Friday
 * Returns discount as decimal (e.g., 0.25 for 25%)
 */
export const getProductDiscount = (productId: string, category?: string): number => {
  // 50% off all opened category products (ongoing sale)
  if (category === "opened") {
    return 0.50;
  }
  
  // Black Friday Sale (Nov 26 - Dec 1)
  if (isBlackFridaySale()) {
    // 25% off for Pumpkin Patch (any category)
    if (isPumpkinPatchProduct(productId)) {
      return 0.25;
    }
    
    // Category-based discounts for non-Pumpkin Patch items
    if (category === "original") {
      return 0.20; // 20% off blind boxes (originals)
    }
  }
  
  // Legacy: 10% off Pumpkin Patch in October/November
  if (isPumpkinPatchProduct(productId) && isNovember()) {
    return 0.10;
  }
  
  return 0;
};

/**
 * Calculates the discounted price
 */
export const calculateDiscountedPrice = (originalPrice: number, productId: string, category?: string): number => {
  const discount = getProductDiscount(productId, category);
  return originalPrice * (1 - discount);
};

/**
 * Formats discount information for display
 */
export const getDiscountLabel = (productId: string, category?: string): string | null => {
  // 50% off opened category takes priority
  if (category === "opened") {
    return "🔥 50% OFF SALE";
  }
  
  if (isBlackFridaySale()) {
    if (isPumpkinPatchProduct(productId)) {
      return "🎉 25% Black Friday";
    }
    if (category === "original") {
      return "🎉 20% Black Friday";
    }
  }
  
  if (isPumpkinPatchProduct(productId) && isNovember()) {
    return "10% November Special";
  }
  
  return null;
};
