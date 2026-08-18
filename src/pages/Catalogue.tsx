import { useEffect, useState } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Sparkles } from "lucide-react";

interface CustomProduct {
  id: string;
  name: string;
  image: string[] | null;
  description: string | null;
  is_available: boolean;
  stock_quantity: number;
}

const Catalogue = () => {
  const [products, setProducts] = useState<CustomProduct[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const { data, error } = await supabase.rpc("get_custom_catalogue");
      if (!error && data) setProducts(data as unknown as CustomProduct[]);
      setLoading(false);
    };
    load();
  }, []);

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-10">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-10">
            <div className="inline-flex items-center gap-2 mb-3 text-primary">
              <Sparkles className="h-5 w-5" />
              <span className="text-sm font-medium uppercase tracking-wider">Our Creations</span>
              <Sparkles className="h-5 w-5" />
            </div>
            <h1 className="font-serif text-4xl md:text-5xl font-bold mb-3">Custom Catalogue</h1>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              A showcase of every custom piece we've handcrafted. Browse our gallery for inspiration on your next one-of-a-kind creation.
            </p>
          </div>

          {loading ? (
            <div className="text-center py-16 text-muted-foreground">Loading catalogue...</div>
          ) : products.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">No customs to display yet.</div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-6">
              {products.map((p) => {
                const img = Array.isArray(p.image) && p.image.length > 0 ? p.image[0] : "/placeholder.svg";
                const soldOut = !p.is_available || p.stock_quantity <= 0;
                return (
                  <Card key={p.id} className="overflow-hidden group transition-smooth hover:shadow-lg">
                    <div className="aspect-square overflow-hidden bg-muted relative">
                      <img
                        src={img}
                        alt={p.name}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      {soldOut && (
                        <Badge variant="secondary" className="absolute top-2 right-2">
                          Sold
                        </Badge>
                      )}
                    </div>
                    <CardContent className="p-3 md:p-4">
                      <h3 className="font-medium text-sm md:text-base line-clamp-2">{p.name}</h3>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Catalogue;
