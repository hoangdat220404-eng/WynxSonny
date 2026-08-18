import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface CheckoutRequest {
  items: Array<{
    id: string;
    productId: string;
    name: string;
    price: number;
    quantity: number;
    variant?: string;
    variantId?: string;
  }>;
  voucherId?: string;
  pointsToRedeem?: number;
  paymentMethod: string;
  shippingAddress?: {
    address: string;
    city: string;
    state?: string;
    zip: string;
    country: string;
    email?: string;
    phone?: string;
  };
  shippingLocation?: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? '',
      {
        global: {
          headers: { Authorization: req.headers.get('Authorization')! },
        },
      }
    );

    // Create admin client for operations requiring elevated permissions
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    // Get authenticated user
    const { data: { user }, error: authError } = await supabaseClient.auth.getUser();
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Rate limiting: Check recent order creation rate (max 3 orders per minute)
    const oneMinuteAgo = new Date(Date.now() - 60000).toISOString();
    const { data: recentOrders, error: rateLimitError } = await supabaseClient
      .from('orders')
      .select('id')
      .eq('user_id', user.id)
      .gte('created_at', oneMinuteAgo);

    if (rateLimitError) {
      console.error('Rate limit check error:', rateLimitError);
    } else if (recentOrders && recentOrders.length >= 3) {
      console.log('Rate limit exceeded for user:', user.id);
      return new Response(
        JSON.stringify({ error: 'Too many requests. Please wait before creating another order.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const checkoutData: CheckoutRequest = await req.json();

    // Validate input
    if (!checkoutData.items || checkoutData.items.length === 0) {
      return new Response(
        JSON.stringify({ error: 'No items in cart' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Validate stock availability BEFORE creating order
    for (const item of checkoutData.items) {
      let stockCheck;
      // Extra guard: if product has variants, variantId must be provided to avoid falling back to parent stock
      const { count: variantCount } = await supabaseClient
        .from('product_variants')
        .select('id', { count: 'exact', head: true })
        .eq('product_id', item.productId);
      if ((variantCount ?? 0) > 0 && !item.variantId) {
        return new Response(
          JSON.stringify({ error: `Variant selection required for ${item.name}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
      
      if (item.variantId) {
        // Check variant stock
        const { data: variant, error: variantError } = await supabaseClient
          .from('product_variants')
          .select('stock_quantity, is_available, product_id')
          .eq('id', item.variantId)
          .single();

       if (variantError || !variant) {
          return new Response(
            JSON.stringify({ error: `Product variant not found: ${item.name}` }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        if (!variant.is_available || variant.stock_quantity < item.quantity) {
          return new Response(
            JSON.stringify({ 
              error: `Insufficient stock for ${item.name}. Available: ${variant.stock_quantity}, Requested: ${item.quantity}`,
              outOfStockItems: [{ productId: item.productId, variantId: item.variantId, quantity: item.quantity }]
            }),
            { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      } else {
        // Check product stock
        const { data: product, error: productError } = await supabaseClient
          .from('products')
          .select('stock_quantity, is_available')
          .eq('id', item.productId)
          .single();

        if (productError || !product) {
          return new Response(
            JSON.stringify({ error: `Product not found: ${item.name}` }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

         if (!product.is_available || product.stock_quantity < item.quantity) {
          return new Response(
            JSON.stringify({ 
              error: `Insufficient stock for ${item.name}. Available: ${product.stock_quantity}, Requested: ${item.quantity}`,
              outOfStockItems: [{ productId: item.productId, quantity: item.quantity }]
            }),
            { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }
    }

    // Calculate subtotal from items using SERVER-SIDE prices only (never trust client)
    let subtotal = 0;
    for (const item of checkoutData.items) {
      if (!item.quantity || item.quantity < 1) {
        return new Response(
          JSON.stringify({ error: 'Invalid item data' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      let trustedPrice: number | null = null;
      if (item.variantId) {
        const { data: variant } = await supabaseAdmin
          .from('product_variants')
          .select('price')
          .eq('id', item.variantId)
          .single();
        trustedPrice = variant?.price ?? null;
      } else {
        const { data: product } = await supabaseAdmin
          .from('products')
          .select('price')
          .eq('id', item.productId)
          .single();
        trustedPrice = product?.price ?? null;
      }

      if (trustedPrice === null || trustedPrice < 0) {
        return new Response(
          JSON.stringify({ error: `Unable to verify price for ${item.name}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Overwrite client-supplied price with trusted server price for downstream use
      item.price = trustedPrice;
      subtotal += trustedPrice * item.quantity;
    }

    // Calculate shipping (server-side)
    // International orders don't include shipping fee
    let shippingCost = 0;

    // May 2026 promo: free shipping on orders containing custom products
    const nowTs = new Date();
    const customPromoActive =
      nowTs >= new Date("2026-05-01T00:00:00Z") &&
      nowTs < new Date("2026-06-01T00:00:00Z");
    let hasCustomItem = false;
    if (customPromoActive) {
      const productIds = Array.from(new Set(checkoutData.items.map(i => i.productId)));
      const { data: prodCats } = await supabaseAdmin
        .from('products')
        .select('id, category')
        .in('id', productIds);
      hasCustomItem = !!prodCats?.some(p => p.category === 'custom');
    }

    // Summer 2026 promo: free shipping on orders containing a Sun-Kissed product
    // Verify product name from database (never trust client-supplied name)
    const sunKissedPromoActive =
      nowTs >= new Date("2026-06-11T00:00:00Z") &&
      nowTs < new Date("2026-09-01T00:00:00Z");
    let hasSunKissedItem = false;
    if (sunKissedPromoActive) {
      const productIds = Array.from(new Set(checkoutData.items.map(i => i.productId)));
      const { data: prodNames } = await supabaseAdmin
        .from('products')
        .select('id, name')
        .in('id', productIds);
      hasSunKissedItem = !!prodNames?.some(p =>
        typeof p.name === 'string' && p.name.toLowerCase().includes('sun-kissed')
      );
    }

    // Stilts Robby promo: free shipping when order contains Stilts (Long-legged) Robby
    // and has 3 or fewer total items. Product name verified from database.
    const totalItemCount = checkoutData.items.reduce((sum, i) => sum + i.quantity, 0);
    let stiltsRobbyFreeShipping = false;
    if (totalItemCount <= 3) {
      const productIds = Array.from(new Set(checkoutData.items.map(i => i.productId)));
      const { data: stiltsProds } = await supabaseAdmin
        .from('products')
        .select('id, name')
        .in('id', productIds);
      stiltsRobbyFreeShipping = !!stiltsProds?.some(p =>
        typeof p.name === 'string' && p.name.toLowerCase().includes('stilts (long-legged) robby')
      );
    }

    if (checkoutData.shippingLocation !== "international" && !(customPromoActive && hasCustomItem) && !(sunKissedPromoActive && hasSunKissedItem) && !stiltsRobbyFreeShipping) {

      // Helper to check if item is Pop Mart/Labubu
      const isPopMartItem = (item: typeof checkoutData.items[0]) => 
        item.name.toLowerCase().includes("labubu");

      // Separate Pop Mart items from Sonny Angels
      const popMartItems = checkoutData.items.filter(isPopMartItem);
      const sonnyAngelItems = checkoutData.items.filter(item => !isPopMartItem(item));

      // Calculate Pop Mart shipping
      if (popMartItems.length > 0) {
        const popMartCases = popMartItems.filter(item => 
          item.variant?.includes("sealed_case") || 
          item.variant?.includes("unsealed_case") ||
          item.variant?.toLowerCase().includes("case")
        );
        const totalPopMartCases = popMartCases.reduce((sum, item) => sum + item.quantity, 0);

        const popMartBlindBoxes = popMartItems.filter(item => 
          !item.variant?.toLowerCase().includes("case")
        );
        const totalPopMartBlindBoxes = popMartBlindBoxes.reduce((sum, item) => sum + item.quantity, 0);

        // Pop Mart: $30 per case, $10 per blind box
        shippingCost += totalPopMartCases * 30;
        shippingCost += totalPopMartBlindBoxes * 10;
      }

      // Calculate Sonny Angel shipping
      if (sonnyAngelItems.length > 0) {
        // Count full cases (both sealed and unsealed)
        const caseItems = sonnyAngelItems.filter(item => 
          item.variant?.includes("sealed_case") || 
          item.variant?.includes("unsealed_case")
        );
        const totalCases = caseItems.reduce((sum, item) => sum + item.quantity, 0);
        
        // Count blind boxes (12 blind boxes = 1 case for shipping)
        const blindBoxItems = sonnyAngelItems.filter(item => 
          item.variant?.includes("blind_box")
        );
        const totalBlindBoxes = blindBoxItems.reduce((sum, item) => sum + item.quantity, 0);
        const blindBoxEquivalentCases = Math.floor(totalBlindBoxes / 12);

        // Count remaining blind boxes (less than 12) and other items
        const remainingBlindBoxes = totalBlindBoxes % 12;
        const otherItems = sonnyAngelItems.filter(item => 
          !item.variant?.includes("sealed_case") && 
          !item.variant?.includes("unsealed_case") &&
          !item.variant?.includes("blind_box")
        );
        const totalOtherItems = otherItems.reduce((sum, item) => sum + item.quantity, 0);

        // Combined equivalent cases from physical cases and blind boxes
        const combinedCases = totalCases + blindBoxEquivalentCases;

        // If there are cases (physical or equivalent), calculate case shipping
        if (combinedCases > 0) {
          shippingCost += combinedCases * 15;
          
          // Add shipping for remaining items if any
          const remainingItems = remainingBlindBoxes + totalOtherItems;
          if (remainingItems > 0) {
            if (remainingItems <= 3) shippingCost += 8;
            else if (remainingItems <= 5) shippingCost += 10;
            else if (remainingItems <= 7) shippingCost += 12;
            else shippingCost += 15;
          }
        } else {
          // No cases - apply shipping rules for small items only
          const totalSmallItems = remainingBlindBoxes + totalOtherItems;
          if (totalSmallItems > 0) {
            if (totalSmallItems <= 3) shippingCost += 8;
            else if (totalSmallItems <= 5) shippingCost += 10;
            else if (totalSmallItems <= 7) shippingCost += 12;
            else shippingCost += 15;
          }
        }
      }
    }

    let voucherDiscount = 0;
    let appliedVoucher = null;

    // Validate voucher if provided
    if (checkoutData.voucherId) {
      const currentDate = new Date().toISOString();
      const { data: voucher, error: voucherError } = await supabaseClient
        .from('vouchers')
        .select('*')
        .eq('id', checkoutData.voucherId)
        .or(`user_id.eq.${user.id},user_id.is.null`)
        .gte('expires_at', currentDate)
        .single();

      if (voucherError || !voucher) {
        return new Response(
          JSON.stringify({ error: 'Invalid or expired voucher' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check minimum spend requirement for this voucher
      const minimumSpend = voucher.minimum_spend || 0;
      if (subtotal < minimumSpend) {
        return new Response(
          JSON.stringify({ error: `This voucher requires a minimum order of $${minimumSpend}` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check valid_from date if it exists
      if (voucher.valid_from && new Date(voucher.valid_from) > new Date()) {
        return new Response(
          JSON.stringify({ error: 'Voucher is not yet valid' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check if user has already used this voucher (check usage count)
      const { data: usageRecords } = await supabaseClient
        .from('voucher_usage')
        .select('id')
        .eq('user_id', user.id)
        .eq('voucher_id', checkoutData.voucherId);

      const userUsageCount = usageRecords ? usageRecords.length : 0;
      const usesPerAccount = voucher.uses_per_account || 1;

      if (userUsageCount >= usesPerAccount) {
        return new Response(
          JSON.stringify({ error: `You have already used this voucher ${usesPerAccount} time${usesPerAccount > 1 ? 's' : ''} (maximum allowed)` }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Check usage limit if it exists
      if (voucher.usage_limit !== null && voucher.used_count >= voucher.usage_limit) {
        return new Response(
          JSON.stringify({ error: 'Voucher usage limit reached' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Calculate discount based on type (fixed amount or percentage)
      if (voucher.discount_amount && voucher.discount_amount > 0) {
        voucherDiscount = Math.min(voucher.discount_amount, subtotal);
      } else if (voucher.discount_percentage && voucher.discount_percentage > 0) {
        voucherDiscount = (subtotal * voucher.discount_percentage) / 100;
      }
      
      appliedVoucher = voucher;
    }

    // Validate and calculate points discount
    let pointsDiscount = 0;
    let actualPointsRedeemed = 0;
    
    if (checkoutData.pointsToRedeem && checkoutData.pointsToRedeem > 0) {
      // Fetch actual available points from database (never trust client)
      const { data: profile, error: profileError } = await supabaseClient
        .from('profiles')
        .select('points, id')
        .eq('user_id', user.id)
        .single();

      if (profileError || !profile) {
        return new Response(
          JSON.stringify({ error: 'Failed to fetch user points' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Validate points to redeem
      if (checkoutData.pointsToRedeem > profile.points) {
        return new Response(
          JSON.stringify({ error: 'Insufficient points' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (checkoutData.pointsToRedeem % 100 !== 0) {
        return new Response(
          JSON.stringify({ error: 'Points must be in multiples of 100' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const maxRedeemableValue = (subtotal + shippingCost - voucherDiscount) / 10;
      const maxRedeemablePoints = Math.floor(maxRedeemableValue / 10) * 100;

      if (checkoutData.pointsToRedeem > maxRedeemablePoints) {
        return new Response(
          JSON.stringify({ error: 'Points exceed maximum redeemable for this order' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      actualPointsRedeemed = checkoutData.pointsToRedeem;
      pointsDiscount = (actualPointsRedeemed / 100) * 10;
    }

    const totalAmount = subtotal + shippingCost - voucherDiscount - pointsDiscount;

    if (totalAmount < 0) {
      return new Response(
        JSON.stringify({ error: 'Invalid total amount' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Reserve stock BEFORE creating order to prevent duplicate orders
    console.log('Reserving stock (pre-order)');
    const decrementedItems: Array<{ productId: string; variantId?: string; quantity: number }> = [];
    let failedItem: { productId: string; variantId?: string; name: string; quantity: number } | null = null;
    try {
      for (const item of checkoutData.items) {
        let success = false;
        if (item.variantId) {
          const { data, error } = await supabaseAdmin.rpc('decrement_variant_stock', {
            _variant_id: item.variantId,
            _qty: item.quantity,
          });
          if (error) {
            console.error('Variant stock decrement error:', error);
            failedItem = { productId: item.productId, variantId: item.variantId, name: item.name, quantity: item.quantity };
            throw new Error(`Unable to reserve stock for ${item.name}`);
          }
          success = data === true;
          if (!success) {
            failedItem = { productId: item.productId, variantId: item.variantId, name: item.name, quantity: item.quantity };
            throw new Error(`Insufficient stock for ${item.name}. Only limited quantity available or another customer purchased it first.`);
          }
          decrementedItems.push({ productId: item.productId, variantId: item.variantId, quantity: item.quantity });
        } else {
          const { data, error } = await supabaseAdmin.rpc('decrement_product_stock', {
            _product_id: item.productId,
            _qty: item.quantity,
          });
          if (error) {
            console.error('Product stock decrement error:', error);
            failedItem = { productId: item.productId, variantId: undefined, name: item.name, quantity: item.quantity };
            throw new Error(`Unable to reserve stock for ${item.name}`);
          }
          success = data === true;
          if (!success) {
            failedItem = { productId: item.productId, variantId: undefined, name: item.name, quantity: item.quantity };
            throw new Error(`Insufficient stock for ${item.name}. Only limited quantity available or another customer purchased it first.`);
          }
          decrementedItems.push({ productId: item.productId, quantity: item.quantity });
        }
      }
      console.log('Stock reserved successfully');
    } catch (stockError) {
      console.error('Stock reservation error:', stockError);
      // Roll back any partial decrements
      for (const dec of decrementedItems) {
        try {
          if (dec.variantId) {
            await supabaseAdmin.rpc('restore_variant_stock', {
              _variant_id: dec.variantId,
              _qty: dec.quantity,
            });
          } else {
            await supabaseAdmin.rpc('restore_product_stock', {
              _product_id: dec.productId,
              _qty: dec.quantity,
            });
          }
        } catch (restoreErr) {
          console.error('Failed to restore during reservation rollback', dec, restoreErr);
        }
      }

      const outOfStockItems = failedItem ? [{ productId: failedItem.productId, variantId: failedItem.variantId, quantity: failedItem.quantity }] : [];
      return new Response(
        JSON.stringify({
          error: stockError instanceof Error ? stockError.message : 'Failed to reserve stock. Please try again.',
          outOfStockItems,
        }),
        { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create order record
    // Every $100 spent gives 10 points (or 1 point per $10)
    // Points will be awarded automatically when payment_status is 'paid' AND order status is 'completed'
    const pointsEarned = Math.floor(totalAmount / 10);
    
    const { data: order, error: orderError } = await supabaseClient
      .from('orders')
      .insert({
        user_id: user.id,
        total_amount: totalAmount,
        points_earned: pointsEarned,
        status: 'pending',
        payment_status: 'pending',
        stock_deducted: true,
        shipping_address: checkoutData.shippingAddress?.address,
        shipping_city: checkoutData.shippingAddress?.city,
        shipping_state: checkoutData.shippingAddress?.state,
        shipping_zip: checkoutData.shippingAddress?.zip,
        shipping_country: checkoutData.shippingAddress?.country,
        shipping_email: checkoutData.shippingAddress?.email,
        shipping_phone: checkoutData.shippingAddress?.phone,
      })
      .select()
      .single();

    if (orderError || !order) {
      console.error('Error creating order:', orderError);
      return new Response(
        JSON.stringify({ error: 'Failed to create order' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create order items
    const orderItems = checkoutData.items.map(item => ({
      order_id: order.id,
      product_id: item.productId,
      product_name: item.name,
      variant_type: item.variant || null,
      variant_id: item.variantId || null,
      quantity: item.quantity,
      price: item.price,
    }));

    const { error: itemsError } = await supabaseClient
      .from('order_items')
      .insert(orderItems);

    if (itemsError) {
      console.error('Error creating order items:', itemsError);
      // Rollback order
      await supabaseClient.from('orders').delete().eq('id', order.id);
      return new Response(
        JSON.stringify({ error: 'Failed to create order items' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Stock already reserved above; skipping per-order deduction block



    // Update voucher usage count and track per-user usage
    if (appliedVoucher) {
      // Track that this user has used this voucher (admin client – users have no UPDATE on vouchers)
      await supabaseAdmin
        .from('voucher_usage')
        .insert({
          user_id: user.id,
          voucher_id: appliedVoucher.id
        });

      // Update voucher statistics via admin (RLS forbids user writes)
      await supabaseAdmin
        .from('vouchers')
        .update({ 
          used_count: appliedVoucher.used_count + 1,
          is_used: appliedVoucher.user_id !== null && appliedVoucher.usage_limit === 1
        })
        .eq('id', appliedVoucher.id);
    }



    // Deduct redeemed points from profile (earned points will be added when order is completed)
    if (actualPointsRedeemed > 0) {
      const { data: profile } = await supabaseClient
        .from('profiles')
        .select('points, id')
        .eq('user_id', user.id)
        .single();

      if (profile) {
        await supabaseClient
          .from('profiles')
          .update({ points: profile.points - actualPointsRedeemed })
          .eq('id', profile.id);
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        orderId: order.id,
        totalAmount: totalAmount,
        paymentUrl: checkoutData.paymentMethod === 'paypal' 
          ? `https://www.paypal.com/paypalme/lynx1402/${totalAmount.toFixed(2)}`
          : null,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Checkout error:', error);
    console.error('Error details:', error instanceof Error ? error.message : 'Unknown error');
    console.error('Error stack:', error instanceof Error ? error.stack : 'No stack trace');
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
