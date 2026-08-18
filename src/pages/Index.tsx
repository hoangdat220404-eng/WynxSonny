import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, Heart } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import BlackFridayBanner from "@/components/BlackFridayBanner";
import CustomShippingPromoBanner from "@/components/CustomShippingPromoBanner";

import heroImageFallback from "@/assets/hero-sonny-angels.jpg";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { useSiteImages } from "@/hooks/useSiteImages";
interface Product {
  id: string;
  name: string;
  price: number;
  image: string[] | null;
  category: "original" | "custom" | "opened";
  is_available: boolean;
  is_best_seller: boolean;
  stock_quantity: number;
}
const Index = () => {
  const [featuredProducts, setFeaturedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const {
    getImageUrl,
    getAltText
  } = useSiteImages();
  useEffect(() => {
    loadFeaturedProducts();
  }, []);
  const loadFeaturedProducts = async () => {
    try {
      const {
        data,
        error
      } = await supabase.from("products").select("*").eq("is_available", true).eq("is_visible", true).eq("is_best_seller", true).limit(4);
      if (error) throw error;
      const typedProducts = (data || []).map(product => ({
        ...product,
        category: product.category as "original" | "custom" | "opened"
      }));
      setFeaturedProducts(typedProducts);
    } catch (error) {
      console.error("Error loading products:", error);
    } finally {
      setLoading(false);
    }
  };
  return <div className="min-h-screen">
      <Header />
      <BlackFridayBanner />
      <CustomShippingPromoBanner />
      

      <main>
        {/* Hero Section */}
        <section className="relative h-[600px] flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-[#ffd4d4] via-[#ffddd4] to-background">
          </div>

          <div className="relative z-10 text-center px-4 animate-fade-in">
            <div className="inline-flex items-center gap-2 mb-6 px-4 py-2 rounded-full bg-white/90 backdrop-blur-sm">
              <Sparkles className="h-4 w-4 text-gray-600" />
              <span className="text-sm font-medium text-gray-700">New Designs Every Week</span>
            </div>
            <h1 className="font-serif text-5xl md:text-7xl font-bold mb-6 max-w-4xl mx-auto">Give Your Sonny 
a unique touch</h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Discover Original & Custom Sonny Angel Creations
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link to="/shop?category=original">
                <Button size="lg" className="gap-2 shadow-soft hover:shadow-hover">
                  Shop Originals
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Link to="/shop?category=custom">
                <Button size="lg" variant="outline" className="gap-2">
                  Shop Customs
                  <Heart className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Featured Products */}
        <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="text-center mb-12">
            <h2 className="font-serif text-4xl font-bold mb-4">Featured Collection</h2>
            <p className="text-muted-foreground">Handpicked favorites from our collection</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {loading ? <p className="col-span-full text-center text-muted-foreground">Loading products...</p> : featuredProducts.length > 0 ? featuredProducts.map(product => <ProductCard key={product.id} id={product.id} name={product.name} price={product.price} image={product.image} category={product.category} inStock={product.is_available && product.stock_quantity > 0} isBestSeller={product.is_best_seller} />) : <p className="col-span-full text-center text-muted-foreground">No best seller products yet.</p>}
          </div>

          <div className="text-center mt-12">
            <Link to="/shop">
              <Button size="lg" variant="outline">
                View All Products
              </Button>
            </Link>
          </div>
        </section>

        {/* About Preview */}
        <section className="bg-secondary py-16">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto text-center">
              <h2 className="font-serif text-4xl font-bold mb-6">Made with Love</h2>
              <p className="text-muted-foreground mb-8 leading-relaxed">
                Each custom Sonny Angel is carefully hand-painted with love and creativity,
                transforming these tiny angels into one-of-a-kind art pieces. From collectors
                to gift-givers, everyone finds their perfect angel here.
              </p>
              <Link to="/about">
                <Button variant="outline">Learn Our Story</Button>
              </Link>
            </div>
          </div>
        </section>

        {/* Rewards CTA */}
        <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="bg-gradient-dreamy rounded-2xl p-8 md:p-12 text-center shadow-card">
            <Sparkles className="h-12 w-12 mx-auto mb-4 text-primary animate-float" />
            <h2 className="font-serif text-3xl md:text-4xl font-bold mb-4">
              Join Wynx Rewards
            </h2>
            <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
              Earn 10 points for every $100 spent. Redeem points for exclusive discounts
              and early access to new releases.
            </p>
            <Link to="/rewards">
              <Button size="lg" className="shadow-soft">
                Learn More
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>;
};
export default Index;