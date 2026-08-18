import { Link, useNavigate } from "react-router-dom";
import { ShoppingCart, User, Menu, Sparkles, Trash2, Heart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useCart } from "@/contexts/CartContext";
import { useAuth } from "@/contexts/AuthContext";
import { Separator } from "@/components/ui/separator";
import { formatVariantName } from "@/lib/utils";

const Header = () => {
  const { items, getTotalItems, getTotalPrice, updateQuantity, removeFromCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-50 w-full bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 border-b shadow-soft">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex h-20 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2 group">
            <Sparkles className="h-6 w-6 text-primary transition-smooth group-hover:rotate-12" />
            <span className="font-serif text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              Wynx
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <Link to="/" className="text-sm font-medium transition-smooth hover:text-primary">
              Home
            </Link>
            <Link to="/shop" className="text-sm font-medium transition-smooth hover:text-primary">
              Shop
            </Link>
            <Link to="/catalogue" className="text-sm font-medium transition-smooth hover:text-primary">
              Catalogue
            </Link>
            <Link to="/about" className="text-sm font-medium transition-smooth hover:text-primary">
              About
            </Link>
            <Link to="/reviews" className="text-sm font-medium transition-smooth hover:text-primary">
              Reviews
            </Link>
            {user && (
              <>
                <Link to="/rewards" className="text-sm font-medium transition-smooth hover:text-primary">
                  Rewards
                </Link>
                <Link to="/history" className="text-sm font-medium transition-smooth hover:text-primary">
                  History
                </Link>
                <Link to="/feedback" className="text-sm font-medium transition-smooth hover:text-primary">
                  Feedback
                </Link>
              </>
            )}
          </nav>

          {/* Actions */}
          <div className="flex items-center space-x-4">
            {user && (
              <Button 
                variant="ghost" 
                size="icon" 
                className="hidden sm:flex"
                onClick={() => navigate('/favorites')}
                title="Favorites"
              >
                <Heart className="h-5 w-5" />
              </Button>
            )}
            
            <Button 
              variant="ghost" 
              size="icon" 
              className="hidden sm:flex"
              onClick={() => navigate(user ? '/profile' : '/login')}
            >
              <User className="h-5 w-5" />
            </Button>
            
            {/* Cart Sheet */}
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                  <ShoppingCart className="h-5 w-5" />
                  {getTotalItems() > 0 && (
                    <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">
                      {getTotalItems()}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent className="w-full sm:max-w-lg">
                <div className="flex flex-col h-full">
                  <div className="mb-6">
                    <h2 className="font-serif text-2xl font-bold">Shopping Cart</h2>
                    <p className="text-sm text-muted-foreground">
                      {getTotalItems()} {getTotalItems() === 1 ? "item" : "items"}
                    </p>
                  </div>

                  {items.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center">
                      <p className="text-muted-foreground">Your cart is empty</p>
                    </div>
                  ) : (
                    <>
                      <div className="flex-1 overflow-auto space-y-4">
                        {items.map((item) => (
                          <div key={item.id} className="flex gap-4 pb-4 border-b">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-20 h-20 object-cover rounded-lg"
                            />
                            <div className="flex-1 space-y-2">
                              <h3 className="font-medium">{item.name}</h3>
                              {item.variant && (
                                <p className="text-sm text-muted-foreground">{formatVariantName(item.variant)}</p>
                              )}
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                >
                                  -
                                </Button>
                                <span className="w-8 text-center">{item.quantity}</span>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                >
                                  +
                                </Button>
                              </div>
                            </div>
                            <div className="flex flex-col items-end justify-between">
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => removeFromCart(item.id)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                              <p className="font-semibold">${(item.price * item.quantity).toFixed(2)}</p>
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="pt-4 space-y-4">
                        <Separator />
                        <div className="flex justify-between items-center">
                          <span className="font-serif text-xl font-bold">Total:</span>
                          <span className="font-serif text-2xl font-bold text-primary">
                            ${getTotalPrice().toFixed(2)}
                          </span>
                        </div>
                        <Link to="/checkout" className="w-full">
                          <Button size="lg" className="w-full">
                            Checkout
                          </Button>
                        </Link>
                      </div>
                    </>
                  )}
                </div>
              </SheetContent>
            </Sheet>

            {/* Mobile Menu */}
            <Sheet>
              <SheetTrigger asChild className="md:hidden">
                <Button variant="ghost" size="icon">
                  <Menu className="h-5 w-5" />
                </Button>
              </SheetTrigger>
              <SheetContent>
                <nav className="flex flex-col space-y-4 mt-8">
                  <Link to="/" className="text-lg font-medium transition-smooth hover:text-primary">
                    Home
                  </Link>
                  <Link to="/shop" className="text-lg font-medium transition-smooth hover:text-primary">
                    Shop
                  </Link>
                  <Link to="/catalogue" className="text-lg font-medium transition-smooth hover:text-primary">
                    Catalogue
                  </Link>
                  <Link to="/about" className="text-lg font-medium transition-smooth hover:text-primary">
                    About
                  </Link>
                  <Link to="/reviews" className="text-lg font-medium transition-smooth hover:text-primary">
                    Reviews
                  </Link>
                  {user && (
                    <>
                      <Link to="/favorites" className="text-lg font-medium transition-smooth hover:text-primary">
                        Favorites
                      </Link>
                      <Link to="/rewards" className="text-lg font-medium transition-smooth hover:text-primary">
                        Rewards
                      </Link>
                      <Link to="/history" className="text-lg font-medium transition-smooth hover:text-primary">
                        History
                      </Link>
                      <Link to="/feedback" className="text-lg font-medium transition-smooth hover:text-primary">
                        Feedback
                      </Link>
                    </>
                  )}
                  <Link to={user ? "/profile" : "/login"} className="text-lg font-medium transition-smooth hover:text-primary">
                    {user ? "Profile" : "Login"}
                  </Link>
                </nav>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
