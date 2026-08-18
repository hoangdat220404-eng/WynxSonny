import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Authenticate caller with shared cron secret
    const expectedToken = Deno.env.get('CRON_SECRET_TOKEN');
    const authHeader = req.headers.get('Authorization') || req.headers.get('authorization') || '';
    const providedToken = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!expectedToken || providedToken !== expectedToken) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('Starting unpaid order cancellation job...');

    // Initialize Supabase client with service role key for admin access
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Calculate the cutoff time (24 hours ago)
    const cutoffTime = new Date();
    cutoffTime.setHours(cutoffTime.getHours() - 24);
    const cutoffISO = cutoffTime.toISOString();

    console.log(`Looking for unpaid orders created before: ${cutoffISO}`);

    // Find orders with pending payment that are older than 24 hours
    const { data: unpaidOrders, error: fetchError } = await supabase
      .from('orders')
      .select('id, user_id, total_amount, created_at')
      .eq('payment_status', 'pending')
      .lt('created_at', cutoffISO);

    if (fetchError) {
      console.error('Error fetching unpaid orders:', fetchError);
      throw fetchError;
    }

    console.log(`Found ${unpaidOrders?.length || 0} unpaid orders to cancel`);

    if (!unpaidOrders || unpaidOrders.length === 0) {
      return new Response(
        JSON.stringify({
          success: true,
          message: 'No unpaid orders to cancel',
          cancelledCount: 0,
        }),
        {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          status: 200,
        }
      );
    }

    // Update all unpaid orders to cancelled/failed
    const orderIds = unpaidOrders.map(order => order.id);
    
    const { error: updateError } = await supabase
      .from('orders')
      .update({
        status: 'cancelled',
        payment_status: 'failed',
        updated_at: new Date().toISOString(),
      })
      .in('id', orderIds);

    if (updateError) {
      console.error('Error updating orders:', updateError);
      throw updateError;
    }

    console.log(`Successfully cancelled ${orderIds.length} unpaid orders`);

    // Send notification messages to users about their cancelled orders
    for (const order of unpaidOrders) {
      try {
        await supabase.from('order_messages').insert({
          order_id: order.id,
          user_id: order.user_id,
          message: '⚠️ Your order has been automatically cancelled due to incomplete payment.\n\nYour order was not paid within 24 hours and has been cancelled. The items have been returned to inventory.\n\nIf you would still like to purchase these items, please place a new order. Thank you for understanding! 💕',
          is_admin: true,
        });
      } catch (msgError) {
        console.error(`Failed to send cancellation message for order ${order.id}:`, msgError);
        // Continue processing other orders even if message fails
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Successfully cancelled ${orderIds.length} unpaid orders`,
        cancelledCount: orderIds.length,
        orders: unpaidOrders.map(o => ({
          id: o.id,
          created_at: o.created_at,
          amount: o.total_amount,
        })),
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error in cancel-unpaid-orders function:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Internal server error' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
