import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { calculateDiscountedPrice, getProductDiscount, getDiscountLabel } from "@/lib/discounts";
import { Heart } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useState, useEffect } from "react";

interface ProductCardProps {
  id: string;
  name: string;
  price: number;
  image: string[] | string | null;
  category: "original" | "custom" | "opened" | "popmart";
  inStock?: boolean;
  isBestSeller?: boolean;
}

const ProductCard = ({ id, name, price, image, category, inStock = true, isBestSeller = false }: ProductCardProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isFavorited, setIsFavorited] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const imageUrl = Array.isArray(image) ? (image.length > 0 ? image[0] : "") : (image || "");
  const discount = getProductDiscount(id, category);
  const discountLabel = getDiscountLabel(id, category);

  useEffect(() => {
    checkFavoriteStatus();
  }, [user, id]);

  const checkFavoriteStatus = async () => {
    if (!user) {
      setIsFavorited(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('favorites')
        .select('id')
        .eq('user_id', user.id)
        .eq('product_id', id)
        .maybeSingle();

      if (error) throw error;
      setIsFavorited(!!data);
    } catch (error) {
      console.error('Error checking favorite status:', error);
    }
  };

  const toggleFavorite = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!user) {
      toast({
        title: "Login required",
        description: "Please login to add items to favorites",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);

    try {
      if (isFavorited) {
        const { error } = await supabase
          .from('favorites')
          .delete()
          .eq('user_id', user.id)
          .eq('product_id', id);

        if (error) throw error;

        setIsFavorited(false);
        toast({
          title: "Removed from favorites",
          description: `${name} has been removed from your favorites`,
        });
      } else {
        const { error } = await supabase
          .from('favorites')
          .insert({
            user_id: user.id,
            product_id: id,
          });

        if (error) throw error;

        setIsFavorited(true);
        toast({
          title: "Added to favorites",
          description: `${name} has been added to your favorites`,
        });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const displayPrice = calculateDiscountedPrice(price, id, category);
  const hasDiscount = discount > 0;
  
  return (
    <Link to={`/product/${id}`} className="group">
      <div className="bg-card rounded-lg overflow-hidden shadow-card transition-smooth hover:shadow-hover hover:-translate-y-1">
        {/* Image */}
        <div className="aspect-square overflow-hidden bg-secondary relative">
          <img
            src={imageUrl}
            alt={name}
            className={`w-full h-full object-cover transition-smooth group-hover:scale-105 ${!inStock ? 'opacity-60' : ''}`}
          />
          {!inStock && (
            <>
              <div className="absolute inset-0 bg-white/30" />
              <Badge variant="destructive" className="absolute bottom-3 left-3 text-base font-semibold px-4 py-2 z-10">
                Sold Out
              </Badge>
            </>
          )}
          {isBestSeller && (
            <Badge className="absolute top-3 right-3 bg-yellow-500 text-white">
              ⭐ Best Seller
            </Badge>
          )}
          {!isBestSeller && category === "custom" && (
            <Badge className="absolute top-3 right-3 bg-accent text-accent-foreground">
              Custom
            </Badge>
          )}
          {!isBestSeller && category === "opened" && (
            <Badge className="absolute top-3 right-3 bg-primary text-primary-foreground">
              Opened
            </Badge>
          )}
          {!isBestSeller && category === "popmart" && (
            <Badge className="absolute top-3 right-3 bg-purple-600 text-white">
              Pop Mart
            </Badge>
          )}
          {discountLabel && (
            <Badge className="absolute top-3 left-3 bg-green-600 text-white">
              {discountLabel}
            </Badge>
          )}
          <button
            onClick={toggleFavorite}
            disabled={isLoading}
            className="absolute bottom-3 right-3 p-2 rounded-full bg-white/90 hover:bg-white transition-colors shadow-md disabled:opacity-50"
            aria-label={isFavorited ? "Remove from favorites" : "Add to favorites"}
          >
            <Heart
              className={`h-5 w-5 ${
                isFavorited ? "fill-red-500 text-red-500" : "text-gray-600"
              }`}
            />
          </button>
        </div>

        {/* Content */}
        <div className="p-4">
          <h3 className="font-medium mb-2 line-clamp-2 group-hover:text-primary transition-smooth">
            {name}
          </h3>
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              {hasDiscount && (
                <span className="text-sm text-muted-foreground line-through">${price.toFixed(2)}</span>
              )}
              <span className="text-lg font-serif font-semibold">${displayPrice.toFixed(2)}</span>
            </div>
            <Button size="sm" variant="ghost" className="text-primary hover:bg-primary/10">
              View Details
            </Button>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;
