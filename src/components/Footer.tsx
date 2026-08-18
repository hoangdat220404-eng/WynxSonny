import { Link } from "react-router-dom";
import { Instagram, Heart } from "lucide-react";
import { Sparkles } from "lucide-react";

const Footer = () => {
  return (
    <footer className="bg-secondary mt-20">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-1 md:col-span-2">
            <Link to="/" className="flex items-center space-x-2 mb-4">
              <Sparkles className="h-6 w-6 text-primary" />
              <span className="font-serif text-2xl font-bold">Wynx Sonny Angels</span>
            </Link>
            <p className="text-sm text-muted-foreground mb-4">
              Whimsical Angels for Every Soul – Discover Original & Custom Creations
            </p>
            <div className="flex items-center space-x-4">
              <a
                href="https://www.instagram.com/wynx_sonnyangels/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-muted-foreground hover:text-primary transition-smooth"
              >
                <Instagram className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-serif font-semibold mb-4">Shop</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/shop?category=original" className="text-sm text-muted-foreground hover:text-primary transition-smooth">
                  Original Sonny Angels
                </Link>
              </li>
              <li>
                <Link to="/shop?category=custom" className="text-sm text-muted-foreground hover:text-primary transition-smooth">
                  Custom Creations
                </Link>
              </li>
              <li>
                <Link to="/shop" className="text-sm text-muted-foreground hover:text-primary transition-smooth">
                  All Products
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Care */}
          <div>
            <h3 className="font-serif font-semibold mb-4">Support</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/about" className="text-sm text-muted-foreground hover:text-primary transition-smooth">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/rewards" className="text-sm text-muted-foreground hover:text-primary transition-smooth">
                  Rewards Program
                </Link>
              </li>
              <li>
                <Link to="/shipping-policy" className="text-sm text-muted-foreground hover:text-primary transition-smooth">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link to="/trust" className="text-sm text-muted-foreground hover:text-primary transition-smooth">
                  Trust & Privacy
                </Link>
              </li>
              <li>
                <a href="mailto:hello@wynxsonnyangels.com" className="text-sm text-muted-foreground hover:text-primary transition-smooth">
                  Contact
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="border-t border-border mt-8 pt-8 text-center">
          <p className="text-sm text-muted-foreground flex items-center justify-center gap-1">
            Made with <Heart className="h-4 w-4 text-primary fill-primary" /> © {new Date().getFullYear()} Wynx Sonny Angels
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
