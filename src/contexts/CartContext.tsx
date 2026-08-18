import { createContext, useContext, useState, ReactNode, useEffect } from "react";
import { calculateDiscountedPrice } from "@/lib/discounts";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { formatVariantName } from "@/lib/utils";

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  image: string;
  variant?: string;
  productId?: string;
  variantId?: string;
  freeShipping?: boolean;
  category?: string;
}

interface CartContextType {
  items: CartItem[];
  addToCart: (item: Omit<CartItem, "quantity"> & { quantity?: number }) => void;
  removeFromCart: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getTotalPrice: () => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<CartItem[]>([]);
  const { toast } = useToast();

  useEffect(() => {
    const channel = supabase
      .channel('cart-stock', { config: { private: true } })
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'product_variants' },
        (payload) => {
          const newRow: any = (payload as any).new;
          if (newRow && (newRow.is_available === false || newRow.stock_quantity === 0)) {
            setItems((prev) => {
              const toRemove = prev.filter(i => i.variantId === newRow.id);
              if (toRemove.length > 0) {
                const names = toRemove.map(i => i.variant ? `${i.name} (${formatVariantName(i.variant)})` : i.name);
                const filtered = prev.filter(i => i.variantId !== newRow.id);
                toast({
                  title: "Some items just sold out",
                  description: `${names.join(', ')} removed from your cart!`,
                });
                try { window.dispatchEvent(new CustomEvent('cart:oos-removed', { detail: { names } })); } catch {}
                return filtered;
              }
              return prev;
            });
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'products' },
        (payload) => {
          const newRow: any = (payload as any).new;
          if (newRow && (newRow.is_available === false || newRow.stock_quantity === 0)) {
            setItems((prev) => {
              const toRemove = prev.filter(i => !i.variantId && ((i.productId ?? i.id) === newRow.id));
              if (toRemove.length > 0) {
                const names = toRemove.map(i => i.name);
                const filtered = prev.filter(i => !( !i.variantId && ((i.productId ?? i.id) === newRow.id)));
                toast({
                  title: "Some items just sold out",
                  description: `${names.join(', ')} removed from your cart!`,
                });
                try { window.dispatchEvent(new CustomEvent('cart:oos-removed', { detail: { names } })); } catch {}
                return filtered;
              }
              return prev;
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [toast]);

  const addToCart = (item: Omit<CartItem, "quantity"> & { quantity?: number }) => {
    setItems((prevItems) => {
      const existingItem = prevItems.find(
        (i) => i.id === item.id && i.variant === item.variant
      );

      if (existingItem) {
        return prevItems.map((i) =>
          i.id === item.id && i.variant === item.variant
            ? { ...i, quantity: i.quantity + (item.quantity || 1) }
            : i
        );
      }

      return [...prevItems, { ...item, quantity: item.quantity || 1 }];
    });
  };

  const removeFromCart = (id: string) => {
    setItems((prevItems) => prevItems.filter((item) => item.id !== id));
  };

  const updateQuantity = (id: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(id);
      return;
    }

    setItems((prevItems) =>
      prevItems.map((item) =>
        item.id === id ? { ...item, quantity } : item
      )
    );
  };

  const clearCart = () => {
    setItems([]);
  };

  const getTotalItems = () => {
    return items.reduce((total, item) => total + item.quantity, 0);
  };

  const getTotalPrice = () => {
    return items.reduce((total, item) => {
      // Note: item.price already has discount applied when added to cart
      return total + item.price * item.quantity;
    }, 0);
  };

  return (
    <CartContext.Provider
      value={{
        items,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        getTotalItems,
        getTotalPrice,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (context === undefined) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
