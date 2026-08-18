import { useState, useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { Send, Image, X, Loader2, Instagram, Zap } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface Message {
  id: string;
  order_id: string;
  user_id: string;
  message: string;
  is_admin: boolean;
  created_at: string;
  image_url?: string | null;
}

interface OrderChatProps {
  orderId: string;
  isAdmin: boolean;
  userId: string;
}

export const OrderChat = ({ orderId, isAdmin, userId }: OrderChatProps) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const { toast } = useToast();
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sendingRef = useRef(false);

  useEffect(() => {
    loadMessages();
    
    // Set up realtime subscription
    const channel = supabase
      .channel(`order-chat-${orderId}`, { config: { private: true } })
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'order_messages',
          filter: `order_id=eq.${orderId}`
        },
        async (payload) => {
          const [signed] = await signImageUrls([payload.new as Message]);
          setMessages((current) => [...current, signed]);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [orderId]);

  useEffect(() => {
    // Scroll to bottom when messages change
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  const signImageUrls = async (msgs: Message[]): Promise<Message[]> => {
    return Promise.all(
      msgs.map(async (m) => {
        if (!m.image_url) return m;
        // Extract path after '/chat-images/' if a full URL was stored
        const marker = '/chat-images/';
        let path = m.image_url;
        const idx = path.indexOf(marker);
        if (idx !== -1) path = path.substring(idx + marker.length);
        const { data } = await supabase.storage
          .from('chat-images')
          .createSignedUrl(path, 3600);
        return { ...m, image_url: data?.signedUrl ?? m.image_url };
      })
    );
  };

  const loadMessages = async () => {
    const { data, error } = await supabase
      .from('order_messages')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Error loading messages:', error);
      return;
    }

    const signed = await signImageUrls((data || []) as Message[]);
    setMessages(signed);
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: 'Error',
          description: 'Image must be less than 5MB',
          variant: 'destructive'
        });
        return;
      }
      setSelectedImage(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const clearSelectedImage = () => {
    setSelectedImage(null);
    setImagePreview(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const uploadImage = async (file: File): Promise<string | null> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${orderId}/${Date.now()}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
      .from('chat-images')
      .upload(fileName, file);

    if (uploadError) {
      console.error('Error uploading image:', uploadError);
      return null;
    }

    // Store the storage path; readers will mint short-lived signed URLs
    return fileName;
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() && !selectedImage) return;
    if (sendingRef.current) return;
    sendingRef.current = true;

    setLoading(true);
    let imageUrl: string | null = null;

    if (selectedImage) {
      setUploading(true);
      imageUrl = await uploadImage(selectedImage);
      setUploading(false);
      
      if (!imageUrl && selectedImage) {
        toast({
          title: 'Error',
          description: 'Failed to upload image',
          variant: 'destructive'
        });
        setLoading(false);
        return;
      }
    }

    const { error } = await supabase
      .from('order_messages')
      .insert({
        order_id: orderId,
        user_id: userId,
        message: newMessage.trim() || (imageUrl ? '📷 Image' : ''),
        is_admin: isAdmin,
        image_url: imageUrl
      });

    if (error) {
      console.error('Error sending message:', error);
      toast({
        title: 'Error',
        description: 'Failed to send message',
        variant: 'destructive'
      });
    } else {
      setNewMessage('');
      clearSelectedImage();
    }
    setLoading(false);
    sendingRef.current = false;
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Order Chat</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {!isAdmin && (
          <div className="rounded-lg border border-primary/30 bg-primary/5 p-3 sm:p-4 space-y-2">
            <div className="flex items-start gap-2">
              <Zap className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <p className="text-sm">
                <span className="font-semibold">Fastest way to reach us:</span> message us on Instagram for the quickest response.
              </p>
            </div>
            <a
              href="https://www.instagram.com/wynx_sonnyangels/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity"
            >
              <Instagram className="h-4 w-4" />
              @wynx_sonnyangels
            </a>
            <p className="text-xs text-muted-foreground">
              🌍 Ordering from outside the United States? DM us on Instagram to get a shipping quote before placing your order.
            </p>
          </div>
        )}
        <ScrollArea className="h-[400px] w-full rounded-md border p-4">
          <div className="space-y-4">
            {messages.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No messages yet. Start the conversation!
              </p>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.is_admin === isAdmin ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[80%] rounded-lg p-3 ${
                      msg.is_admin
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-muted'
                    }`}
                  >
                    {msg.image_url && (
                      <a href={msg.image_url} target="_blank" rel="noopener noreferrer">
                        <img 
                          src={msg.image_url} 
                          alt="Chat image" 
                          className="max-w-full rounded-md mb-2 cursor-pointer hover:opacity-90 transition-opacity"
                          style={{ maxHeight: '200px' }}
                        />
                      </a>
                    )}
                    {msg.message && msg.message !== '📷 Image' && (
                      <p className="text-sm break-words whitespace-pre-wrap">{msg.message}</p>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground mt-1">
                    {msg.is_admin ? 'Admin' : 'Customer'} •{' '}
                    {formatDistanceToNow(new Date(msg.created_at), {
                      addSuffix: true
                    })}
                  </span>
                </div>
              ))
            )}
            <div ref={scrollRef} />
          </div>
        </ScrollArea>

        {/* Image preview */}
        {imagePreview && (
          <div className="relative inline-block">
            <img 
              src={imagePreview} 
              alt="Preview" 
              className="max-h-24 rounded-md border"
            />
            <Button
              variant="destructive"
              size="icon"
              className="absolute -top-2 -right-2 h-6 w-6"
              onClick={clearSelectedImage}
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        )}

        <div className="flex gap-2">
          <Textarea
            placeholder="Type your message..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSendMessage();
              }
            }}
            className="min-h-[60px]"
          />
          
          {/* Image upload button - only for admins */}
          {isAdmin && (
            <>
              <input
                type="file"
                ref={fileInputRef}
                accept="image/*"
                onChange={handleImageSelect}
                className="hidden"
              />
              <Button
                variant="outline"
                size="icon"
                className="h-[60px] w-[60px]"
                onClick={() => fileInputRef.current?.click()}
                disabled={loading}
              >
                <Image className="h-4 w-4" />
              </Button>
            </>
          )}
          
          <Button
            onClick={handleSendMessage}
            disabled={loading || (!newMessage.trim() && !selectedImage)}
            size="icon"
            className="h-[60px] w-[60px]"
          >
            {uploading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};