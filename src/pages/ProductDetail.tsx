import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { ShoppingCart, ArrowLeft, Heart, ChevronLeft, ChevronRight } from "lucide-react";
import { useCart } from "@/contexts/CartContext";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import ProductCard from "@/components/ProductCard";
import { supabase } from "@/integrations/supabase/client";
import { formatVariantName } from "@/lib/utils";
import { calculateDiscountedPrice, getProductDiscount, getDiscountLabel } from "@/lib/discounts";

interface Product {
  id: string;
  name: string;
  price: number;
  image: string[] | null;
  category: "original" | "custom" | "opened" | "popmart";
  description: string | null;
  stock_quantity: number;
  is_available: boolean;
}

interface ProductVariant {
  id: string;
  variant_type: string;
  variant_name?: string | null;
  price: number;
  stock_quantity: number;
  is_available: boolean;
  image?: string | null;
}


const ProductDetail = () => {
  const { id } = useParams();
  const [quantity, setQuantity] = useState(1);
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [selectedAvailability, setSelectedAvailability] = useState<string>("");
  const [selectedDesign, setSelectedDesign] = useState<string>("");
  const [product, setProduct] = useState<Product | null>(null);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [loading, setLoading] = useState(true);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const { addToCart, items } = useCart();
  const { toast } = useToast();

  useEffect(() => {
    loadProduct();
  }, [id]);

  const loadProduct = async () => {
    if (!id) return;
    
    setLoading(true);
    
    // Fetch product
    const { data: productData, error: productError } = await supabase
      .from("products")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (productError) {
      console.error("Error loading product:", productError);
      setLoading(false);
      return;
    }

    if (!productData) {
      setLoading(false);
      return;
    }

    setProduct(productData as Product);
    console.log('Product loaded:', productData.name, 'Category:', productData.category);

    // Fetch variants for products with variants (original, custom, opened, and popmart)
    if (productData.category === "original" || productData.category === "custom" || productData.category === "opened" || productData.category === "popmart") {
      console.log('Fetching variants for category:', productData.category);
      const { data: variantsData } = await supabase
        .from("product_variants")
        .select("*")
        .eq("product_id", id)
        .order("price");

      if (variantsData && variantsData.length > 0) {
        console.log('Variants loaded:', variantsData.length, 'variants for', productData.category);
        setVariants(variantsData as ProductVariant[]);
        
        // For custom products, set default selections
        if (productData.category === "custom") {
          const availabilityVariant = variantsData.find(v => v.variant_type === 'ready_to_ship' || v.variant_type === 'pre_order');
          // Design variants are anything that's not an availability type
          const designVariants = variantsData.filter(v => 
            v.variant_type !== 'ready_to_ship' && v.variant_type !== 'pre_order'
          );
          
          if (availabilityVariant) setSelectedAvailability(availabilityVariant.variant_type);
          if (designVariants.length > 0) setSelectedDesign(designVariants[0].id);
        } else {
          // For original and opened products, select first variant
          setSelectedVariantId(variantsData[0].id);
        }
      }
    }

    // Fetch related products
    const { data: related } = await supabase
      .from("products")
      .select("*")
      .neq("id", id)
      .eq("is_available", true)
      .limit(3);

    if (related) {
      setRelatedProducts(related as Product[]);
    }

    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="container mx-auto px-4 py-12">
          <p className="text-center">Loading...</p>
        </main>
        <Footer />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen">
        <Header />
        <main className="container mx-auto px-4 py-12">
          <p className="text-center">Product not found</p>
        </main>
        <Footer />
      </div>
    );
  }

  const handleAddToCart = () => {
    const hasVariants = variants.length > 0;
    let currentPrice = product.price;
    let variantName = undefined;
    let selectedVariantForCart = selectedVariantId;
    let hasFreeShipping = false;
    const maxStock = getMaxStock();

    if (hasVariants) {
      if (product.category === 'custom') {
        // For custom products, price comes from design variant, stock from availability variant
        const designVariant = variants.find(v => v.id === selectedDesign);
        const availabilityVariant = variants.find(v => v.variant_type === selectedAvailability);
        
        if (!designVariant || !availabilityVariant) {
          toast({
            title: "Please select options",
            description: "Please select both availability and design options",
            variant: "destructive",
          });
          return;
        }
        
        currentPrice = designVariant.price;
        // Combine availability and design in variant name
        const availabilityLabel = selectedAvailability === 'ready_to_ship' ? 'Ready-to-ship' : 'Pre-order';
        variantName = `${availabilityLabel} - ${designVariant.variant_name || formatVariantName(designVariant.variant_type)}`;
        // Use availability variant for stock tracking
        selectedVariantForCart = availabilityVariant.id;
      } else {
        // For original products with variants, user MUST select a variant
        if (!selectedVariantId) {
          toast({
            title: "Please select an option",
            description: "Please select a variant before adding to cart",
            variant: "destructive",
          });
          return;
        }
        
        const selectedVariant = variants.find(v => v.id === selectedVariantId);
        if (!selectedVariant) {
          toast({
            title: "Invalid selection",
            description: "Selected variant not found",
            variant: "destructive",
          });
          return;
        }
        
        currentPrice = selectedVariant.price;
        variantName = selectedVariant.variant_type;
        selectedVariantForCart = selectedVariant.id;
        // Check if this is a full package variant (free shipping)
        hasFreeShipping = selectedVariant.variant_type.toLowerCase().includes('full_package');
      }
    }
    
    // Apply discount
    currentPrice = calculateDiscountedPrice(currentPrice, product.id, product.category);
    
    // Check if item already exists in cart
    const cartItemId = hasVariants ? `${product.id}-${selectedVariantForCart}` : product.id;
    const existingCartItem = items.find(item => item.id === cartItemId);
    const currentCartQuantity = existingCartItem ? existingCartItem.quantity : 0;
    
    // Validate total quantity doesn't exceed stock
    if (currentCartQuantity + quantity > maxStock) {
      toast({
        title: "Not enough stock",
        description: `Only ${maxStock} available. You already have ${currentCartQuantity} in your cart.`,
        variant: "destructive",
      });
      return;
    }
    
    addToCart({
      id: cartItemId,
      name: product.name,
      price: currentPrice,
      image: (product.image && product.image.length > 0) ? product.image[0] : "",
      variant: variantName,
      productId: product.id,
      variantId: hasVariants ? selectedVariantForCart : undefined,
      freeShipping: hasFreeShipping,
      category: product.category,
      quantity,
    });

    toast({
      title: "Added to cart",
      description: `${quantity}x ${product.name}${variantName ? ` (${formatVariantName(variantName)})` : ""}${hasFreeShipping ? ' (Free Shipping)' : ''}`,
    });
  };

  const getCurrentPrice = () => {
    let basePrice = product.price;
    if (variants.length > 0) {
      if (product.category === 'custom') {
        const designVariant = variants.find(v => v.id === selectedDesign);
        basePrice = designVariant ? designVariant.price : product.price;
      } else {
        const selectedVariant = variants.find(v => v.id === selectedVariantId);
        basePrice = selectedVariant ? selectedVariant.price : product.price;
      }
    }
    return calculateDiscountedPrice(basePrice, product.id, product.category);
  };

  const getOriginalPrice = () => {
    if (variants.length > 0) {
      if (product.category === 'custom') {
        const designVariant = variants.find(v => v.id === selectedDesign);
        return designVariant ? designVariant.price : product.price;
      } else {
        const selectedVariant = variants.find(v => v.id === selectedVariantId);
        return selectedVariant ? selectedVariant.price : product.price;
      }
    }
    return product.price;
  };

  const getMaxStock = () => {
    if (variants.length > 0) {
      if (product.category === 'custom') {
        // For custom products, stock comes from the availability variant
        const availabilityVariant = variants.find(v => v.variant_type === selectedAvailability);
        return availabilityVariant ? availabilityVariant.stock_quantity : product.stock_quantity;
      } else {
        const selectedVariant = variants.find(v => v.id === selectedVariantId);
        return selectedVariant ? selectedVariant.stock_quantity : product.stock_quantity;
      }
    }
    return product.stock_quantity;
  };

  const images = product?.image && Array.isArray(product.image) ? product.image : [];
  
  // For custom products, show the selected design variant's image if available
  const displayImages = (() => {
    if (product?.category === 'custom' && selectedDesign) {
      const designVariant = variants.find(v => v.id === selectedDesign);
      if (designVariant?.image) {
        return [designVariant.image];
      }
    }
    return images;
  })();
  
  const hasMultipleImages = displayImages.length > 1;

  const nextImage = () => {
    setCurrentImageIndex((prev) => (prev + 1) % displayImages.length);
  };

  const prevImage = () => {
    setCurrentImageIndex((prev) => (prev - 1 + displayImages.length) % displayImages.length);
  };

  return (
    <div className="min-h-screen">
      <Header />

      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Back Button */}
        <Link to="/shop" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-smooth mb-8">
          <ArrowLeft className="h-4 w-4" />
          Back to Shop
        </Link>

        {/* Product Details */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 mb-16">
          {/* Images */}
          <div className="space-y-4">
            <div className="aspect-square rounded-xl overflow-hidden bg-secondary shadow-card relative">
              {displayImages.length > 0 ? (
                <>
                  <img
                    src={displayImages[currentImageIndex]}
                    alt={`${product.name} - Image ${currentImageIndex + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {hasMultipleImages && (
                    <>
                      <Button
                        variant="secondary"
                        size="icon"
                        className="absolute left-2 top-1/2 -translate-y-1/2"
                        onClick={prevImage}
                      >
                        <ChevronLeft className="h-6 w-6" />
                      </Button>
                      <Button
                        variant="secondary"
                        size="icon"
                        className="absolute right-2 top-1/2 -translate-y-1/2"
                        onClick={nextImage}
                      >
                        <ChevronRight className="h-6 w-6" />
                      </Button>
                      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2">
                        {displayImages.map((_, idx) => (
                          <button
                            key={idx}
                            className={`w-2 h-2 rounded-full transition-all ${
                              idx === currentImageIndex ? 'bg-white w-8' : 'bg-white/50'
                            }`}
                            onClick={() => setCurrentImageIndex(idx)}
                          />
                        ))}
                      </div>
                    </>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex items-center justify-center text-muted-foreground">
                  No image available
                </div>
              )}
            </div>
            {hasMultipleImages && (
              <div className="grid grid-cols-4 gap-2">
                {displayImages.map((img, idx) => (
                  <button
                    key={idx}
                    className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                      idx === currentImageIndex ? 'border-primary' : 'border-transparent'
                    }`}
                    onClick={() => setCurrentImageIndex(idx)}
                  >
                    <img
                      src={img}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-6">
            <div>
              <div className="flex gap-2 mb-4">
                <Badge className={product.category === "popmart" ? "bg-purple-600 text-white" : ""}>
                  {product.category === "original" ? "Original" : product.category === "custom" ? "Custom" : product.category === "popmart" ? "Pop Mart" : "Opened"}
                </Badge>
                {getDiscountLabel(product.id, product.category) && (
                  <Badge className="bg-green-600 text-white">
                    {getDiscountLabel(product.id, product.category)}
                  </Badge>
                )}
              </div>
              <h1 className="font-serif text-4xl font-bold mb-4">{product.name}</h1>
              <div className="mb-6">
                {getProductDiscount(product.id, product.category) > 0 && (
                  <p className="text-xl text-muted-foreground line-through mb-1">
                    ${getOriginalPrice().toFixed(2)}
                  </p>
                )}
                <p className="text-3xl font-serif font-bold text-primary">
                  ${getCurrentPrice().toFixed(2)}
                </p>
              </div>
            </div>

            {product.description && (
              <p className="text-muted-foreground leading-relaxed">
                {product.description}
              </p>
            )}

            {/* Variant Selection */}
            {variants.length > 0 && product.category === 'opened' && (
              <div className="space-y-3">
                <label className="text-sm font-medium">Type:</label>
                <RadioGroup value={selectedVariantId} onValueChange={setSelectedVariantId}>
                  {variants.map((variant) => {
                    console.log('Rendering variant:', variant.variant_name || variant.variant_type);
                    return (
                    <div key={variant.id} className="flex items-center space-x-2 border rounded-lg p-4 cursor-pointer hover:border-primary transition-smooth">
                      <RadioGroupItem value={variant.id} id={`type-${variant.id}`} />
                      <Label htmlFor={`type-${variant.id}`} className="flex-1 cursor-pointer">
                        <div className="flex justify-between items-center">
                          <span className="font-medium">
                            {variant.variant_name || formatVariantName(variant.variant_type)}
                          </span>
                          <span className="font-semibold">${variant.price.toFixed(2)}</span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {variant.is_available 
                            ? (variant.stock_quantity > 10 ? "In Stock" : `${variant.stock_quantity} available`)
                            : "Out of stock"
                          }
                        </p>
                      </Label>
                    </div>
                  )})}
                </RadioGroup>
              </div>
            )}

            {variants.length > 0 && product.category === 'custom' && (
              <div className="space-y-6">
                {/* Availability Selection */}
                <div className="space-y-3">
                  <label className="text-sm font-medium">Availability:</label>
                  <RadioGroup value={selectedAvailability} onValueChange={setSelectedAvailability}>
                    {variants.filter(v => v.variant_type === 'ready_to_ship' || v.variant_type === 'pre_order').map((variant) => (
                      <div key={variant.id} className="flex items-center space-x-2 border rounded-lg p-4 cursor-pointer hover:border-primary transition-smooth">
                        <RadioGroupItem value={variant.variant_type} id={`avail-${variant.id}`} />
                        <Label htmlFor={`avail-${variant.id}`} className="flex-1 cursor-pointer">
                          <div className="flex justify-between items-center">
                            <span className="font-medium">
                              {variant.variant_type === 'ready_to_ship' ? 'Ready-to-ship' : 'Pre-order'}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {variant.is_available 
                              ? (variant.stock_quantity > 10 ? "In Stock" : `${variant.stock_quantity} available`)
                              : "Out of stock"
                            }
                          </p>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>

                {/* Color/Design Selection */}
                <div className="space-y-3">
                  <label className="text-sm font-medium">Color:</label>
                  <RadioGroup value={selectedDesign} onValueChange={(value) => {
                    setSelectedDesign(value);
                    setCurrentImageIndex(0); // Reset to first image when changing design
                  }}>
                    {variants.filter(v => v.variant_type !== 'ready_to_ship' && v.variant_type !== 'pre_order').map((variant) => (
                      <div key={variant.id} className="flex items-center space-x-2 border rounded-lg p-4 cursor-pointer hover:border-primary transition-smooth">
                        <RadioGroupItem value={variant.id} id={`design-${variant.id}`} />
                        <Label htmlFor={`design-${variant.id}`} className="flex-1 cursor-pointer">
                          <div className="flex justify-between items-center">
                            <span className="font-medium capitalize">{variant.variant_name || variant.variant_type}</span>
                            <div className="flex flex-col items-end">
                              {getProductDiscount(product.id) > 0 && (
                                <span className="text-sm text-muted-foreground line-through">
                                  ${variant.price.toFixed(2)}
                                </span>
                              )}
                              <span className="text-primary font-semibold">
                                ${calculateDiscountedPrice(variant.price, product.id).toFixed(2)}
                              </span>
                            </div>
                          </div>
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                </div>
              </div>
            )}

            {/* Original and Pop Mart product variants */}
            {variants.length > 0 && (product.category === 'original' || product.category === 'popmart') && (
              <div className="space-y-3">
                <label className="text-sm font-medium">Select Option:</label>
                <RadioGroup value={selectedVariantId} onValueChange={setSelectedVariantId}>
                  {variants.map((variant) => (
                    <div key={variant.id} className="flex items-center space-x-2 border rounded-lg p-4 cursor-pointer hover:border-primary transition-smooth">
                      <RadioGroupItem value={variant.id} id={variant.id} />
                      <Label htmlFor={variant.id} className="flex-1 cursor-pointer">
                        <div className="flex justify-between items-center">
                          <span className="font-medium">{formatVariantName(variant.variant_type)}</span>
                          <div className="flex flex-col items-end">
                            {getProductDiscount(product.id) > 0 && (
                              <span className="text-sm text-muted-foreground line-through">
                                ${variant.price.toFixed(2)}
                              </span>
                            )}
                            <span className="text-primary font-semibold">
                              ${calculateDiscountedPrice(variant.price, product.id).toFixed(2)}
                            </span>
                          </div>
                        </div>
                          <p className="text-sm text-muted-foreground">
                            {variant.is_available 
                              ? (variant.stock_quantity > 10 ? "In Stock" : `${variant.stock_quantity} in stock`)
                              : "Out of stock"
                            }
                          </p>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>
            )}

            {/* Quantity & Add to Cart */}
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <label className="text-sm font-medium">Quantity:</label>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  >
                    -
                  </Button>
                  <span className="w-12 text-center font-medium">{quantity}</span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setQuantity(Math.min(getMaxStock(), quantity + 1))}
                    disabled={quantity >= getMaxStock()}
                  >
                    +
                  </Button>
                </div>
              </div>

              <div className="flex gap-4">
                <Button size="lg" className="flex-1 gap-2" onClick={handleAddToCart}>
                  <ShoppingCart className="h-5 w-5" />
                  Add to Cart
                </Button>
                <Button size="lg" variant="outline">
                  <Heart className="h-5 w-5" />
                </Button>
              </div>

              {variants.length > 0 ? (
                (() => {
                  if (product.category === 'custom') {
                    // For custom products, check availability variant stock
                    const availabilityVariant = variants.find(v => v.variant_type === selectedAvailability);
                    return availabilityVariant && availabilityVariant.is_available && availabilityVariant.stock_quantity > 0 ? (
                      <p className="text-sm text-green-600">
                        ✓ In Stock{availabilityVariant.stock_quantity <= 10 ? ` (${availabilityVariant.stock_quantity} available)` : ''}
                      </p>
                    ) : (
                      <p className="text-sm text-destructive">Out of Stock</p>
                    );
                  } else {
                    const selected = variants.find(v => v.id === selectedVariantId);
                    return selected && selected.is_available && selected.stock_quantity > 0 ? (
                      <p className="text-sm text-green-600">
                        ✓ In Stock{selected.stock_quantity <= 10 ? ` (${selected.stock_quantity} available)` : ''}
                      </p>
                    ) : (
                      <p className="text-sm text-destructive">Out of Stock</p>
                    );
                  }
                })()
              ) : (
                product.is_available && product.stock_quantity > 0 ? (
                  <p className="text-sm text-green-600">
                    ✓ In Stock{product.stock_quantity <= 10 ? ` (${product.stock_quantity} available)` : ''}
                  </p>
                ) : (
                  <p className="text-sm text-destructive">Out of Stock</p>
                )
              )}
            </div>
          </div>
        </div>

        {/* Related Products */}
        <section>
          <h2 className="font-serif text-3xl font-bold mb-8">You May Also Like</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProducts.map((product) => (
              <ProductCard key={product.id} id={product.id} name={product.name} price={product.price} image={product.image} category={product.category} inStock={product.is_available} />
            ))}
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default ProductDetail;
