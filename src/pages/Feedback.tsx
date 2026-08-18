import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Star, Upload, Image as ImageIcon } from "lucide-react";

interface Order {
  id: string;
  created_at: string;
  total_amount: number;
}

interface FeedbackItem {
  id: string;
  rating: number;
  comment: string;
  photo_url: string | null;
  created_at: string;
  order_id: string | null;
  is_anonymous: boolean;
  has_been_edited: boolean;
}

const Feedback = () => {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<string>("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [orders, setOrders] = useState<Order[]>([]);
  const [feedbackHistory, setFeedbackHistory] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [editingFeedback, setEditingFeedback] = useState<FeedbackItem | null>(null);
  const [existingFeedback, setExistingFeedback] = useState<Record<string, FeedbackItem>>({});
  const { toast } = useToast();
  const navigate = useNavigate();

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/login");
      return;
    }
    setUserId(session.user.id);
    loadOrders(session.user.id);
    loadFeedback(session.user.id);
  };

  const loadOrders = async (uid: string) => {
    const { data, error } = await supabase
      .from("orders")
      .select("id, created_at, total_amount, payment_status, status")
      .eq("user_id", uid)
      .eq("payment_status", "paid")
      .eq("status", "completed")
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading orders:", error);
      return;
    }
    setOrders(data || []);
  };

  const loadFeedback = async (uid: string) => {
    const { data, error } = await supabase
      .from("feedback")
      .select("*")
      .eq("user_id", uid)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error loading feedback:", error);
      return;
    }
    setFeedbackHistory(data || []);
    
    // Create a map of order_id to feedback for quick lookup
    const feedbackMap: Record<string, FeedbackItem> = {};
    (data || []).forEach(feedback => {
      if (feedback.order_id) {
        feedbackMap[feedback.order_id] = feedback;
      }
    });
    setExistingFeedback(feedbackMap);
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "File too large",
          description: "Please select an image under 5MB",
          variant: "destructive",
        });
        return;
      }
      setPhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
    }
  };

  const uploadPhoto = async (file: File, uid: string): Promise<string | null> => {
    const fileExt = file.name.split(".").pop();
    const fileName = `${uid}/${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from("feedback-photos")
      .upload(fileName, file);

    if (uploadError) {
      console.error("Error uploading photo:", uploadError);
      return null;
    }

    const { data } = supabase.storage
      .from("feedback-photos")
      .getPublicUrl(fileName);

    return data.publicUrl;
  };

  const handleOrderChange = (orderId: string) => {
    setSelectedOrder(orderId);
    
    // Check if feedback exists for this order
    const existing = existingFeedback[orderId];
    if (existing) {
      // Load existing feedback into form
      setEditingFeedback(existing);
      setRating(existing.rating);
      setComment(existing.comment);
      setPhotoPreview(existing.photo_url || "");
      setIsAnonymous(existing.is_anonymous);
    } else {
      // Reset form for new feedback
      setEditingFeedback(null);
      setRating(0);
      setComment("");
      setPhoto(null);
      setPhotoPreview("");
      setIsAnonymous(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!userId) {
      toast({
        title: "Error",
        description: "Please log in to submit feedback",
        variant: "destructive",
      });
      return;
    }

    if (rating === 0) {
      toast({
        title: "Rating required",
        description: "Please select a rating",
        variant: "destructive",
      });
      return;
    }

    if (!comment.trim()) {
      toast({
        title: "Comment required",
        description: "Please write your feedback",
        variant: "destructive",
      });
      return;
    }

    if (!selectedOrder) {
      toast({
        title: "Order required",
        description: "Please select a related order",
        variant: "destructive",
      });
      return;
    }

    // Check if editing and already edited
    if (editingFeedback && editingFeedback.has_been_edited) {
      toast({
        title: "Cannot edit",
        description: "You can only edit your feedback once",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    let photoUrl: string | null = editingFeedback?.photo_url || null;
    if (photo) {
      photoUrl = await uploadPhoto(photo, userId);
      if (!photoUrl) {
        toast({
          title: "Error",
          description: "Failed to upload photo. Please try again.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }
    }

    if (editingFeedback) {
      // Update existing feedback
      const { error } = await supabase
        .from("feedback")
        .update({
          rating,
          comment: comment.trim(),
          photo_url: photoUrl,
          is_anonymous: isAnonymous,
          has_been_edited: true,
        })
        .eq("id", editingFeedback.id);

      if (error) {
        console.error("Error updating feedback:", error);
        toast({
          title: "Error",
          description: "Failed to update feedback. Please try again.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      toast({
        title: "Updated!",
        description: "Your feedback has been updated successfully. You cannot edit it again.",
      });
    } else {
      // Create new feedback
      const { error } = await supabase.from("feedback").insert({
        user_id: userId,
        rating,
        comment: comment.trim(),
        photo_url: photoUrl,
        order_id: selectedOrder,
        is_anonymous: isAnonymous,
      });

      if (error) {
        console.error("Error submitting feedback:", error);
        toast({
          title: "Error",
          description: "Failed to submit feedback. Please try again.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      toast({
        title: "Thank you!",
        description: "Your feedback has been submitted successfully. You earned 5 points!",
      });
    }

    // Reset form
    setRating(0);
    setComment("");
    setSelectedOrder("");
    setPhoto(null);
    setPhotoPreview("");
    setIsAnonymous(false);
    setEditingFeedback(null);
    setLoading(false);

    // Reload feedback
    loadFeedback(userId);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-3xl font-bold mb-8">Share Your Feedback</h1>

          <Card className="mb-8">
            <CardHeader>
              <CardTitle>
                {editingFeedback ? "Edit Your Feedback" : "Submit Feedback"}
                {editingFeedback && !editingFeedback.has_been_edited && (
                  <span className="text-sm text-muted-foreground block mt-1">
                    You can edit this feedback one time
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <Label>Rating *</Label>
                  <div className="flex gap-2 mt-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoveredRating(star)}
                        onMouseLeave={() => setHoveredRating(0)}
                        className="transition-transform hover:scale-110"
                      >
                        <Star
                          className={`w-8 h-8 ${
                            star <= (hoveredRating || rating)
                              ? "fill-yellow-400 text-yellow-400"
                              : "text-gray-300"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <Label htmlFor="order">Related Order *</Label>
                  <Select value={selectedOrder} onValueChange={handleOrderChange}>
                    <SelectTrigger id="order">
                      <SelectValue placeholder="Select an order" />
                    </SelectTrigger>
                    <SelectContent>
                      {orders.length === 0 ? (
                        <div className="p-2 text-sm text-muted-foreground">
                          No eligible orders found. Only completed orders can be reviewed.
                        </div>
                      ) : (
                        orders.map((order) => {
                          const hasFeedback = existingFeedback[order.id];
                          return (
                            <SelectItem key={order.id} value={order.id}>
                              Order from {new Date(order.created_at).toLocaleDateString()} - $
                              {Number(order.total_amount).toFixed(2)}
                              {hasFeedback && " ✓ (Reviewed)"}
                            </SelectItem>
                          );
                        })
                      )}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="comment">Your Feedback *</Label>
                  <Textarea
                    id="comment"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your experience with us..."
                    className="mt-2 min-h-[120px]"
                    maxLength={1000}
                  />
                  <p className="text-sm text-muted-foreground mt-1">
                    {comment.length}/1000 characters
                  </p>
                </div>

                <div>
                  <Label htmlFor="photo">Add Photo (Optional)</Label>
                  <div className="mt-2">
                    <Input
                      id="photo"
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      className="hidden"
                    />
                    <Label
                      htmlFor="photo"
                      className="flex items-center justify-center gap-2 border-2 border-dashed rounded-lg p-6 cursor-pointer hover:border-primary transition-colors"
                    >
                      {photoPreview ? (
                        <img
                          src={photoPreview}
                          alt="Preview"
                          className="max-h-48 rounded"
                        />
                      ) : (
                        <>
                          <Upload className="w-6 h-6" />
                          <span>Click to upload photo (max 5MB)</span>
                        </>
                      )}
                    </Label>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox 
                    id="anonymous" 
                    checked={isAnonymous}
                    onCheckedChange={(checked) => setIsAnonymous(checked as boolean)}
                  />
                  <Label 
                    htmlFor="anonymous" 
                    className="text-sm font-normal cursor-pointer"
                  >
                    Post anonymously (your name will be hidden)
                  </Label>
                </div>

                <Button 
                  type="submit" 
                  disabled={loading || (editingFeedback && editingFeedback.has_been_edited)} 
                  className="w-full"
                >
                  {loading 
                    ? (editingFeedback ? "Updating..." : "Submitting...") 
                    : (editingFeedback 
                        ? (editingFeedback.has_been_edited ? "Already Edited" : "Update Feedback") 
                        : "Submit Feedback (+5 points)")}
                </Button>
              </form>
            </CardContent>
          </Card>

          {feedbackHistory.length > 0 && (
            <div>
              <h2 className="text-2xl font-bold mb-4">Your Previous Feedback</h2>
              <div className="space-y-4">
                {feedbackHistory.map((feedback) => (
                  <Card key={feedback.id}>
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-4">
                        {feedback.photo_url && (
                          <img
                            src={feedback.photo_url}
                            alt="Feedback"
                            className="w-24 h-24 object-cover rounded"
                          />
                        )}
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <div className="flex gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  className={`w-4 h-4 ${
                                    star <= feedback.rating
                                      ? "fill-yellow-400 text-yellow-400"
                                      : "text-gray-300"
                                  }`}
                                />
                              ))}
                            </div>
                            {feedback.is_anonymous && (
                              <span className="text-xs text-muted-foreground italic">
                                (Posted anonymously)
                              </span>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">
                            {new Date(feedback.created_at).toLocaleDateString()}
                          </p>
                          <p>{feedback.comment}</p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
};

export default Feedback;
