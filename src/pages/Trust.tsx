import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { ShieldCheck } from "lucide-react";

const Trust = () => {
  return (
    <div className="min-h-screen">
      <Header />
      <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="text-center mb-12">
          <ShieldCheck className="h-16 w-16 mx-auto mb-4 text-primary" />
          <h1 className="font-serif text-4xl md:text-5xl font-bold mb-4">Trust & Privacy</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            How we keep your account, orders, and personal data safe at Wynx Sonny Angels.
          </p>
        </div>

        <div className="max-w-3xl mx-auto space-y-8">
          <section>
            <p className="text-sm text-muted-foreground italic">
              This page is maintained by Wynx Sonny Angels to answer common security and
              privacy questions about our shop. It describes our current practices and the
              platform capabilities we rely on — it is not a third-party certification or
              independent audit.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-bold mb-3">Accounts & Sign-In</h2>
            <ul className="list-disc pl-5 space-y-2 text-muted-foreground leading-relaxed">
              <li>Customer accounts are protected with email and password sign-in.</li>
              <li>Passwords are stored as one-way hashes by our authentication provider — we never see or store your raw password.</li>
              <li>You can reset your password at any time from the "Forgot password" link on the login page.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-bold mb-3">Data We Collect</h2>
            <ul className="list-disc pl-5 space-y-2 text-muted-foreground leading-relaxed">
              <li>Account info you provide: name, email, optional phone number, and birthday (used for birthday rewards).</li>
              <li>Order info: items purchased, shipping address, and payment status. We do not store full payment card details on our servers.</li>
              <li>Optional content: product reviews, feedback photos, and chat messages with our team about your order.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-bold mb-3">How Your Data Is Protected</h2>
            <ul className="list-disc pl-5 space-y-2 text-muted-foreground leading-relaxed">
              <li>All traffic between your browser and our site is encrypted in transit (HTTPS).</li>
              <li>Row-level access rules in our database ensure each customer can only read and edit their own profile, orders, favorites, and messages.</li>
              <li>Admin-only actions (managing products, orders, and inventory) are restricted to verified admin accounts on the server side.</li>
              <li>Customer reviews are displayed through a privacy-respecting view that hides personal info when "Post anonymously" is selected.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-bold mb-3">Subprocessors & Hosting</h2>
            <p className="text-muted-foreground leading-relaxed">
              The shop is hosted on Lovable and uses Lovable Cloud for its database,
              authentication, and file storage. Order chat images and product photos are
              stored in managed cloud storage. We rely on these platform providers for
              infrastructure security and uptime.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-bold mb-3">Cookies</h2>
            <p className="text-muted-foreground leading-relaxed">
              We use only the cookies needed to keep you signed in and to remember your
              cart. We do not run third-party advertising trackers on the site.
            </p>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-bold mb-3">Your Choices</h2>
            <ul className="list-disc pl-5 space-y-2 text-muted-foreground leading-relaxed">
              <li>You can view and edit your profile from the Profile page at any time.</li>
              <li>You can request that we delete your account and personal data by emailing us — see contact below.</li>
              <li>You can post reviews anonymously so your name is not shown publicly.</li>
            </ul>
          </section>

          <section>
            <h2 className="font-serif text-2xl font-bold mb-3">Reporting a Security Concern</h2>
            <p className="text-muted-foreground leading-relaxed">
              If you believe you've found a security issue or have a privacy question,
              please contact us at{" "}
              <a
                href="mailto:hello@wynxsonnyangels.com"
                className="text-primary hover:underline"
              >
                hello@wynxsonnyangels.com
              </a>{" "}
              and we'll get back to you as quickly as possible.
            </p>
          </section>

          <section>
            <p className="text-xs text-muted-foreground">
              Shared responsibility: Lovable provides the underlying platform security
              controls, Wynx Sonny Angels is responsible for the app configuration and
              data practices described on this page, and customers are responsible for
              keeping their account credentials confidential.
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Trust;
