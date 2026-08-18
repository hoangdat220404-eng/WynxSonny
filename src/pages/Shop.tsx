import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Product {
  id: string;
  name: string;
  price: number;
  image: string[] | null;
  category: "original" | "custom" | "opened" | "popmart";
  inStock: boolean;
  isBestSeller: boolean;
}

const Shop = () => {
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get("category") || "all";
  const [activeTab, setActiveTab] = useState(initialCategory);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const { toast } = useToast();

  useEffect(() => {
    loadProducts();
  }, []);

  const loadProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('is_visible', true)
        .order('is_best_seller', { ascending: false })
        .order('name');

      if (error) throw error;

      const formattedProducts = (data || []).map(product => ({
        id: product.id,
        name: product.name,
        price: Number(product.price),
        image: product.image,
        category: product.category as "original" | "custom" | "opened" | "popmart",
        inStock: product.stock_quantity > 0,
        isBestSeller: product.is_best_seller || false
      }));

      setProducts(formattedProducts);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load products. Please refresh the page.",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Sanitize and validate search query
  const sanitizedQuery = searchQuery.trim().toLowerCase().slice(0, 100);

  const filteredProducts = products
    .filter((p) => {
      if (activeTab === "all") return true;
      if (activeTab === "spe-pumpkin-patch") return p.id.startsWith("spe-pumpkin-patch");
      if (activeTab === "blind-box") return p.category === "original" || p.category === "custom";
      return p.category === activeTab;
    })
    .filter((p) => {
      if (!sanitizedQuery) return true;
      return (
        p.name.toLowerCase().includes(sanitizedQuery) ||
        p.category.toLowerCase().includes(sanitizedQuery)
      );
    });

  return (
    <div className="min-h-screen">
      <Header />

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="font-serif text-5xl font-bold mb-4">Shop Collection</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Discover our curated collection of original and custom Sonny Angels
          </p>
        </div>

        {/* Search Bar */}
        <div className="max-w-2xl mx-auto mb-8">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
            <Input
              type="text"
              placeholder="Search products by name or category..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              maxLength={100}
              className="pl-10 pr-10 h-12 text-base"
            />
            {searchQuery && (
              <Button
                variant="ghost"
                size="icon"
                className="absolute right-1 top-1/2 transform -translate-y-1/2 h-8 w-8"
                onClick={() => setSearchQuery("")}
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>
          {searchQuery && (
            <p className="text-sm text-muted-foreground mt-2">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'} found
            </p>
          )}
        </div>

        {/* Category Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-12">
          <TabsList className="grid w-full max-w-3xl mx-auto grid-cols-5">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="original">Original</TabsTrigger>
            <TabsTrigger value="custom">Custom</TabsTrigger>
            <TabsTrigger value="opened">Opened</TabsTrigger>
            <TabsTrigger value="popmart">Pop Mart</TabsTrigger>
          </TabsList>

          <TabsContent value={activeTab} className="mt-8">
            {loading ? (
              <div className="text-center py-16">
                <p className="text-muted-foreground">Loading products...</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {filteredProducts.map((product) => (
                    <ProductCard key={product.id} id={product.id} name={product.name} price={product.price} image={product.image} category={product.category} inStock={product.inStock} isBestSeller={product.isBestSeller} />
                  ))}
                </div>

                {filteredProducts.length === 0 && (
                  <div className="text-center py-16">
                    <Search className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
                    <p className="text-muted-foreground text-lg mb-2">
                      {searchQuery ? 'No products found matching your search' : 'No products found in this category'}
                    </p>
                    {searchQuery && (
                      <Button
                        variant="outline"
                        onClick={() => setSearchQuery("")}
                        className="mt-4"
                      >
                        Clear Search
                      </Button>
                    )}
                  </div>
                )}
              </>
            )}
          </TabsContent>
        </Tabs>
      </main>

      <Footer />
    </div>
  );
};

export default Shop;
