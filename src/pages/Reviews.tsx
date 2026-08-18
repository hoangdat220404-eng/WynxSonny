import { useState, useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { Star } from "lucide-react";

interface Profile {
  first_name: string | null;
  last_name: string | null;
  nickname: string | null;
}

interface Review {
  id: string;
  rating: number;
  comment: string;
  photo_url: string | null;
  created_at: string;
  is_anonymous: boolean;
  user_id: string;
  profiles?: Profile;
}

const Reviews = () => {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    averageRating: 0,
    totalReviews: 0,
    ratingDistribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  });

  useEffect(() => {
    loadReviews();
  }, []);

  const loadReviews = async () => {
    setLoading(true);
    
    // Load reviews
    const { data: feedbackData, error: feedbackError } = await (supabase as any)
      .rpc("get_public_feedback");

    if (feedbackError) {
      console.error("Error loading reviews:", feedbackError);
      setLoading(false);
      return;
    }

    // The feedback_public view safely returns reviewer name fields (NULL when anonymous)
    const reviewsData = (feedbackData || []).map((f: any) => ({
      ...f,
      user_id: '',
      profiles: {
        first_name: f.reviewer_first_name,
        last_name: f.reviewer_last_name,
        nickname: f.reviewer_nickname,
      },
    }));

    setReviews(reviewsData as Review[]);

    // Calculate stats
    if (reviewsData.length > 0) {
      const totalRating = reviewsData.reduce((sum, review) => sum + review.rating, 0);
      const avgRating = totalRating / reviewsData.length;
      
      const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
      reviewsData.forEach(review => {
        distribution[review.rating as keyof typeof distribution]++;
      });

      setStats({
        averageRating: avgRating,
        totalReviews: reviewsData.length,
        ratingDistribution: distribution
      });
    }

    setLoading(false);
  };

  const getDisplayName = (review: Review): string => {
    if (review.is_anonymous) {
      return "Anonymous";
    }

    const profile = review.profiles as Profile | null;
    if (!profile) return "Customer";

    if (profile.nickname) return profile.nickname;
    if (profile.first_name) {
      return profile.last_name 
        ? `${profile.first_name} ${profile.last_name.charAt(0)}.`
        : profile.first_name;
    }
    return "Customer";
  };

  const renderStars = (rating: number, size: string = "w-5 h-5") => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={`${size} ${
              star <= rating
                ? "fill-yellow-400 text-yellow-400"
                : "text-gray-300"
            }`}
          />
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-4xl font-bold mb-2">Customer Reviews</h1>
          <p className="text-muted-foreground mb-8">
            See what our customers are saying about their experience
          </p>

          {/* Stats Section */}
          {!loading && stats.totalReviews > 0 && (
            <Card className="mb-8">
              <CardContent className="pt-6">
                <div className="grid md:grid-cols-2 gap-8">
                  <div className="text-center md:text-left">
                    <div className="flex items-center justify-center md:justify-start gap-4 mb-4">
                      <div className="text-5xl font-bold">
                        {stats.averageRating.toFixed(1)}
                      </div>
                      {renderStars(Math.round(stats.averageRating), "w-8 h-8")}
                    </div>
                    <p className="text-muted-foreground">
                      Based on {stats.totalReviews} {stats.totalReviews === 1 ? "review" : "reviews"}
                    </p>
                  </div>

                  <div className="space-y-2">
                    {[5, 4, 3, 2, 1].map((rating) => {
                      const count = stats.ratingDistribution[rating as keyof typeof stats.ratingDistribution];
                      const percentage = stats.totalReviews > 0 
                        ? (count / stats.totalReviews) * 100 
                        : 0;
                      
                      return (
                        <div key={rating} className="flex items-center gap-2">
                          <span className="text-sm w-12">{rating} star</span>
                          <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                            <div 
                              className="h-full bg-yellow-400 transition-all"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                          <span className="text-sm text-muted-foreground w-12 text-right">
                            {count}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Reviews List */}
          {loading ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">Loading reviews...</p>
            </div>
          ) : reviews.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No reviews yet. Be the first to share your experience!</p>
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((review) => (
                <Card key={review.id}>
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      {review.photo_url && (
                        <img
                          src={review.photo_url}
                          alt="Review"
                          className="w-24 h-24 object-cover rounded-lg"
                        />
                      )}
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold">{getDisplayName(review)}</h3>
                          {renderStars(review.rating, "w-4 h-4")}
                        </div>
                        <p className="text-sm text-muted-foreground mb-3">
                          {new Date(review.created_at).toLocaleDateString('en-US', {
                            year: 'numeric',
                            month: 'long',
                            day: 'numeric'
                          })}
                        </p>
                        <p className="text-foreground leading-relaxed">{review.comment}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Reviews;