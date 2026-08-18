import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { format } from "date-fns";
import { formatVariantName } from "@/lib/utils";
import { toast } from "sonner";
import { MessageSquare, ExternalLink, Copy } from "lucide-react";
import { OrderChat } from "@/components/OrderChat";

const PAYPAL_USERNAME = "lynx1402";

interface OrderItem {
  id: string;
  product_name: string;
  variant_type: string | null;
  quantity: number;
  price: number;
}

interface Order {
  id: string;
  total_amount: number;
  points_earned: number;
  status: string;
  payment_status: string;
  created_at: string;
  tracking_number: string | null;
  tracking_url: string | null;
  items: OrderItem[];
}

const History = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [chatOrderId, setChatOrderId] = useState<string | null>(null);
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) {
      navigate("/login");
      return;
    }
    loadOrders();
  }, [user, navigate]);

  const loadOrders = async () => {
    if (!user) return;

    setLoading(true);

    // Fetch orders
    const { data: ordersData, error: ordersError } = await supabase
      .from("orders")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });

    if (ordersError) {
      console.error("Error loading orders:", ordersError);
      setLoading(false);
      return;
    }

    // Fetch order items for each order
    const ordersWithItems = await Promise.all(
      (ordersData || []).map(async (order) => {
        const { data: itemsData } = await supabase
          .from("order_items")
          .select("*")
          .eq("order_id", order.id);

        return {
          ...order,
          items: itemsData || [],
        };
      })
    );

    setOrders(ordersWithItems as Order[]);
    setLoading(false);
  };

  const handleCancelOrder = async (orderId: string) => {
    const { error } = await supabase
      .from("orders")
      .update({ status: "cancelled" })
      .eq("id", orderId);

    if (error) {
      toast.error("Failed to cancel order");
      console.error("Error cancelling order:", error);
      return;
    }

    toast.success("Order cancelled successfully");
    loadOrders();
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="container mx-auto px-4 py-12">
          <p className="text-center">Loading your order history...</p>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header />

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="max-w-4xl mx-auto">
          <h1 className="font-serif text-4xl font-bold mb-8">Order History</h1>

          {orders.length === 0 ? (
            <Card className="p-8 text-center">
              <p className="text-muted-foreground mb-4">
                You haven't made any purchases yet.
              </p>
              <a
                href="/shop"
                className="text-primary hover:underline font-medium"
              >
                Start Shopping
              </a>
            </Card>
          ) : (
            <div className="space-y-6">
              {orders.map((order) => (
                <Card key={order.id} className="p-6">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <p className="text-sm text-muted-foreground">
                        Order placed on{" "}
                        {format(new Date(order.created_at), "MMMM d, yyyy")}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Order #{order.id.slice(0, 8)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap justify-end">
                      <Badge variant="secondary">{order.status}</Badge>
                      {order.payment_status === "pending" && order.status !== "cancelled" && (
                        <>
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => {
                              const url = `https://www.paypal.com/paypalme/${PAYPAL_USERNAME}/${Number(order.total_amount).toFixed(2)}`;
                              const win = window.open(url, "_blank", "noopener,noreferrer");
                              if (!win) {
                                toast.error(`Couldn't open PayPal. Send payment manually to @${PAYPAL_USERNAME}`);
                              } else {
                                toast.success("Opening PayPal…");
                              }
                            }}
                          >
                            <ExternalLink className="h-4 w-4 mr-2" />
                            Pay with PayPal
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="destructive" size="sm">
                                Cancel Order
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Cancel Order</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Are you sure you want to cancel this order? This action cannot be undone.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>No, keep order</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleCancelOrder(order.id)}>
                                  Yes, cancel order
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </>
                      )}
                    </div>
                  </div>

                  {order.payment_status === "pending" && order.status !== "cancelled" && (
                    <div className="mb-4 rounded-md border border-primary/30 bg-primary/5 p-3 text-sm space-y-1">
                      <p>
                        <span className="font-medium">Payment pending.</span> Click "Pay with PayPal" above to retry.
                      </p>
                      <p className="text-muted-foreground flex flex-wrap items-center gap-2">
                        If the PayPal link doesn't work, send{" "}
                        <span className="font-mono font-semibold">${Number(order.total_amount).toFixed(2)}</span>{" "}
                        manually to our PayPal:
                        <span className="font-mono font-semibold">@{PAYPAL_USERNAME}</span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(`@${PAYPAL_USERNAME}`);
                            toast.success("PayPal username copied");
                          }}
                          className="inline-flex items-center gap-1 text-primary hover:underline"
                        >
                          <Copy className="h-3 w-3" /> Copy
                        </button>
                      </p>
                    </div>
                  )}

                  <div className="space-y-3 mb-4">
                    {order.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex justify-between items-center py-2 border-b"
                      >
                        <div>
                          <p className="font-medium">{item.product_name}</p>
                          {item.variant_type && (
                            <p className="text-sm text-muted-foreground">
                              {formatVariantName(item.variant_type)}
                            </p>
                          )}
                          <p className="text-sm text-muted-foreground">
                            Quantity: {item.quantity}
                          </p>
                        </div>
                        <p className="font-medium">
                          ${(item.price * item.quantity).toFixed(2)}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="flex justify-between items-center pt-4 border-t">
                    <div>
                      <p className="text-lg font-bold">
                        Total: ${Number(order.total_amount).toFixed(2)}
                      </p>
                      <p className="text-sm text-primary font-medium">
                        🎁 Points Earned: {order.points_earned}
                      </p>
                      {order.tracking_number && (
                        <div className="mt-2">
                          <p className="text-sm font-medium">
                            📦 Tracking Number: {order.tracking_number}
                          </p>
                          {order.tracking_url && (
                            <a
                              href={order.tracking_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-sm text-primary hover:underline"
                            >
                              Track Your Package →
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setChatOrderId(order.id)}
                    >
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Message Support
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      <Footer />

      {/* Order Chat Dialog */}
      <Dialog open={!!chatOrderId} onOpenChange={(open) => !open && setChatOrderId(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Order Support Chat</DialogTitle>
            <DialogDescription>
              Chat with our team about order #{chatOrderId?.slice(0, 8)}
            </DialogDescription>
          </DialogHeader>
          {chatOrderId && user && (
            <OrderChat orderId={chatOrderId} isAdmin={false} userId={user.id} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default History;
