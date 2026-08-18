import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Award, Settings } from 'lucide-react';
import { z } from 'zod';

interface Profile {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  birthday: string;
  instagram_link: string;
  tiktok_link: string;
  facebook_link: string;
  points: number;
  birthday_changes_count: number;
}

const profileUpdateSchema = z.object({
  first_name: z.string().trim().min(1, "First name is required").max(100, "First name must be less than 100 characters"),
  last_name: z.string().trim().min(1, "Last name is required").max(100, "Last name must be less than 100 characters"),
  phone: z.string().trim().max(20, "Phone must be less than 20 characters").regex(/^[\d\s()+-]*$/, "Invalid phone format").optional().or(z.literal("")),
  instagram_link: z.string().trim().max(200, "URL must be less than 200 characters").url("Must be a valid URL").optional().or(z.literal("")),
  tiktok_link: z.string().trim().max(200, "URL must be less than 200 characters").url("Must be a valid URL").optional().or(z.literal("")),
  facebook_link: z.string().trim().max(200, "URL must be less than 200 characters").url("Must be a valid URL").optional().or(z.literal("")),
  birthday: z.string().optional()
});

const Profile = () => {
  const { user, loading: authLoading, signOut } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<Profile>({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    birthday: '',
    instagram_link: '',
    tiktok_link: '',
    facebook_link: '',
    points: 0,
    birthday_changes_count: 0
  });
  const [originalBirthday, setOriginalBirthday] = useState('');

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
    } else if (user) {
      loadProfile();
    }
  }, [user, authLoading, navigate]);

  const loadProfile = async () => {
    try {
      const [profileResult, roleResult] = await Promise.all([
        supabase
          .from('profiles')
          .select('*')
          .eq('user_id', user?.id)
          .single(),
        supabase
          .from('user_roles')
          .select('role')
          .eq('user_id', user?.id)
          .eq('role', 'admin')
          .maybeSingle()
      ]);

      if (profileResult.error) throw profileResult.error;

      if (profileResult.data) {
        setProfile(profileResult.data);
        setOriginalBirthday(profileResult.data.birthday);
      }

      if (roleResult.data) {
        setIsAdmin(true);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      // Validate input
      const validationResult = profileUpdateSchema.safeParse({
        first_name: profile.first_name,
        last_name: profile.last_name,
        phone: profile.phone,
        instagram_link: profile.instagram_link,
        tiktok_link: profile.tiktok_link,
        facebook_link: profile.facebook_link,
        birthday: profile.birthday
      });

      if (!validationResult.success) {
        toast({
          title: "Validation Error",
          description: validationResult.error.errors[0].message,
          variant: "destructive"
        });
        setSaving(false);
        return;
      }

      const birthdayChanged = profile.birthday !== originalBirthday;
      
      // Check if birthday change limit exceeded
      if (birthdayChanged && profile.birthday_changes_count >= 2) {
        toast({
          title: "Birthday Change Limit Reached",
          description: "You can only change your birthday 2 times.",
          variant: "destructive"
        });
        setSaving(false);
        return;
      }

      const updateData: any = {
        first_name: profile.first_name,
        last_name: profile.last_name,
        phone: profile.phone,
        birthday: profile.birthday,
        instagram_link: profile.instagram_link,
        tiktok_link: profile.tiktok_link,
        facebook_link: profile.facebook_link
      };

      // Increment birthday change count if birthday changed
      if (birthdayChanged) {
        updateData.birthday_changes_count = profile.birthday_changes_count + 1;
      }

      const { error } = await supabase
        .from('profiles')
        .update(updateData)
        .eq('user_id', user?.id);

      if (error) throw error;

      // Update local state
      if (birthdayChanged) {
        setProfile({ ...profile, birthday_changes_count: profile.birthday_changes_count + 1 });
        setOriginalBirthday(profile.birthday);
      }

      toast({
        title: "Success",
        description: "Your profile has been updated."
      });
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-16">
          <p className="text-center">Loading...</p>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-16">
        <div className="max-w-2xl mx-auto space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="bg-gradient-to-br from-primary/10 to-accent/10">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="h-6 w-6" />
                  Your Rewards Points
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-4xl font-bold">{profile.points} Points</p>
              </CardContent>
            </Card>

            {isAdmin && (
              <Card className="bg-gradient-to-br from-accent/10 to-primary/10">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="h-6 w-6" />
                    Admin Access
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <Link to="/admin">
                    <Button className="w-full">
                      Manage Inventory
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            )}
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Profile Information</CardTitle>
              <CardDescription>Update your personal information</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="first_name">First Name</Label>
                    <Input
                      id="first_name"
                      value={profile.first_name}
                      onChange={(e) => setProfile({ ...profile, first_name: e.target.value })}
                      maxLength={100}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="last_name">Last Name</Label>
                    <Input
                      id="last_name"
                      value={profile.last_name}
                      onChange={(e) => setProfile({ ...profile, last_name: e.target.value })}
                      maxLength={100}
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={profile.email}
                    disabled
                  />
                  <p className="text-sm text-muted-foreground">Email cannot be changed</p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    maxLength={20}
                    placeholder="(555) 123-4567"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="birthday">Birthday</Label>
                  <Input
                    id="birthday"
                    type="date"
                    value={profile.birthday}
                    onChange={(e) => setProfile({ ...profile, birthday: e.target.value })}
                    disabled={profile.birthday_changes_count >= 2}
                  />
                  <p className="text-sm text-muted-foreground">
                    {profile.birthday_changes_count >= 2 
                      ? "Birthday change limit reached (2/2)" 
                      : `You can change your birthday ${2 - profile.birthday_changes_count} more time${2 - profile.birthday_changes_count === 1 ? '' : 's'}`
                    }
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="instagram">Instagram Link</Label>
                  <Input
                    id="instagram"
                    type="url"
                    placeholder="https://instagram.com/yourusername"
                    value={profile.instagram_link}
                    onChange={(e) => setProfile({ ...profile, instagram_link: e.target.value })}
                    maxLength={200}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="tiktok">TikTok Link</Label>
                  <Input
                    id="tiktok"
                    type="url"
                    placeholder="https://tiktok.com/@yourusername"
                    value={profile.tiktok_link}
                    onChange={(e) => setProfile({ ...profile, tiktok_link: e.target.value })}
                    maxLength={200}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="facebook">Facebook Link</Label>
                  <Input
                    id="facebook"
                    type="url"
                    placeholder="https://facebook.com/yourusername"
                    value={profile.facebook_link}
                    onChange={(e) => setProfile({ ...profile, facebook_link: e.target.value })}
                    maxLength={200}
                  />
                </div>

                <div className="flex gap-4">
                  <Button type="submit" disabled={saving} className="flex-1">
                    {saving ? "Saving..." : "Save Changes"}
                  </Button>
                  <Button type="button" variant="outline" onClick={handleSignOut}>
                    Sign Out
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Profile;