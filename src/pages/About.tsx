import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Heart, Sparkles, Palette } from "lucide-react";
import workspaceImageFallback from "@/assets/about-strawberry-angels.jpg";
import { useSiteImages } from "@/hooks/useSiteImages";

const About = () => {
  const { getImageUrl, getAltText } = useSiteImages();
  
  return (
    <div className="min-h-screen">
      <Header />

      <main>
        {/* Hero */}
        <section className="bg-secondary py-16">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="font-serif text-5xl md:text-6xl font-bold mb-6">About Wynx</h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              A passion for collecting, transformed into art
            </p>
          </div>
        </section>

        {/* Story */}
        <section className="bg-[#f7e7e7] py-16">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="order-2 lg:order-1 space-y-6">
              <h2 className="font-serif text-4xl font-bold">Our Story</h2>
              <p className="text-muted-foreground leading-relaxed">
                Wynx Sonny Angels started from a small passion for collecting and customizing
                these adorable little figures. What began as a personal collection quickly
                grew into something more – a creative outlet where each Sonny Angel could
                be transformed into a unique piece of art.
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Each custom figure is carefully hand-painted with love, attention to detail,
                and creativity. From pastel dreamscapes to vibrant character designs, every
                angel tells its own story. We believe that these tiny angels bring joy not
                just as collectibles, but as miniature works of art.
              </p>
              <p className="text-muted-foreground leading-relaxed">
                Whether you're a dedicated collector or someone looking for a unique gift,
                we're here to help you find your perfect angel. Thank you for supporting
                small artists and keeping the magic of Sonny Angels alive.
              </p>
            </div>

            <div className="order-1 lg:order-2">
              <div className="rounded-2xl overflow-hidden shadow-card">
                <img
                  src={getImageUrl('about_workspace', workspaceImageFallback)}
                  alt={getAltText('about_workspace', 'Wynx Workspace')}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
          </div>
        </section>

        {/* Values */}
        <section className="bg-secondary py-16">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-serif text-4xl font-bold text-center mb-12">What We Believe</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/20 mb-4">
                  <Heart className="h-8 w-8 text-primary" />
                </div>
                <h3 className="font-serif text-xl font-semibold mb-3">Made with Love</h3>
                <p className="text-muted-foreground">
                  Every custom angel is hand-painted with care, ensuring each piece is
                  truly one-of-a-kind.
                </p>
              </div>

              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-accent/20 mb-4">
                  <Palette className="h-8 w-8 text-accent-foreground" />
                </div>
                <h3 className="font-serif text-xl font-semibold mb-3">Creative Expression</h3>
                <p className="text-muted-foreground">
                  We transform simple collectibles into miniature art pieces that reflect
                  unique stories.
                </p>
              </div>

              <div className="text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-lavender/40 mb-4">
                  <Sparkles className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="font-serif text-xl font-semibold mb-3">Collector Community</h3>
                <p className="text-muted-foreground">
                  Building a community of collectors who appreciate the whimsy and charm
                  of Sonny Angels.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="bg-gradient-dreamy rounded-2xl p-12 text-center shadow-card">
            <h2 className="font-serif text-3xl md:text-4xl font-bold mb-4">
              Follow Our Journey
            </h2>
            <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
              Stay updated with new releases, behind-the-scenes content, and special
              offers by following us on Instagram.
            </p>
            <a
              href="https://www.instagram.com/wynx_sonnyangels/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-primary hover:underline font-medium"
            >
              @wynx_sonnyangels
            </a>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default About;
