import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { CreditCard, Smartphone, Tag, Star, UserRound, LogIn } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { formatVariantName } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

const Checkout = () => {
  const { items, getTotalPrice, clearCart, removeFromCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [paymentMethod, setPaymentMethod] = useState("paypal");
  const [paypalType, setPaypalType] = useState<"friends_family" | "goods_services">("friends_family");
  const [voucherCode, setVoucherCode] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<{
    id: string;
    code: string;
    discount_percentage: number;
    discount_amount?: number;
  } | null>(null);
  const [applyingVoucher, setApplyingVoucher] = useState(false);
  const [availablePoints, setAvailablePoints] = useState(0);
  const [pointsToRedeem, setPointsToRedeem] = useState(0);
  const [profileId, setProfileId] = useState<string | null>(null);
  const [shippingLocation, setShippingLocation] = useState<"us" | "international">("us");
  const [instagramHandle, setInstagramHandle] = useState("");
  const [shippingAddress, setShippingAddress] = useState({
    firstName: "",
    lastName: "",
    address: "",
    city: "",
    state: "",
    zip: "",
    country: shippingLocation === "us" ? "United States" : "",
    email: "",
    phone: ""
  });
  const [paymentSent, setPaymentSent] = useState(false);
  const [currentOrderId, setCurrentOrderId] = useState<string | null>(null);
   const [currentPaymentUrl, setCurrentPaymentUrl] = useState<string | null>(null);
   const [isProcessing, setIsProcessing] = useState(false);
   const [showOutOfStockDialog, setShowOutOfStockDialog] = useState(false);
   const [outOfStockItems, setOutOfStockItems] = useState<string[]>([]);
   const [signingInAsGuest, setSigningInAsGuest] = useState(false);

  const isGuest = !!user?.is_anonymous;
  const isAuthenticatedCustomer = !!user && !user.is_anonymous;

  const continueAsGuest = async () => {
    setSigningInAsGuest(true);
    try {
      const { error } = await supabase.auth.signInAnonymously();
      if (error) throw error;
      toast({
        title: "Continuing as guest",
        description: "You can complete your purchase without an account.",
      });
    } catch (err) {
      console.error("Guest sign-in failed:", err);
      toast({
        title: "Couldn't continue as guest",
        description: "Please try again or create an account.",
        variant: "destructive",
      });
    } finally {
      setSigningInAsGuest(false);
    }
  };

  useEffect(() => {
    if (user && !user.is_anonymous) {
      loadUserPoints();
      loadInstagramHandle();
      loadSavedShippingInfo();
    }
  }, [user]);

  // Show dialog when items are auto-removed due to realtime stock updates
  useEffect(() => {
    const handler = (e: CustomEvent<{ names: string[] }>) => {
      const names = (e as any).detail?.names || [];
      if (names.length > 0) {
        setOutOfStockItems(names);
        setShowOutOfStockDialog(true);
      }
    };
    window.addEventListener('cart:oos-removed', handler as unknown as EventListener);
    return () => {
      window.removeEventListener('cart:oos-removed', handler as unknown as EventListener);
    };
  }, []);

  // Verify cart on mount for any items that already sold out and show the dialog
  useEffect(() => {
    if (items.length > 0) {
      pruneSoldOutFromCart();
    }
  }, []);

  const loadSavedShippingInfo = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("first_name, last_name, default_shipping_address, default_shipping_city, default_shipping_state, default_shipping_zip, default_shipping_country, default_shipping_email, default_shipping_phone")
        .eq("user_id", user.id)
        .single();

      if (error) throw error;
      
      if (data && data.default_shipping_address) {
        setShippingAddress((prev) => ({
          ...prev,
          firstName: data.first_name || prev.firstName,
          lastName: data.last_name || prev.lastName,
          address: data.default_shipping_address || "",
          city: data.default_shipping_city || "",
          state: data.default_shipping_state || "",
          zip: data.default_shipping_zip || "",
          country: data.default_shipping_country || (shippingLocation === "us" ? "United States" : ""),
          email: data.default_shipping_email || "",
          phone: data.default_shipping_phone || ""
        }));
      }
    } catch (error) {
      console.error("Error loading shipping info:", error);
    }
  };

  const loadInstagramHandle = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("instagram_link")
        .eq("user_id", user.id)
        .single();

      if (error) throw error;
      if (data?.instagram_link) {
        // Extract username from Instagram URL if available
        const match = data.instagram_link.match(/instagram\.com\/([^/?]+)/);
        if (match) {
          setInstagramHandle(`@${match[1]}`);
        }
      }
    } catch (error) {
      console.error("Error loading Instagram handle:", error);
    }
  };

  const loadUserPoints = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("points, id")
        .eq("user_id", user.id)
        .single();

      if (error) throw error;
      setAvailablePoints(data.points);
      setProfileId(data.id);
    } catch (error) {
      console.error("Error loading points:", error);
    }
  };

  if (items.length === 0 && !showOutOfStockDialog && outOfStockItems.length === 0 && !paymentSent) {
    navigate("/shop");
    return null;
  }

  const calculateShipping = () => {
    // Check if any item has free shipping
    const hasFreeShippingItem = items.some(item => item.freeShipping);
    if (hasFreeShippingItem) {
      return 0;
    }

    // May 2026 promo: free shipping on orders containing custom products
    const now = new Date();
    const isCustomPromoActive =
      now >= new Date("2026-05-01T00:00:00Z") &&
      now < new Date("2026-06-01T00:00:00Z");
    const hasCustomItem = items.some(item => item.category === "custom");
    if (isCustomPromoActive && hasCustomItem) {
      return 0;
    }

    // Summer 2026 promo: free shipping on orders containing a Sun-Kissed product
    const isSunKissedPromoActive =
      now >= new Date("2026-06-11T00:00:00Z") &&
      now < new Date("2026-09-01T00:00:00Z");
    const hasSunKissedItem = items.some(item => item.name.toLowerCase().includes("sun-kissed"));
    if (isSunKissedPromoActive && hasSunKissedItem) {
      return 0;
    }

    // Stilts Robby promo: free shipping on orders containing Stilts (Long-legged) Robby
    // with 3 or fewer total items
    const totalItemCount = items.reduce((sum, item) => sum + item.quantity, 0);
    const hasStiltsRobby = items.some(item =>
      (item.productId ?? item.id).includes("stilts-(long-legged)-robby") ||
      item.name.toLowerCase().includes("stilts (long-legged) robby")
    );
    if (hasStiltsRobby && totalItemCount <= 3) {
      return 0;
    }

    // International shipping: no fee charged (customer contacts for quote)
    if (shippingLocation === "international") {
      return 0;
    }

    // US shipping calculation
    let totalShipping = 0;

    // Helper to check if item is Pop Mart/Labubu
    const isPopMartItem = (item: typeof items[0]) => 
      item.name.toLowerCase().includes("labubu") || 
      item.category?.toLowerCase() === "popmart";

    // Separate Pop Mart items from Sonny Angels
    const popMartItems = items.filter(isPopMartItem);
    const sonnyAngelItems = items.filter(item => !isPopMartItem(item));

    // Calculate Pop Mart shipping
    if (popMartItems.length > 0) {
      const popMartCases = popMartItems.filter(item => 
        item.variant?.includes("sealed_case") || 
        item.variant?.includes("unsealed_case") ||
        item.variant?.toLowerCase().includes("sealed case") ||
        item.variant?.toLowerCase().includes("unsealed case") ||
        item.variant?.toLowerCase().includes("case")
      );
      const totalPopMartCases = popMartCases.reduce((sum, item) => sum + item.quantity, 0);

      const popMartBlindBoxes = popMartItems.filter(item => 
        item.variant?.includes("blind_box") ||
        item.variant?.toLowerCase().includes("blind box") ||
        (!item.variant?.toLowerCase().includes("case"))
      );
      const totalPopMartBlindBoxes = popMartBlindBoxes.reduce((sum, item) => sum + item.quantity, 0);

      // Pop Mart: $30 per case, $10 per blind box
      totalShipping += totalPopMartCases * 30;
      totalShipping += totalPopMartBlindBoxes * 10;
    }

    // Calculate Sonny Angel shipping
    if (sonnyAngelItems.length > 0) {
      // Count full cases (both sealed and unsealed)
      const caseItems = sonnyAngelItems.filter(item => 
        item.variant?.includes("sealed_case") || 
        item.variant?.includes("unsealed_case") ||
        item.variant?.toLowerCase().includes("sealed case") ||
        item.variant?.toLowerCase().includes("unsealed case")
      );
      const totalCases = caseItems.reduce((sum, item) => sum + item.quantity, 0);

      // Count blind boxes (12 blind boxes = 1 case for shipping)
      const blindBoxItems = sonnyAngelItems.filter(item => 
        item.variant?.includes("blind_box") ||
        item.variant?.toLowerCase().includes("blind box")
      );
      const totalBlindBoxes = blindBoxItems.reduce((sum, item) => sum + item.quantity, 0);
      const blindBoxEquivalentCases = Math.floor(totalBlindBoxes / 12);

      // Count remaining blind boxes (less than 12) and other items
      const remainingBlindBoxes = totalBlindBoxes % 12;
      const otherItems = sonnyAngelItems.filter(item => 
        !item.variant?.includes("sealed_case") && 
        !item.variant?.includes("unsealed_case") &&
        !item.variant?.toLowerCase().includes("sealed case") &&
        !item.variant?.toLowerCase().includes("unsealed case") &&
        !item.variant?.includes("blind_box") &&
        !item.variant?.toLowerCase().includes("blind box")
      );
      const totalOtherItems = otherItems.reduce((sum, item) => sum + item.quantity, 0);

      // Combined equivalent cases from physical cases and blind boxes
      const combinedCases = totalCases + blindBoxEquivalentCases;

      // If there are cases (physical or equivalent), calculate case shipping
      if (combinedCases > 0) {
        totalShipping += combinedCases * 15;
        
        // Add shipping for remaining items if any
        const remainingItems = remainingBlindBoxes + totalOtherItems;
        if (remainingItems > 0) {
          if (remainingItems <= 3) totalShipping += 8;
          else if (remainingItems <= 5) totalShipping += 10;
          else if (remainingItems <= 7) totalShipping += 12;
          else totalShipping += 15;
        }
      } else {
        // No cases - apply shipping rules for small items only
        const totalSmallItems = remainingBlindBoxes + totalOtherItems;
        if (totalSmallItems > 0) {
          if (totalSmallItems <= 3) totalShipping += 8;
          else if (totalSmallItems <= 5) totalShipping += 10;
          else if (totalSmallItems <= 7) totalShipping += 12;
          else totalShipping += 15;
        }
      }
    }

    return totalShipping;
  };

  const shippingCost = calculateShipping();
  const subtotal = getTotalPrice();
  const voucherDiscount = appliedVoucher 
    ? (appliedVoucher.discount_amount 
        ? Math.min(appliedVoucher.discount_amount, subtotal)
        : (subtotal * appliedVoucher.discount_percentage) / 100)
    : 0;
  const pointsDiscount = (pointsToRedeem / 100) * 10;
  
  // Calculate PayPal Goods & Services fee (4.6%)
  const subtotalBeforeFee = subtotal + shippingCost - voucherDiscount - pointsDiscount;
  const paypalFee = paymentMethod === "paypal" && paypalType === "goods_services" 
    ? subtotalBeforeFee * 0.046 
    : 0;
  const grandTotal = subtotalBeforeFee + paypalFee;

  const maxRedeemablePoints = Math.min(
    Math.floor(availablePoints / 100) * 100,
    Math.floor((subtotal + shippingCost - voucherDiscount) / 10) * 100
  );

  const handleApplyVoucher = async () => {
    if (!user || user.is_anonymous) {
      toast({
        title: "Account Required",
        description: "Please login or create an account to use vouchers",
        variant: "destructive",
      });
      return;
    }

    if (!voucherCode.trim()) {
      toast({
        title: "Invalid Voucher",
        description: "Please enter a voucher code",
        variant: "destructive",
      });
      return;
    }

    setApplyingVoucher(true);

    try {
      const currentDate = new Date().toISOString();
      const { data, error } = await supabase
        .from("vouchers")
        .select("*")
        .eq("code", voucherCode.toUpperCase())
        .or(`user_id.eq.${user.id},user_id.is.null`)
        .gte("expires_at", currentDate)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        toast({
          title: "Invalid Voucher",
          description: "This voucher code is not valid or has expired",
          variant: "destructive",
        });
        return;
      }

      // Check minimum spend requirement for this voucher
      const minimumSpend = data.minimum_spend || 0;
      if (subtotal < minimumSpend) {
        toast({
          title: "Minimum Order Required",
          description: `This voucher requires a minimum order of $${minimumSpend}`,
          variant: "destructive",
        });
        return;
      }

      // Check valid_from date
      if (data.valid_from && new Date(data.valid_from) > new Date()) {
        toast({
          title: "Voucher Not Yet Valid",
          description: "This voucher is not available yet",
          variant: "destructive",
        });
        return;
      }

      // Check if user has already used this voucher (check usage count)
      const { data: usageRecords } = await supabase
        .from("voucher_usage")
        .select("id")
        .eq("user_id", user.id)
        .eq("voucher_id", data.id);

      const userUsageCount = usageRecords ? usageRecords.length : 0;
      const usesPerAccount = data.uses_per_account || 1;

      if (userUsageCount >= usesPerAccount) {
        toast({
          title: "Voucher Limit Reached",
          description: `You have already used this voucher ${usesPerAccount} time${usesPerAccount > 1 ? 's' : ''} (maximum allowed per account)`,
          variant: "destructive",
        });
        return;
      }

      // Check usage limit
      if (data.usage_limit !== null && data.used_count >= data.usage_limit) {
        toast({
          title: "Voucher Limit Reached",
          description: "This voucher has reached its usage limit",
          variant: "destructive",
        });
        return;
      }

      setAppliedVoucher({
        id: data.id,
        code: data.code,
        discount_percentage: data.discount_percentage || 0,
        discount_amount: data.discount_amount || undefined,
      });

      const discountText = data.discount_amount 
        ? `$${data.discount_amount} discount applied to your order`
        : `${data.discount_percentage}% discount applied to your order`;

      toast({
        title: "Voucher Applied!",
        description: discountText,
      });
    } catch (error) {
      console.error("Error applying voucher:", error);
      toast({
        title: "Error",
        description: "Failed to apply voucher",
        variant: "destructive",
      });
    } finally {
      setApplyingVoucher(false);
    }
  };

  const handleRemoveVoucher = () => {
    setAppliedVoucher(null);
    setVoucherCode("");
    toast({
      title: "Voucher Removed",
      description: "Discount has been removed from your order",
    });
  };

  const handleRedeemPoints = () => {
    if (pointsToRedeem > availablePoints) {
      toast({
        title: "Insufficient Points",
        description: "You don't have enough points to redeem",
        variant: "destructive",
      });
      return;
    }

    if (pointsToRedeem % 100 !== 0) {
      toast({
        title: "Invalid Amount",
        description: "Points must be redeemed in multiples of 100",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Points Applied!",
      description: `${pointsToRedeem} points redeemed for $${pointsDiscount.toFixed(2)} off`,
    });
  };

  // Fallback: If backend doesn't return explicit outOfStockItems, verify live stock and prune cart
  const pruneSoldOutFromCart = async () => {
    try {
      const removedNames: string[] = [];
      // Check variants first
      const variantIds = items.filter(i => i.variantId).map(i => i.variantId!)
      if (variantIds.length > 0) {
        const { data: variants } = await supabase
          .from('product_variants')
          .select('id, stock_quantity, is_available, product_id');
        if (variants) {
          items.forEach((i) => {
            if (!i.variantId) return;
            const v = variants.find(vr => vr.id === i.variantId);
            if (v && (!v.is_available || v.stock_quantity < i.quantity)) {
              removeFromCart(i.id);
              removedNames.push(i.variant ? `${i.name} (${formatVariantName(i.variant)})` : i.name);
            }
          });
      }
      }
      // Check products without variants
      const productIds = items.filter(i => !i.variantId).map(i => (i.productId ?? i.id));
      if (productIds.length > 0) {
        const { data: products } = await supabase
          .from('products')
          .select('id, stock_quantity, is_available');
        if (products) {
          items.forEach((i) => {
            if (i.variantId) return;
            const p = products.find(pr => pr.id === (i.productId ?? i.id));
            if (p && (!p.is_available || p.stock_quantity < i.quantity)) {
              removeFromCart(i.id);
              removedNames.push(i.name);
            }
          });
        }
      }
      if (removedNames.length > 0) {
        setOutOfStockItems(removedNames);
        setShowOutOfStockDialog(true);
        toast({
          title: "Some items just sold out",
          description: "They've been removed from your cart. You can continue with the remaining items.",
        });
        return true;
      }
    } catch (e) {
      console.warn('Failed to verify and prune sold-out items', e);
    }
    return false;
  };

   const handlePayPalPayment = async () => {
    // Ensure we have a session (log in as anonymous guest if needed)
    let currentUser = user;
    if (!currentUser) {
      const { data, error } = await supabase.auth.signInAnonymously();
      if (error || !data.user) {
        toast({
          title: "Couldn't start checkout",
          description: "Please try again, or log in to your account.",
          variant: "destructive",
        });
        return;
      }
      currentUser = data.user;
    }

     if (isProcessing) return;
      setIsProcessing(true);

      try {
      // Process checkout through edge function for secure server-side validation
      // Validate shipping address
      if (!shippingAddress.firstName || !shippingAddress.lastName) {
        toast({
          title: "Missing Name",
          description: "Please provide your first and last name for shipping",
          variant: "destructive",
        });
        return;
      }

      if (!shippingAddress.address || !shippingAddress.city || !shippingAddress.zip) {
        toast({
          title: "Missing Shipping Information",
          description: "Please fill in all shipping address fields",
          variant: "destructive",
        });
        return;
      }

      if (shippingLocation === "international") {
        if (!shippingAddress.country) {
          toast({
            title: "Missing Country",
            description: "Please specify your country for international shipping",
            variant: "destructive",
          });
          return;
        }
        if (!shippingAddress.email || !shippingAddress.phone) {
          toast({
            title: "Missing Contact Information",
            description: "Please provide your email and phone number for international shipping",
            variant: "destructive",
          });
          return;
        }
      }

      // Guests must provide email + phone so we can contact them about the order
      if (user?.is_anonymous && (!shippingAddress.email || !shippingAddress.phone)) {
        toast({
          title: "Missing Contact Information",
          description: "As a guest, please provide your email and phone number so we can send order updates",
          variant: "destructive",
        });
        return;
      }

      const recipientName = `${shippingAddress.firstName} ${shippingAddress.lastName}`.trim();

      const { data, error } = await supabase.functions.invoke('process-checkout', {
        body: {
          shippingAddress: {
            ...shippingAddress,
            address: `${recipientName}\n${shippingAddress.address}`,
            country: shippingLocation === "us" ? "United States" : shippingAddress.country
          },
          shippingLocation,
          items: items.map(item => {
            const hasVariant = Boolean(item.variant);

            // Prefer explicit productId/variantId when available (new carts)
            let productId = ('productId' in item && item.productId) ? item.productId : item.id;
            let variantId = ('variantId' in item && item.variantId) ? item.variantId : undefined;

            // Backward-compat: derive from composite id "<productId>-<uuid>"
            if (hasVariant && !('productId' in item) && item.id.length > 37) {
              const possibleVariantId = item.id.slice(-36);
              const hyphenBefore = item.id.slice(-37, -36);
              if (hyphenBefore === '-') {
                productId = item.id.slice(0, -37);
                variantId = possibleVariantId;
              }
            }

            return {
              id: item.id,
              productId,
              name: item.name,
              price: item.price,
              quantity: item.quantity,
              variant: item.variant,
              variantId,
            };
          }),
          voucherId: appliedVoucher?.id,
          pointsToRedeem: pointsToRedeem,
          paymentMethod: 'paypal',
        },
      });

       // Handle out-of-stock payload even if no error (defensive)
       if (data && (data as any).outOfStockItems) {
         const outOfStock: Array<{ productId: string; variantId?: string; quantity?: number }> = (data as any).outOfStockItems;
         if (outOfStock.length > 0) {
           const removedNames: string[] = [];
           outOfStock.forEach((oos) => {
             const match = items.find((i) => {
               // Derive IDs for legacy cart entries with composite id "<productId>-<variantUUID>"
               let derivedProductId: string | undefined;
               let derivedVariantId: string | undefined;
               if (i.id.length > 37 && i.id.slice(-37, -36) === '-') {
                 derivedProductId = i.id.slice(0, -37);
                 derivedVariantId = i.id.slice(-36);
               }
               const itemProductId = i.productId ?? derivedProductId ?? i.id;
               const itemVariantId = i.variantId ?? derivedVariantId;
               const matchesProduct = itemProductId === oos.productId;
               const matchesVariant = !oos.variantId || itemVariantId === oos.variantId;
               return matchesProduct && matchesVariant;
             });
             if (match) {
               removeFromCart(match.id);
               const itemName = match.variant ? `${match.name} (${formatVariantName(match.variant)})` : match.name;
               removedNames.push(itemName);
             }
           });
           if (removedNames.length > 0) {
             setOutOfStockItems(removedNames);
             setShowOutOfStockDialog(true);
             toast({
               title: "Some items just sold out",
               description: "They've been removed from your cart. You can continue with the remaining items.",
             });
           } else {
             // If we couldn't match items locally (legacy ids, etc), prune via live stock check
             const pruned = await pruneSoldOutFromCart();
             if (!pruned) {
               // Still show the dialog with a generic list so users are informed immediately
               const fallbackNames = outOfStock.map((o) => o.productId).filter(Boolean) as string[];
               if (fallbackNames.length > 0) {
                 setOutOfStockItems(fallbackNames);
                 setShowOutOfStockDialog(true);
               }
             }
           }
           return;
         }
       }

       if (error) {
         console.error('Checkout error:', error);
         // Try to extract server error details and out-of-stock items from the edge function response
         let serverMessage: string | undefined;
         let outOfStock: Array<{ productId: string; variantId?: string; quantity?: number }> = [];
         try {
           const ctx: any = (error as any)?.context;
           const extractFrom = async (body: any) => {
             if (!body) return;
             if (typeof body === 'string') {
               try {
                 const parsed = JSON.parse(body);
                 serverMessage = parsed.details || parsed.error;
                 if (parsed.outOfStockItems) outOfStock = parsed.outOfStockItems;
               } catch {
                 serverMessage = body;
               }
             } else if (typeof body === 'object') {
               serverMessage = body.details || body.error;
               if (body.outOfStockItems) outOfStock = body.outOfStockItems;
             }
           };

           if (ctx?.error) serverMessage = typeof ctx.error === 'string' ? ctx.error : JSON.stringify(ctx.error);
           if (ctx?.body) await extractFrom(ctx.body);
           else if (ctx?.response) {
             const res = ctx.response;
             if (typeof res?.json === 'function') {
               const json = await res.json().catch(() => null);
               if (json) await extractFrom(json);
             } else if (typeof res?.text === 'function') {
               const text = await res.text().catch(() => '');
               await extractFrom(text);
             }
           }
         } catch (e) {
           console.warn('Failed to parse error context', e);
         }
 
          // Remove sold-out items from cart automatically
           if (outOfStock.length > 0) {
             console.log('Out of stock items detected:', outOfStock);
             console.log('Current cart items:', items);
             const removedNames: string[] = [];
             outOfStock.forEach((oos) => {
             const match = items.find((i) => {
               // Derive IDs for legacy cart entries with composite id "<productId>-<variantUUID>"
               let derivedProductId: string | undefined;
               let derivedVariantId: string | undefined;
               if (i.id.length > 37 && i.id.slice(-37, -36) === '-') {
                 derivedProductId = i.id.slice(0, -37);
                 derivedVariantId = i.id.slice(-36);
               }
               const itemProductId = i.productId ?? derivedProductId ?? i.id;
               const itemVariantId = i.variantId ?? derivedVariantId;
               const matchesProduct = itemProductId === oos.productId;
               const matchesVariant = !oos.variantId || itemVariantId === oos.variantId;
               console.log(`Checking item ${i.name}:`, { itemProductId, oosProductId: oos.productId, matchesProduct, matchesVariant });
               return matchesProduct && matchesVariant;
             });
               if (match) {
                 console.log('Removing item from cart:', match);
                 removeFromCart(match.id);
                 const itemName = match.variant ? `${match.name} (${formatVariantName(match.variant)})` : match.name;
                 removedNames.push(itemName);
               }
             });
             if (removedNames.length > 0) {
               setOutOfStockItems(removedNames);
               setShowOutOfStockDialog(true);
             } else {
               // If nothing matched locally, run live prune and still show dialog to inform the user
               const pruned = await pruneSoldOutFromCart();
               if (!pruned) {
                 const fallbackNames = outOfStock.map((o) => o.productId).filter(Boolean) as string[];
                 if (fallbackNames.length > 0) {
                   setOutOfStockItems(fallbackNames);
                   setShowOutOfStockDialog(true);
                 }
               }
             }
           } else {
             // Fallback: if we couldn't parse the exact items but status indicates conflict, verify live stock and prune
             const status = (error as any)?.context?.response?.status ?? (error as any)?.status;
             if (status === 409) {
               const pruned = await pruneSoldOutFromCart();
               if (pruned) {
                 return;
               }
             }
           }
 
          toast({
            title: "Checkout Failed",
            description: serverMessage || (error as any)?.message || "Failed to process checkout",
            variant: "destructive",
          });
          return;
       }

      if (data.success && data.paymentUrl) {
        // Save shipping info to profile for future use
        await saveShippingInfoToProfile();
        
        // Store order info for confirmation
        setCurrentOrderId(data.orderId);
        setCurrentPaymentUrl(data.paymentUrl);
        setPaymentSent(true);
        
        window.open(data.paymentUrl, "_blank");
        toast({
          title: "Redirecting to PayPal",
          description: "Complete your payment in the new window, then confirm below",
        });
      }
     } catch (error) {
       console.error('Checkout error:', error);
       toast({
         title: "Checkout Failed",
         description: "An unexpected error occurred",
         variant: "destructive",
       });
     } finally {
       setIsProcessing(false);
      }
    };

    const handleContinueAfterOOS = async () => {
      setShowOutOfStockDialog(false);
      if (items.length > 0) {
        // brief delay to ensure cart state updates are applied
        setTimeout(() => {
          handlePayPalPayment();
        }, 50);
      } else {
        toast({
          title: "Cart is empty",
          description: "All items in your cart were just sold out",
          variant: "destructive",
        });
      }
    };
  const saveShippingInfoToProfile = async () => {
    if (!user) return;

    try {
      await supabase
        .from("profiles")
        .update({
          default_shipping_address: shippingAddress.address,
          default_shipping_city: shippingAddress.city,
          default_shipping_state: shippingAddress.state,
          default_shipping_zip: shippingAddress.zip,
          default_shipping_country: shippingAddress.country,
          default_shipping_email: shippingAddress.email,
          default_shipping_phone: shippingAddress.phone,
        })
        .eq("user_id", user.id);
    } catch (error) {
      console.error("Error saving shipping info:", error);
    }
  };

  const handleConfirmPayment = async () => {
    if (!currentOrderId) return;

    try {
      // Update order status to indicate user confirmed payment
      const { error } = await supabase
        .from('orders')
        .update({ 
          payment_status: 'paid',
          status: 'completed'
        })
        .eq('id', currentOrderId);

      if (error) throw error;

      toast({
        title: "Payment Confirmed",
        description: "Thank you! Your order has been confirmed.",
      });

      clearCart();
      navigate('/history');
    } catch (error) {
      console.error('Error confirming payment:', error);
      toast({
        title: "Error",
        description: "Failed to confirm payment. Please contact support.",
        variant: "destructive",
      });
    }
  };

  const handleResendPayment = () => {
    if (currentPaymentUrl) {
      window.open(currentPaymentUrl, "_blank");
      toast({
        title: "Payment Link Reopened",
        description: "Complete your payment in the new window",
      });
    }
  };

  const handleCreditCardPayment = () => {
    toast({
      title: "Coming Soon",
      description: "Credit card payment will be available soon",
    });
  };

  const handleApplePayPayment = () => {
    toast({
      title: "Coming Soon",
      description: "Apple Pay will be available soon",
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (paymentMethod === "paypal") {
      handlePayPalPayment();
    } else if (paymentMethod === "credit") {
      handleCreditCardPayment();
    } else if (paymentMethod === "apple") {
      handleApplePayPayment();
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-background via-background to-accent/5">
      <Header />
      <main className="flex-1 container mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="font-serif text-4xl font-bold mb-4">Checkout</h1>

          {!user && !paymentSent && (
            <Card className="mb-6 border-primary/30 bg-primary/5">
              <CardContent className="py-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                <div className="flex-1 flex items-start gap-3">
                  <UserRound className="h-5 w-5 text-primary mt-0.5 shrink-0" />
                  <div className="text-sm">
                    <p className="font-medium">Have an account?</p>
                    <p className="text-muted-foreground">
                      Log in to earn points, use vouchers, and track orders — or continue as a guest.
                    </p>
                  </div>
                </div>
                <div className="flex gap-2 sm:shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate("/login?redirect=/checkout")}
                  >
                    <LogIn className="h-4 w-4 mr-1" />
                    Log In
                  </Button>
                  <Button
                    size="sm"
                    onClick={continueAsGuest}
                    disabled={signingInAsGuest}
                  >
                    {signingInAsGuest ? "Continuing..." : "Continue as Guest"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {isGuest && !paymentSent && (
            <div className="mb-6 text-sm text-muted-foreground bg-muted/40 border rounded-md px-4 py-3">
              You're checking out as a <span className="font-medium text-foreground">guest</span>.
              Please make sure your email is correct so we can send you order updates.
            </div>
          )}


          
          {paymentSent ? (
            <Card className="max-w-2xl mx-auto">
              <CardHeader>
                <CardTitle className="font-serif text-center">Payment Sent to PayPal</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="text-center space-y-4">
                  <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto">
                    <CreditCard className="h-8 w-8 text-primary" />
                  </div>
                  <p className="text-muted-foreground">
                    Please complete your payment in the PayPal window that was opened.
                    Once you've completed the payment, click the button below to confirm.
                  </p>
                  <div className="pt-4 space-y-3">
                    <Button 
                      onClick={handleConfirmPayment}
                      size="lg"
                      className="w-full"
                    >
                      I've Completed Payment - Confirm Order
                    </Button>
                    <Button 
                      onClick={handleResendPayment}
                      variant="outline"
                      size="lg"
                      className="w-full"
                    >
                      Resend Payment Link
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground pt-4">
                    Having issues? Please contact us for assistance.
                  </p>
                </div>
              </CardContent>
            </Card>
          ) : (
            <div className="grid lg:grid-cols-2 gap-8">
            {/* Order Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="font-serif">Order Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Shipping Location Selection */}
                <div className="space-y-3 pb-4 border-b">
                  <Label className="text-base font-semibold">Shipping Destination</Label>
                  <RadioGroup value={shippingLocation} onValueChange={(value) => setShippingLocation(value as "us" | "international")}>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="us" id="shipping-us" />
                      <Label htmlFor="shipping-us" className="font-normal cursor-pointer">
                        United States
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="international" id="shipping-international" />
                      <Label htmlFor="shipping-international" className="font-normal cursor-pointer">
                        International (Other Countries)
                      </Label>
                    </div>
                  </RadioGroup>
                  
                  {shippingLocation === "international" && (
                    <div className="mt-3 p-4 bg-accent/20 border border-accent rounded-lg">
                      <p className="text-sm font-medium mb-2">📦 International Shipping Notice</p>
                      <p className="text-sm text-muted-foreground mb-2">
                        For international orders, shipping fees are not included in the checkout total. 
                        After placing your order, please contact me on Instagram (@wynx_sonnyangels){' '}
                        to get a shipping quote for your country.
                      </p>
                      <p className="text-sm font-medium text-primary">
                        You will only be charged for the products now. Shipping will be arranged separately.
                      </p>
                    </div>
                  )}
                </div>
                {items.map((item) => (
                  <div key={item.id} className="flex gap-4 pb-4 border-b">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-20 h-20 object-cover rounded-lg"
                    />
                    <div className="flex-1">
                      <h3 className="font-medium">{item.name}</h3>
                      {item.variant && (
                        <p className="text-sm text-muted-foreground">{formatVariantName(item.variant)}</p>
                      )}
                      <p className="text-sm text-muted-foreground">Qty: {item.quantity}</p>
                    </div>
                    <p className="font-semibold">${(item.price * item.quantity).toFixed(2)}</p>
                  </div>
                ))}
                
                <Separator />
                
                <div className="space-y-2">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>${subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Shipping</span>
                    <span>
                      {shippingLocation === "international" ? (
                        <span className="text-sm">Contact for quote</span>
                      ) : shippingCost === 0 && items.some(i => i.category === "custom") && new Date() >= new Date("2026-05-01T00:00:00Z") && new Date() < new Date("2026-06-01T00:00:00Z") && !items.some(i => i.freeShipping) ? (
                        <span className="text-green-600 font-medium">FREE 🎉</span>
                      ) : shippingCost === 0 && items.some(i => i.name.toLowerCase().includes("sun-kissed")) && new Date() >= new Date("2026-06-11T00:00:00Z") && new Date() < new Date("2026-09-01T00:00:00Z") && !items.some(i => i.freeShipping) ? (
                        <span className="text-green-600 font-medium">FREE ☀️</span>
                      ) : (
                        `$${shippingCost.toFixed(2)}`
                      )}
                    </span>
                  </div>
                  {appliedVoucher && (
                    <div className="flex justify-between text-green-600">
                      <span>Voucher Discount ({appliedVoucher.discount_percentage}%)</span>
                      <span>-${voucherDiscount.toFixed(2)}</span>
                    </div>
                  )}
                  {pointsToRedeem > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Points Discount ({pointsToRedeem} pts)</span>
                      <span>-${pointsDiscount.toFixed(2)}</span>
                    </div>
                  )}
                  {paymentMethod === "paypal" && paypalType === "goods_services" && (
                    <div className="flex justify-between text-amber-600">
                      <span>PayPal G&S Fee (4.6%)</span>
                      <span>+${paypalFee.toFixed(2)}</span>
                    </div>
                  )}
                  <Separator />
                  <div className="flex justify-between items-center">
                    <span className="font-serif text-xl font-bold">Total</span>
                    <span className="font-serif text-2xl font-bold text-primary">
                      ${grandTotal.toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Points Redemption Section */}
                {isAuthenticatedCustomer && availablePoints > 0 && (
                  <>
                    <Separator />
                    <div className="space-y-3">
                      <Label className="flex items-center gap-2">
                        <Star className="h-4 w-4" />
                        Redeem Points (100 points = $10 off)
                      </Label>
                      <div className="p-3 bg-accent/10 rounded-lg">
                        <p className="text-sm text-muted-foreground mb-2">
                          Available: <span className="font-bold text-foreground">{availablePoints} points</span>
                        </p>
                        <p className="text-sm text-muted-foreground">
                          Max redeemable: <span className="font-bold text-foreground">{maxRedeemablePoints} points</span> (${(maxRedeemablePoints / 100 * 10).toFixed(2)} off)
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          placeholder="Enter points (e.g. 100, 200)"
                          value={pointsToRedeem || ""}
                          onChange={(e) => setPointsToRedeem(Number(e.target.value))}
                          min="0"
                          max={maxRedeemablePoints}
                          step="100"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleRedeemPoints}
                          disabled={!pointsToRedeem || pointsToRedeem > maxRedeemablePoints}
                        >
                          Redeem
                        </Button>
                      </div>
                      {pointsToRedeem > 0 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setPointsToRedeem(0);
                            toast({
                              title: "Points Removed",
                              description: "Points discount has been removed",
                            });
                          }}
                          className="w-full text-red-600 hover:text-red-700"
                        >
                          Remove Points
                        </Button>
                      )}
                    </div>
                  </>
                )}

                {/* Voucher Code Section — hidden for guest checkout */}
                {isAuthenticatedCustomer && (
                  <>
                    <Separator />
                    <div className="space-y-3">
                      <Label className="flex items-center gap-2">
                        <Tag className="h-4 w-4" />
                        Have a Voucher Code?
                      </Label>
                      {appliedVoucher ? (
                        <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                          <span className="font-mono font-medium text-green-700 flex-1">
                            {appliedVoucher.code}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleRemoveVoucher}
                            className="text-red-600 hover:text-red-700"
                          >
                            Remove
                          </Button>
                        </div>
                      ) : (
                        <div className="flex gap-2">
                          <Input
                            placeholder="Enter voucher code"
                            value={voucherCode}
                            onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                            disabled={applyingVoucher}
                          />
                          <Button
                            type="button"
                            variant="outline"
                            onClick={handleApplyVoucher}
                            disabled={applyingVoucher || !voucherCode.trim()}
                          >
                            {applyingVoucher ? "Applying..." : "Apply"}
                          </Button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* Shipping Address & Payment Method */}
            <Card>
              <CardHeader>
                <CardTitle className="font-serif">Shipping & Payment</CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-6">
                  {/* Shipping Address Form */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-lg">Shipping Address</h3>
                      {shippingAddress.address && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setShippingAddress({
                            firstName: "",
                            lastName: "",
                            address: "",
                            city: "",
                            state: "",
                            zip: "",
                            country: shippingLocation === "us" ? "United States" : "",
                            email: "",
                            phone: ""
                          })}
                        >
                          Clear & Edit
                        </Button>
                      )}
                    </div>
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor="firstName">First Name *</Label>
                          <Input
                            id="firstName"
                            value={shippingAddress.firstName}
                            onChange={(e) => setShippingAddress({ ...shippingAddress, firstName: e.target.value })}
                            placeholder="Jane"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="lastName">Last Name *</Label>
                          <Input
                            id="lastName"
                            value={shippingAddress.lastName}
                            onChange={(e) => setShippingAddress({ ...shippingAddress, lastName: e.target.value })}
                            placeholder="Doe"
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="address">Street Address *</Label>
                        <Input
                          id="address"
                          value={shippingAddress.address}
                          onChange={(e) => setShippingAddress({ ...shippingAddress, address: e.target.value })}
                          placeholder="123 Main Street"
                          required
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor="city">City *</Label>
                          <Input
                            id="city"
                            value={shippingAddress.city}
                            onChange={(e) => setShippingAddress({ ...shippingAddress, city: e.target.value })}
                            placeholder="New York"
                            required
                          />
                        </div>
                        <div>
                          <Label htmlFor="state">State/Province {shippingLocation === "us" ? "*" : ""}</Label>
                          <Input
                            id="state"
                            value={shippingAddress.state}
                            onChange={(e) => setShippingAddress({ ...shippingAddress, state: e.target.value })}
                            placeholder={shippingLocation === "us" ? "NY" : "State/Province"}
                            required={shippingLocation === "us"}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <Label htmlFor="zip">ZIP/Postal Code *</Label>
                          <Input
                            id="zip"
                            value={shippingAddress.zip}
                            onChange={(e) => setShippingAddress({ ...shippingAddress, zip: e.target.value })}
                            placeholder="10001"
                            required
                          />
                        </div>
                        {shippingLocation === "international" && (
                          <div>
                            <Label htmlFor="country">Country *</Label>
                            <Input
                              id="country"
                              value={shippingAddress.country}
                              onChange={(e) => setShippingAddress({ ...shippingAddress, country: e.target.value })}
                              placeholder="Your country"
                              required
                            />
                          </div>
                        )}
                      </div>
                      
                      {(shippingLocation === "international" || isGuest) && (
                        <div className="grid grid-cols-2 gap-3 pt-2">
                          <div>
                            <Label htmlFor="shipping-email">Email *</Label>
                            <Input
                              id="shipping-email"
                              type="email"
                              value={shippingAddress.email}
                              onChange={(e) => setShippingAddress({ ...shippingAddress, email: e.target.value })}
                              placeholder="your@email.com"
                              required
                            />
                          </div>
                          <div>
                            <Label htmlFor="shipping-phone">Phone Number *</Label>
                            <Input
                              id="shipping-phone"
                              type="tel"
                              value={shippingAddress.phone}
                              onChange={(e) => setShippingAddress({ ...shippingAddress, phone: e.target.value })}
                              placeholder="+1 (555) 123-4567"
                              required
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <Separator />

                  {/* Payment Method */}
                  <div className="space-y-4">
                    <h3 className="font-semibold text-lg">Payment Method</h3>
                    <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod}>
                    <div className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-accent/5 transition-smooth cursor-pointer">
                      <RadioGroupItem value="paypal" id="paypal" />
                      <Label htmlFor="paypal" className="flex items-center gap-2 cursor-pointer flex-1">
                        <svg className="h-6 w-6" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M20.067 8.478c.492.88.556 2.014.3 3.327-.74 3.806-3.276 5.12-6.514 5.12h-.5a.805.805 0 00-.794.68l-.04.22-.63 3.993-.032.17a.804.804 0 01-.794.679H7.72a.483.483 0 01-.477-.558L7.418 21h1.518l.95-6.02h1.385c4.678 0 7.75-2.203 8.796-6.502z"/>
                          <path d="M2.379 0h5.994a3.816 3.816 0 013.81 3.81v.01c0 .11-.005.22-.014.328-.34 4.427-3.085 6.194-6.82 6.194H3.38L2.38 17H.5L2.379 0z"/>
                        </svg>
                        <span className="font-medium">PayPal</span>
                      </Label>
                    </div>
                    
                    {paymentMethod === "paypal" && (
                      <div className="ml-6 space-y-3 p-4 border-l-2 border-primary/20">
                        <Label className="text-base font-medium">PayPal Payment Type</Label>
                        <RadioGroup value={paypalType} onValueChange={(value) => setPaypalType(value as "friends_family" | "goods_services")}>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="friends_family" id="friends-family" />
                            <Label htmlFor="friends-family" className="font-normal cursor-pointer">
                              Friends & Family (No Fee)
                            </Label>
                          </div>
                          <div className="flex items-center space-x-2">
                            <RadioGroupItem value="goods_services" id="goods-services" />
                            <Label htmlFor="goods-services" className="font-normal cursor-pointer">
                              Goods & Services
                            </Label>
                          </div>
                        </RadioGroup>
                        
                        {paypalType === "goods_services" && (
                          <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                            <p className="text-sm font-medium text-amber-900">
                              ⚠️ Please note: A 4.6% PayPal fee will be added to your total for Goods & Services payments.
                            </p>
                            <p className="text-sm text-amber-800 mt-1">
                              Fee: ${paypalFee.toFixed(2)}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-accent/5 transition-smooth cursor-pointer opacity-50">
                      <RadioGroupItem value="credit" id="credit" disabled />
                      <Label htmlFor="credit" className="flex items-center gap-2 cursor-pointer flex-1">
                        <CreditCard className="h-6 w-6" />
                        <span className="font-medium">Credit Card</span>
                        <span className="text-xs text-muted-foreground">(Coming Soon)</span>
                      </Label>
                    </div>

                    <div className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-accent/5 transition-smooth cursor-pointer opacity-50">
                      <RadioGroupItem value="apple" id="apple" disabled />
                      <Label htmlFor="apple" className="flex items-center gap-2 cursor-pointer flex-1">
                        <Smartphone className="h-6 w-6" />
                        <span className="font-medium">Apple Pay</span>
                        <span className="text-xs text-muted-foreground">(Coming Soon)</span>
                      </Label>
                    </div>
                  </RadioGroup>

                  {paymentMethod === "paypal" && (
                    <div className="p-4 bg-accent/10 rounded-lg space-y-2">
                      <p className="text-sm text-muted-foreground">
                        You'll be redirected to PayPal to complete your payment securely.
                      </p>
                      <p className="text-sm font-medium text-foreground">
                        💡 PayPal Name: <span className="font-mono">@lynx1402</span>
                      </p>
                      <p className="text-xs text-muted-foreground">
                        If the payment link doesn't work, you can search for this username on PayPal.
                      </p>
                    </div>
                  )}

                   <Button type="submit" size="lg" className="w-full" disabled={isProcessing}>
                     {isProcessing ? "Processing..." : paymentMethod === "paypal" ? "Pay with PayPal" : "Continue to Payment"}
                   </Button>
                  </div>
                </form>
              </CardContent>
            </Card>
          </div>
          )}
        </div>
      </main>
      
      <Dialog open={showOutOfStockDialog} onOpenChange={setShowOutOfStockDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive font-serif text-2xl">Items Just Sold Out</DialogTitle>
            <DialogDescription className="text-base pt-2">
              Sorry! The following items were just purchased by another customer and are no longer available:
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <ul className="space-y-2">
              {outOfStockItems.map((itemName, index) => (
                <li key={index} className="flex items-start gap-2">
                  <span className="text-destructive mt-1">•</span>
                  <span className="font-medium">{itemName}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="text-sm text-muted-foreground">
            These items have been automatically removed from your cart.
          </div>
          <DialogFooter className="mt-4 grid sm:flex gap-2">
            <Button onClick={handleContinueAfterOOS} className="w-full sm:w-auto">Continue with remaining items</Button>
            <Button onClick={() => setShowOutOfStockDialog(false)} variant="outline" className="w-full sm:w-auto">
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <Footer />
    </div>
  );
};

export default Checkout;
