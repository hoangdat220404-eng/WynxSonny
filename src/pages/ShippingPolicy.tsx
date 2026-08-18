import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Package } from "lucide-react";

const ShippingPolicy = () => {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Hero Section */}
        <div className="text-center mb-12">
          <Package className="h-16 w-16 mx-auto mb-4 text-primary" />
          <h1 className="font-serif text-4xl md:text-5xl font-bold mb-4">Shipping Policy</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Everything you need to know about our shipping process
          </p>
        </div>

        {/* Content Section */}
        <div className="max-w-3xl mx-auto space-y-8">
          <section>
            <h2 className="font-serif text-2xl font-bold mb-4">When will my order be shipped?</h2>
            <p className="text-muted-foreground leading-relaxed">
              We ship every Wednesday and Friday, except for pre-orders. Orders are usually processed within 2 business days after purchase. If you place an order on a weekend or public holiday, it will be included in the next available shipping batch.
            </p>
            <p className="text-muted-foreground leading-relaxed mt-2">
              Please note that during holidays or high-demand periods, there might be slight delays in processing and delivery.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-bold mb-4">Shipping Time & Delivery</h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              All orders are shipped directly from Vietnam.
            </p>
            <ul className="space-y-3">
              <li className="text-muted-foreground leading-relaxed">
                <strong>For U.S. orders:</strong> It usually takes 3–5 days for your package to arrive in the U.S., and it will be scanned into the USPS system the following day.
              </li>
              <li className="text-muted-foreground leading-relaxed">
                <strong>For international orders (outside the U.S.):</strong> Delivery typically takes 10–20 business days, depending on the destination and customs clearance times.
              </li>
            </ul>
            <p className="text-muted-foreground leading-relaxed mt-4">
              Delivery times are estimates and may vary depending on your location and local postal service.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-bold mb-4">Pre-orders</h2>
            <p className="text-muted-foreground leading-relaxed">
              Pre-order items will be shipped according to the estimated release date provided on the product page. Please note that this date may change due to production or shipping delays.
            </p>
            <p className="text-muted-foreground leading-relaxed mt-2">
              If your order includes both in-stock and pre-order items, we will ship everything together once all items are available. Pre-orders are charged at the time of purchase.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-bold mb-4">Order Changes or Cancellations</h2>
            <p className="text-muted-foreground leading-relaxed">
              Need to make changes or cancel your order? Please contact us as soon as possible via our Instagram{" "}
              <a
                href="https://www.instagram.com/wynx_sonnyangels/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                @wynx_sonnyangels
              </a>
              . If your order has not yet shipped, we'll do our best to accommodate your request.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-bold mb-4">Lost or Missing Packages</h2>
            <p className="text-muted-foreground leading-relaxed">
              Once your order has been shipped, responsibility transfers to the courier. We recommend monitoring your tracking information regularly.
            </p>
            <p className="text-muted-foreground leading-relaxed mt-2">
              If your package appears lost, please contact us within 21 days of the shipping date so we can assist with a claim.
            </p>
            <p className="text-muted-foreground leading-relaxed mt-2">
              If tracking shows your package as "delivered" but you haven't received it, email us immediately with your order details, and we'll help you file an insurance claim.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-bold mb-4">How to Track Your Order</h2>
            <p className="text-muted-foreground leading-relaxed">
              You can track your shipment using the link provided in your order history.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-bold mb-4">Address or Delivery Issues</h2>
            <p className="text-muted-foreground leading-relaxed">
              Please double-check your shipping details before confirming your order. We are not responsible for failed deliveries due to incorrect addresses, missing information, or other errors provided by the customer.
            </p>
            <p className="text-muted-foreground leading-relaxed mt-2">
              If you notice a mistake after placing your order, contact us right away via our Instagram{" "}
              <a
                href="https://www.instagram.com/wynx_sonnyangels/"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                @wynx_sonnyangels
              </a>
              {" "}with your order number and the corrected information.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-bold mb-4">Customs Duties & Import Taxes</h2>
            <p className="text-muted-foreground leading-relaxed">
              Good news: all taxes, customs duties, and import fees are fully covered by us. You won't have to pay any extra charges when your package arrives.
            </p>
            <p className="text-muted-foreground leading-relaxed mt-2">
              Our goal is to make your shopping experience smooth and worry-free from checkout to delivery.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-bold mb-4">Damaged or Missing Items</h2>
            <p className="text-muted-foreground leading-relaxed mb-3">
              If your package arrives damaged or missing items, please:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li className="text-muted-foreground leading-relaxed">
                Take clear photos of the damaged packaging and items.
              </li>
              <li className="text-muted-foreground leading-relaxed">
                Keep all original packaging for inspection.
              </li>
              <li className="text-muted-foreground leading-relaxed">
                Contact us within 2 business days of receiving your order.
              </li>
            </ul>
            <p className="text-muted-foreground leading-relaxed mt-3">
              We'll do our best to resolve the issue as quickly as possible.
            </p>
          </section>

          <section className="bg-secondary/30 p-6 rounded-lg">
            <h2 className="font-serif text-2xl font-bold mb-4">Thank you for your understanding</h2>
            <p className="text-muted-foreground leading-relaxed">
              Some carriers may experience delays in transit or updating tracking information. We appreciate your patience and will always do our best to ensure your order reaches you safely and quickly.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ShippingPolicy;
