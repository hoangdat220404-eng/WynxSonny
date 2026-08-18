import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import ProductCard from '@/components/ProductCard';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Heart } from 'lucide-react';

interface Product {
  id: string;
  name: string;
  price: number;
  image: string[] | null;
  category: "original" | "custom" | "opened";
  is_available: boolean;
  is_best_seller: boolean;
}

const Favorites = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      navigate('/login');
      return;
    }

    loadFavorites();
  }, [user, navigate]);

  const loadFavorites = async () => {
    if (!user) return;

    try {
      const { data: favorites, error } = await supabase
        .from('favorites')
        .select('product_id')
        .eq('user_id', user.id);

      if (error) throw error;

      if (favorites && favorites.length > 0) {
        const productIds = favorites.map(f => f.product_id);
        
        const { data: productsData, error: productsError } = await supabase
          .from('products')
          .select('*')
          .in('id', productIds)
          .eq('is_visible', true);

        if (productsError) throw productsError;

        const typedProducts = (productsData || []).map(product => ({
          ...product,
          category: product.category as "original" | "custom" | "opened",
          is_best_seller: product.is_best_seller || false
        }));

        setProducts(typedProducts);
      } else {
        setProducts([]);
      }
    } catch (error) {
      console.error('Error loading favorites:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-secondary py-16">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="flex items-center justify-center gap-3 mb-6">
              <Heart className="h-12 w-12 text-primary fill-primary" />
              <h1 className="font-serif text-5xl md:text-6xl font-bold">My Favorites</h1>
            </div>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Your collection of favorite Sonny Angels
            </p>
          </div>
        </section>

        {/* Products Grid */}
        <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
          {loading ? (
            <p className="text-center text-muted-foreground">Loading your favorites...</p>
          ) : products.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  id={product.id}
                  name={product.name}
                  price={product.price}
                  image={product.image}
                  category={product.category}
                  inStock={product.is_available}
                  isBestSeller={product.is_best_seller}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <Heart className="h-24 w-24 text-muted mx-auto mb-4" />
              <h2 className="font-serif text-3xl font-bold mb-4">No Favorites Yet</h2>
              <p className="text-muted-foreground mb-8 max-w-md mx-auto">
                Start adding products to your favorites by clicking the heart icon on any product card.
              </p>
              <a
                href="/shop"
                className="inline-block bg-primary text-primary-foreground px-8 py-3 rounded-full hover:bg-primary/90 transition-colors"
              >
                Browse Products
              </a>
            </div>
          )}
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Favorites;
