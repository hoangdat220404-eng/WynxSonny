import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Star, Gift, Sparkles, Crown, Ticket } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { format } from "date-fns";

interface Voucher {
  id: string;
  code: string;
  discount_percentage: number;
  voucher_type: string;
  is_used: boolean;
  expires_at: string;
}

const signUpSchema = z.object({
  nickname: z.string().min(2, "Nickname must be at least 2 characters"),
  firstName: z.string().min(2, "First name must be at least 2 characters"),
  lastName: z.string().min(2, "Last name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .refine((v) => /[a-zA-Z]/.test(v) && /[0-9]/.test(v), {
      message: "Include at least one letter and one number",
    }),

  phone: z.string().optional(),
  birthday: z.string().optional(),
  instagram: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  tiktok: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  facebook: z.string().url("Must be a valid URL").optional().or(z.literal("")),
});

const Rewards = () => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const { toast } = useToast();
  const { signUp, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      loadVouchers();
    }
  }, [user]);

  const loadVouchers = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from("vouchers")
        .select("*")
        .eq("user_id", user.id)
        .eq("is_used", false)
        .gte("expires_at", new Date().toISOString())
        .order("expires_at");

      if (error) throw error;
      setVouchers(data || []);
    } catch (error) {
      console.error("Error loading vouchers:", error);
    }
  };

  const form = useForm<z.infer<typeof signUpSchema>>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      nickname: "",
      firstName: "",
      lastName: "",
      email: "",
      password: "",
      phone: "",
      birthday: "",
      instagram: "",
      tiktok: "",
      facebook: "",
    },
  });

  const getGenericAuthError = (error: any): string => {
    const raw = `${error?.code || ''} ${error?.message || ''}`.toLowerCase();

    if (raw.includes('already') || raw.includes('exists') || raw.includes('registered')) {
      return 'An account with this email already exists. Please log in instead, or use "Forgot password" to reset it.';
    }

    if (raw.includes('weak') || raw.includes('pwned') || raw.includes('easy to guess')) {
      return 'That password is too common and has appeared in known data breaches. Please choose a longer, more unique password (try 8+ characters mixing letters, numbers and a symbol).';
    }

    if (raw.includes('at least') || raw.includes('should be')) {
      return 'Your password is too short. Please use at least 8 characters.';
    }

    if (raw.includes('rate limit') || raw.includes('too many') || raw.includes('429')) {
      return 'Too many attempts. Please wait a minute and try again.';
    }

    if (raw.includes('invalid') && raw.includes('email')) {
      return 'That email address looks invalid. Please double-check it and try again.';
    }

    return error?.message || 'Registration failed. Please try again or contact support.';
  };


  const onSubmit = async (values: z.infer<typeof signUpSchema>) => {
    setLoading(true);
    
    const { error } = await signUp(values.email, values.password, {
      nickname: values.nickname,
      first_name: values.firstName,
      last_name: values.lastName,
      phone: values.phone,
      birthday: values.birthday,
      instagram_link: values.instagram,
      tiktok_link: values.tiktok,
      facebook_link: values.facebook,
    });

    if (error) {
      toast({
        title: "Sign Up Failed",
        description: getGenericAuthError(error),
        variant: "destructive",
      });
    } else {
      toast({
        title: "Welcome to Wynx Rewards!",
        description: "Your account has been created successfully.",
      });
      setOpen(false);
      form.reset();
      navigate('/profile');
    }
    
    setLoading(false);
  };

  return (
    <div className="min-h-screen">
      <Header />

      <main>
        {/* Hero */}
        <section className="bg-gradient-dreamy py-16">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <Sparkles className="h-16 w-16 mx-auto mb-6 text-primary animate-float" />
            <h1 className="font-serif text-5xl md:text-6xl font-bold mb-6">
              Wynx Rewards Program
            </h1>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-8">
              Earn points with every purchase and unlock exclusive rewards
            </p>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="lg" className="shadow-soft">
                  Join Now - It's Free
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle className="font-serif text-2xl">Join Wynx Rewards</DialogTitle>
                  <DialogDescription>
                    Create your account and start earning points today
                  </DialogDescription>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="nickname"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Nickname</FormLabel>
                          <FormControl>
                            <Input placeholder="How should we call you?" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="firstName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>First Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Jane" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="lastName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Last Name</FormLabel>
                            <FormControl>
                              <Input placeholder="Doe" {...field} />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="jane@example.com" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Password</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="8+ characters, letters & numbers" {...field} />
                          </FormControl>
                          <FormDescription>
                            Avoid common passwords — they're blocked for your security.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>

                      )}
                    />
                    <FormField
                      control={form.control}
                      name="phone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Phone Number (Optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="(555) 123-4567" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="birthday"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Birthday (Optional)</FormLabel>
                          <FormControl>
                            <Input type="date" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="instagram"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Instagram Link (Optional)</FormLabel>
                          <FormControl>
                            <Input type="url" placeholder="https://instagram.com/yourusername" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="tiktok"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>TikTok Link (Optional)</FormLabel>
                          <FormControl>
                            <Input type="url" placeholder="https://tiktok.com/@yourusername" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="facebook"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Facebook Link (Optional)</FormLabel>
                          <FormControl>
                            <Input type="url" placeholder="https://facebook.com/yourusername" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button type="submit" className="w-full" size="lg" disabled={loading}>
                      {loading ? "Creating Account..." : "Create Account"}
                    </Button>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
        </section>

        {/* How It Works */}
        <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
          {user && vouchers.length > 0 && (
            <div className="mb-16">
              <div className="text-center mb-8">
                <h2 className="font-serif text-4xl font-bold mb-4">Your Active Vouchers</h2>
                <p className="text-muted-foreground">Use these vouchers at checkout</p>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
                {vouchers.map((voucher) => (
                  <Card key={voucher.id} className="shadow-card border-2 border-primary/20">
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <Ticket className="h-12 w-12 mx-auto mb-4 text-primary" />
                        <div className="mb-4">
                          <span className="inline-block px-4 py-2 bg-primary/10 rounded-lg font-mono font-bold text-primary">
                            {voucher.code}
                          </span>
                        </div>
                        <p className="text-2xl font-bold mb-2">{voucher.discount_percentage}% OFF</p>
                        <p className="text-sm text-muted-foreground mb-4 capitalize">
                          {voucher.voucher_type} Voucher
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Expires: {format(new Date(voucher.expires_at), "MMM d, yyyy")}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          <div className="text-center mb-12">
            <h2 className="font-serif text-4xl font-bold mb-4">How It Works</h2>
            <p className="text-muted-foreground">Simple, transparent, and rewarding</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-12">
            <Card className="shadow-card">
              <CardContent className="pt-6 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/20 mb-4">
                  <Star className="h-8 w-8 text-primary" />
                </div>
                <h3 className="font-serif text-xl font-semibold mb-3">Earn Points</h3>
                <p className="text-muted-foreground">
                  Get 10 points for every $100 you spend on any purchase
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardContent className="pt-6 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-accent/20 mb-4">
                  <Gift className="h-8 w-8 text-accent-foreground" />
                </div>
                <h3 className="font-serif text-xl font-semibold mb-3">Redeem Rewards</h3>
                <p className="text-muted-foreground">
                  Use your points for discounts on future orders
                </p>
              </CardContent>
            </Card>

            <Card className="shadow-card">
              <CardContent className="pt-6 text-center">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-lavender/40 mb-4">
                  <Crown className="h-8 w-8 text-muted-foreground" />
                </div>
                <h3 className="font-serif text-xl font-semibold mb-3">Exclusive Access</h3>
                <p className="text-muted-foreground">
                  Get early access to new releases and special collections
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* Benefits */}
        <section className="bg-secondary py-16">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl mx-auto">
              <h2 className="font-serif text-4xl font-bold mb-8 text-center">
                Rewards Benefits
              </h2>

              <div className="space-y-6">
                <Card className="shadow-card">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
                        1
                      </div>
                      <div>
                        <h3 className="font-semibold mb-2">Points Never Expire</h3>
                        <p className="text-muted-foreground">
                          Your hard-earned points stay with you forever. No rushing to use
                          them before they disappear.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-card">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
                        2
                      </div>
                      <div>
                        <h3 className="font-semibold mb-2">Track Your Progress</h3>
                        <p className="text-muted-foreground">
                          View your points balance, purchase history, and rewards status
                          anytime in your account dashboard.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-card">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
                        3
                      </div>
                      <div>
                        <h3 className="font-semibold mb-2">Special Member Perks</h3>
                        <p className="text-muted-foreground">
                          Get exclusive access to limited edition customs, early product
                          launches, and members-only sales.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-card">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
                        4
                      </div>
                      <div>
                        <h3 className="font-semibold mb-2">Easy Redemption</h3>
                        <p className="text-muted-foreground">
                          Apply your points at checkout with just one click. It's that
                          simple!
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="shadow-card">
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-bold">
                        5
                      </div>
                      <div>
                        <h3 className="font-semibold mb-2">Birthday Voucher</h3>
                        <p className="text-muted-foreground">
                          Celebrate your special day with us! Members receive an exclusive birthday voucher to use on their favorite Sonny Angels.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="bg-gradient-dreamy rounded-2xl p-12 text-center shadow-card">
            <h2 className="font-serif text-3xl md:text-4xl font-bold mb-4">
              Ready to Start Earning?
            </h2>
            <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
              Create your free account today and start collecting points with your first
              purchase
            </p>
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button size="lg" className="shadow-soft">
                  Create Account
                </Button>
              </DialogTrigger>
            </Dialog>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Rewards;
