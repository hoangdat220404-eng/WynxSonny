import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useToast } from '@/hooks/use-toast';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import { Edit, Package, Plus, Truck, Trash2, Upload, Image as ImageIcon, MessageSquare, Star, Ticket, Eye, EyeOff, CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { format } from 'date-fns';
import { OrderChat } from '@/components/OrderChat';

interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  image: string[] | null;
  category: string;
  stock_quantity: number;
  is_available: boolean;
  is_visible: boolean;
  is_best_seller?: boolean;
}

interface Feedback {
  id: string;
  user_id: string;
  rating: number;
  comment: string;
  photo_url: string | null;
  created_at: string;
  is_anonymous: boolean;
  customer_name?: string;
}

interface ProductVariant {
  id: string;
  product_id: string;
  variant_type: 'blind_box' | 'full_sealed_case' | 'full_unsealed_case' | 'full_package' | 'ready_to_ship' | 'pre_order' | 'design';
  variant_name?: string | null;
  price: number;
  stock_quantity: number;
  is_available: boolean;
  image?: string | null;
}

interface OrderItem {
  id: string;
  product_name: string;
  variant_type: string | null;
  quantity: number;
  price: number;
}

interface Order {
  id: string;
  user_id: string;
  total_amount: number;
  points_earned: number;
  status: string;
  payment_status: string;
  tracking_number: string | null;
  tracking_url: string | null;
  created_at: string;
  shipping_address?: string | null;
  shipping_city?: string | null;
  shipping_state?: string | null;
  shipping_zip?: string | null;
  shipping_country?: string | null;
  shipping_email?: string | null;
  shipping_phone?: string | null;
  items?: OrderItem[];
  customer_nickname?: string;
  customer_name?: string;
}

const Admin = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editStock, setEditStock] = useState(0);
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingProductFull, setEditingProductFull] = useState<Product | null>(null);
  const [editProductData, setEditProductData] = useState({
    name: '',
    description: '',
    price: '',
    category: 'original',
    stock_quantity: '',
  });
  const [showVariantsDialog, setShowVariantsDialog] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [variants, setVariants] = useState<ProductVariant[]>([]);
  const [editingVariant, setEditingVariant] = useState<ProductVariant | null>(null);
  const [variantStock, setVariantStock] = useState(0);
  const [variantPrice, setVariantPrice] = useState(0);
  const [variantName, setVariantName] = useState('');
  const [variantImageFile, setVariantImageFile] = useState<File | null>(null);
  const [variantImagePreview, setVariantImagePreview] = useState<string>('');
  const [showAddDesignDialog, setShowAddDesignDialog] = useState(false);
  const [newDesignName, setNewDesignName] = useState('');
  const [newDesignPrice, setNewDesignPrice] = useState('');
  const [orders, setOrders] = useState<Order[]>([]);
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [trackingUrl, setTrackingUrl] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');
  const [newProduct, setNewProduct] = useState({
    id: '',
    name: '',
    description: '',
    price: '',
    category: 'original',
    stock_quantity: '',
    image: ''
  });
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [imagePreviews, setImagePreviews] = useState<string[]>([]);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [editImageFiles, setEditImageFiles] = useState<File[]>([]);
  const [editImagePreviews, setEditImagePreviews] = useState<string[]>([]);
  const [siteImages, setSiteImages] = useState<any[]>([]);
  const [editingSiteImage, setEditingSiteImage] = useState<any | null>(null);
  const [siteImageFile, setSiteImageFile] = useState<File | null>(null);
  const [siteImagePreview, setSiteImagePreview] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<string>('all');
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<string>('all');
  const [orderDateFilter, setOrderDateFilter] = useState<'all' | 'today' | 'this_week' | 'this_month' | 'last_month' | 'custom'>('all');
  const [customDateFrom, setCustomDateFrom] = useState<Date | undefined>(undefined);
  const [customDateTo, setCustomDateTo] = useState<Date | undefined>(undefined);
  const [chatOrderId, setChatOrderId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [vouchers, setVouchers] = useState<any[]>([]);
  const [unreadMessages, setUnreadMessages] = useState<Record<string, number>>({});
  const [ordersWithMessages, setOrdersWithMessages] = useState<Set<string>>(new Set());
  const [messageStatus, setMessageStatus] = useState<Record<string, 'unread' | 'read' | 'replied'>>({});
  const [messageFilter, setMessageFilter] = useState<'all' | 'unread' | 'read' | 'replied'>('all');
  const [newVoucher, setNewVoucher] = useState({
    code: '',
    discount_amount: '',
    discount_percentage: '',
    usage_limit: '',
    expires_at: '',
    voucher_type: 'promo',
    minimum_spend: '',
    uses_per_account: '1'
  });
  const [editingVoucher, setEditingVoucher] = useState<any | null>(null);
  const [editVoucherData, setEditVoucherData] = useState({
    code: '',
    discount_amount: '',
    discount_percentage: '',
    usage_limit: '',
    expires_at: '',
    voucher_type: 'promo',
    is_used: false,
    used_count: '0',
    minimum_spend: '',
    uses_per_account: '1'
  });

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/login');
      return;
    }

    if (user) {
      // Verify admin status by checking user_roles table
      checkAdminStatus();
    }
  }, [user, authLoading]);

  // Listen for new orders and play notification sound
  useEffect(() => {
    if (!isAdmin) return;

    const channel = supabase
      .channel('new-orders', { config: { private: true } })
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'orders'
        },
        (payload) => {
          console.log('New order received:', payload);
          
          // Play notification sound
          const audio = new Audio('/notification.mp3');
          audio.play().catch(error => {
            console.error('Error playing notification sound:', error);
          });

          // Show toast notification
          toast({
            title: "New Order! 🎉",
            description: `Order #${payload.new.id.slice(0, 8)} received`,
          });

          // Reload orders to show the new one
          loadOrders();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAdmin]);

  // Listen for new customer messages
  useEffect(() => {
    if (!isAdmin) return;

    const channel = supabase
      .channel('customer-messages', { config: { private: true } })
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'order_messages',
          filter: 'is_admin=eq.false'
        },
        (payload: any) => {
          console.log('New customer message:', payload);
          const message = payload.new;
          
          // Don't notify if admin is currently viewing this chat
          if (chatOrderId !== message.order_id) {
            // Play notification sound
            const audio = new Audio('/notification.mp3');
            audio.play().catch(error => {
              console.error('Error playing notification sound:', error);
            });

            // Show toast notification
            toast({
              title: "New Customer Message 💬",
              description: `Order #${message.order_id.slice(0, 8)}`,
            });

            // Increment unread count and mark as unread
            setUnreadMessages(prev => ({
              ...prev,
              [message.order_id]: (prev[message.order_id] || 0) + 1
            }));
            setMessageStatus(prev => ({ ...prev, [message.order_id]: 'unread' }));
            setOrdersWithMessages(prev => {
              const next = new Set(prev);
              next.add(message.order_id);
              return next;
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [isAdmin, chatOrderId]);

  // Listen for admin messages to mark orders as replied
  useEffect(() => {
    if (!isAdmin) return;
    const channel = supabase
      .channel('admin-messages', { config: { private: true } })
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'order_messages', filter: 'is_admin=eq.true' },
        (payload: any) => {
          const message = payload.new;
          setMessageStatus(prev => ({ ...prev, [message.order_id]: 'replied' }));
          setUnreadMessages(prev => {
            const next = { ...prev };
            delete next[message.order_id];
            return next;
          });
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [isAdmin]);



  // Load initial message status (unread / read / replied) per order
  useEffect(() => {
    if (!isAdmin || orders.length === 0 || !user) return;

    const loadMessageStatus = async () => {
      const orderIds = orders.map((o) => o.id);

      // Fetch all messages for these orders in one query
      const { data: msgs } = await supabase
        .from('order_messages')
        .select('order_id, is_admin, created_at')
        .in('order_id', orderIds);

      // Fetch this admin's view timestamps
      const { data: views } = await supabase
        .from('admin_order_views')
        .select('order_id, last_viewed_at')
        .eq('admin_id', user.id)
        .in('order_id', orderIds);

      const viewMap = new Map<string, string>();
      (views || []).forEach((v: any) => viewMap.set(v.order_id, v.last_viewed_at));

      const lastCustomer = new Map<string, string>();
      const lastAdmin = new Map<string, string>();
      const withMessages = new Set<string>();

      (msgs || []).forEach((m: any) => {
        if (m.is_admin) {
          const cur = lastAdmin.get(m.order_id);
          if (!cur || m.created_at > cur) lastAdmin.set(m.order_id, m.created_at);
        } else {
          withMessages.add(m.order_id);
          const cur = lastCustomer.get(m.order_id);
          if (!cur || m.created_at > cur) lastCustomer.set(m.order_id, m.created_at);
        }
      });

      const status: Record<string, 'unread' | 'read' | 'replied'> = {};
      const counts: Record<string, number> = {};

      withMessages.forEach((id) => {
        const lc = lastCustomer.get(id)!;
        const la = lastAdmin.get(id);
        const lv = viewMap.get(id);
        if (la && la > lc) {
          status[id] = 'replied';
        } else if (lv && lv >= lc) {
          status[id] = 'read';
        } else {
          status[id] = 'unread';
          const thresholds = [la, lv].filter(Boolean) as string[];
          const threshold = thresholds.length ? thresholds.sort().slice(-1)[0] : undefined;
          const count = (msgs || []).filter(
            (m: any) => m.order_id === id && !m.is_admin && (!threshold || m.created_at > threshold)
          ).length;
          counts[id] = count;
        }
      });

      setMessageStatus(status);
      setUnreadMessages(counts);
      setOrdersWithMessages(withMessages);
    };

    loadMessageStatus();
  }, [isAdmin, orders.length, user?.id]);

  const checkAdminStatus = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('role', 'admin')
        .maybeSingle();

      if (error) {
        console.error('Error checking admin status:', error);
        setLoading(false);
        navigate('/');
        return;
      }

      if (data) {
        setIsAdmin(true);
        loadProducts();
        loadSiteImages();
        loadFeedback();
        loadOrders();
        loadVouchers();
      } else {
        toast({
          title: "Access Denied",
          description: "You don't have permission to access this page",
          variant: "destructive",
        });
        navigate('/');
      }
      setLoading(false);
    } catch (error) {
      console.error('Error verifying admin:', error);
      setLoading(false);
      navigate('/');
    }
  };

  const loadProducts = async () => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('name');

      if (error) throw error;
      setProducts(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const loadVariants = async (productId: string) => {
    try {
      const { data, error } = await supabase
        .from('product_variants')
        .select('*')
        .eq('product_id', productId)
        .order('variant_type');

      if (error) throw error;
      
      const typedVariants = (data || []).map(v => ({
        ...v,
        variant_type: v.variant_type as 'blind_box' | 'full_sealed_case' | 'full_unsealed_case' | 'ready_to_ship' | 'pre_order' | 'design'
      }));
      
      setVariants(typedVariants);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load variants",
        variant: "destructive"
      });
    }
  };

  const loadSiteImages = async () => {
    try {
      const { data, error } = await supabase
        .from('site_images')
        .select('*')
        .order('image_key');

      if (error) throw error;
      setSiteImages(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load site images",
        variant: "destructive"
      });
    }
  };

  const loadFeedback = async () => {
    try {
      const { data, error } = await supabase
        .from("feedback")
        .select(`
          *,
          profiles (
            first_name,
            last_name,
            nickname
          )
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const formattedFeedback = (data || []).map((item: any) => ({
        id: item.id,
        user_id: item.user_id,
        rating: item.rating,
        comment: item.comment,
        created_at: item.created_at,
        photo_url: item.photo_url,
        is_anonymous: item.is_anonymous,
        customer_name: item.profiles
          ? `${item.profiles.first_name || ""} ${item.profiles.last_name || ""}`.trim() || item.profiles.nickname || "Anonymous"
          : "Anonymous",
      }));

      setFeedback(formattedFeedback);
    } catch (error: any) {
      console.error("Error loading feedback:", error);
    }
  };

  const loadVouchers = async () => {
    try {
      const { data, error } = await supabase
        .from('vouchers')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setVouchers(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load vouchers",
        variant: "destructive"
      });
    }
  };

  const handleCreateVoucher = async () => {
    try {
      if (!newVoucher.code || (!newVoucher.discount_amount && !newVoucher.discount_percentage)) {
        toast({
          title: "Error",
          description: "Please fill in voucher code and either discount amount or percentage",
          variant: "destructive"
        });
        return;
      }

      const { error } = await supabase
        .from('vouchers')
        .insert([{
          code: newVoucher.code.toUpperCase(),
          discount_amount: newVoucher.discount_amount ? parseFloat(newVoucher.discount_amount) : null,
          discount_percentage: newVoucher.discount_percentage ? parseInt(newVoucher.discount_percentage) : 0,
          usage_limit: newVoucher.usage_limit ? parseInt(newVoucher.usage_limit) : null,
          expires_at: newVoucher.expires_at || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          voucher_type: newVoucher.voucher_type,
          user_id: null,
          minimum_spend: newVoucher.minimum_spend ? parseFloat(newVoucher.minimum_spend) : 0,
          uses_per_account: newVoucher.uses_per_account ? parseInt(newVoucher.uses_per_account) : 1,
        }]);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Voucher created successfully"
      });

      setNewVoucher({
        code: '',
        discount_amount: '',
        discount_percentage: '',
        usage_limit: '',
        expires_at: '',
        voucher_type: 'promo',
        minimum_spend: '',
        uses_per_account: '1'
      });
      loadVouchers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleDeleteVoucher = async (voucherId: string) => {
    if (!confirm('Are you sure you want to delete this voucher?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('vouchers')
        .delete()
        .eq('id', voucherId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Voucher deleted successfully"
      });

      loadVouchers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to delete voucher",
        variant: "destructive"
      });
    }
  };

  const handleEditVoucher = (voucher: any) => {
    setEditingVoucher(voucher);
    setEditVoucherData({
      code: voucher.code,
      discount_amount: voucher.discount_amount ? voucher.discount_amount.toString() : '',
      discount_percentage: voucher.discount_percentage ? voucher.discount_percentage.toString() : '',
      usage_limit: voucher.usage_limit ? voucher.usage_limit.toString() : '',
      expires_at: voucher.expires_at ? new Date(voucher.expires_at).toISOString().slice(0, 16) : '',
      voucher_type: voucher.voucher_type,
      is_used: voucher.is_used || false,
      used_count: voucher.used_count ? voucher.used_count.toString() : '0',
      minimum_spend: voucher.minimum_spend ? voucher.minimum_spend.toString() : '',
      uses_per_account: voucher.uses_per_account ? voucher.uses_per_account.toString() : '1'
    });
  };

  const handleSaveVoucherEdit = async () => {
    if (!editingVoucher) return;

    try {
      if (!editVoucherData.code || (!editVoucherData.discount_amount && !editVoucherData.discount_percentage)) {
        toast({
          title: "Error",
          description: "Please fill in voucher code and either discount amount or percentage",
          variant: "destructive"
        });
        return;
      }

      const { error } = await supabase
        .from('vouchers')
        .update({
          code: editVoucherData.code.toUpperCase(),
          discount_amount: editVoucherData.discount_amount ? parseFloat(editVoucherData.discount_amount) : null,
          discount_percentage: editVoucherData.discount_percentage ? parseInt(editVoucherData.discount_percentage) : 0,
          usage_limit: editVoucherData.usage_limit ? parseInt(editVoucherData.usage_limit) : null,
          expires_at: editVoucherData.expires_at || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
          voucher_type: editVoucherData.voucher_type,
          is_used: editVoucherData.is_used,
          used_count: editVoucherData.used_count ? parseInt(editVoucherData.used_count) : 0,
          minimum_spend: editVoucherData.minimum_spend ? parseFloat(editVoucherData.minimum_spend) : 0,
          uses_per_account: editVoucherData.uses_per_account ? parseInt(editVoucherData.uses_per_account) : 1
        })
        .eq('id', editingVoucher.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Voucher updated successfully"
      });

      setEditingVoucher(null);
      loadVouchers();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleImageUpload = async (imageKey: string, file: File) => {
    try {
      setUploadingImage(true);

      // Upload to storage
      const fileExt = file.name.split(".").pop();
      const fileName = `${imageKey}-${Date.now()}.${fileExt}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("product-images")
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from("product-images")
        .getPublicUrl(fileName);

      // Update site_images table
      const { error: updateError } = await supabase
        .from("site_images")
        .upsert({
          image_key: imageKey,
          image_url: publicUrl,
        });

      if (updateError) throw updateError;

      toast({
        title: "Success",
        description: "Image updated successfully",
      });

      loadSiteImages();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const handleDeleteFeedback = async (feedbackId: string) => {
    if (!confirm('Are you sure you want to delete this review? This action cannot be undone.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('feedback')
        .delete()
        .eq('id', feedbackId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Review deleted successfully"
      });

      loadFeedback();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to delete review",
        variant: "destructive"
      });
    }
  };

  const toggleBestSeller = async (productId: string, currentValue: boolean) => {
    try {
      const { error } = await supabase
        .from('products')
        .update({ is_best_seller: !currentValue })
        .eq('id', productId);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Product ${!currentValue ? 'marked as' : 'removed from'} best seller`
      });

      loadProducts();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to update best seller status",
        variant: "destructive"
      });
    }
  };

  const loadOrders = async () => {
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
          *,
          order_items (
            id,
            product_name,
            variant_type,
            quantity,
            price
          )
        `)
        .order('created_at', { ascending: false });

      if (error) throw error;

      const ordersWithDetails = await Promise.all(
        (data || []).map(async (order) => {
          const { data: profile } = await supabase
            .from('profiles')
            .select('first_name, last_name, nickname')
            .eq('user_id', order.user_id)
            .single();

          return {
            ...order,
            items: order.order_items || [],
            customer_name: profile 
              ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Unknown'
              : 'Unknown',
            customer_nickname: profile?.nickname || null,
          };
        })
      );

      setOrders(ordersWithDetails);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to load orders",
        variant: "destructive"
      });
    }
  };

  const toggleProductVisibility = async (productId: string, currentVisibility: boolean) => {
    try {
      const { error } = await supabase
        .from('products')
        .update({ is_visible: !currentVisibility })
        .eq('id', productId);

      if (error) throw error;

      toast({
        title: "Success",
        description: `Product ${!currentVisibility ? 'is now visible' : 'is now hidden'}`
      });

      loadProducts();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to update visibility",
        variant: "destructive"
      });
    }
  };

  const handleManageVariants = (product: Product) => {
    setSelectedProduct(product);
    setShowVariantsDialog(true);
    loadVariants(product.id);
  };

  const handleOpenEditDialog = (product: Product) => {
    setEditingProductFull(product);
    setEditProductData({
      name: product.name,
      description: product.description || '',
      price: product.price.toString(),
      category: product.category,
      stock_quantity: product.stock_quantity.toString(),
    });
    setEditImagePreviews(Array.isArray(product.image) ? product.image : product.image ? [product.image] : []);
    setShowEditDialog(true);
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!confirm('Are you sure you want to delete this product? This action cannot be undone.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Product deleted successfully"
      });

      loadProducts();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to delete product",
        variant: "destructive"
      });
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (!confirm('Are you sure you want to delete this order? This action cannot be undone.')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('orders')
        .delete()
        .eq('id', orderId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Order deleted successfully"
      });

      loadOrders();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to delete order",
        variant: "destructive"
      });
    }
  };

  const removeEditImage = (index: number) => {
    setEditImagePreviews(prev => prev.filter((_, i) => i !== index));
    setEditImageFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleEditImageFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditImagePreviews(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
    
    setEditImageFiles(prev => [...prev, ...files]);
  };

  const handleUpdateStock = async () => {
    if (!editingProduct) return;

    try {
      const isAvailable = editStock > 0;
      
      const updates: any = {
        stock_quantity: editStock,
        is_available: isAvailable,
        updated_at: new Date().toISOString(),
      };

      if (editImageFiles.length > 0) {
        const uploadedUrls = await Promise.all(
          editImageFiles.map(async (file) => {
            const fileExt = file.name.split('.').pop();
            const fileName = `${editingProduct.id}-${Date.now()}-${Math.random()}.${fileExt}`;
            
            const { error: uploadError, data } = await supabase.storage
              .from('product-images')
              .upload(fileName, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
              .from('product-images')
              .getPublicUrl(fileName);

            return publicUrl;
          })
        );

        const existingImages = editImagePreviews.filter(preview => preview.startsWith('http'));
        updates.image = [...existingImages, ...uploadedUrls];
      }

      const { error } = await supabase
        .from('products')
        .update(updates)
        .eq('id', editingProduct.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Stock updated successfully"
      });

      setEditingProduct(null);
      setEditImageFiles([]);
      setEditImagePreviews([]);
      loadProducts();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const removeImage = (index: number) => {
    setImagePreviews(prev => prev.filter((_, i) => i !== index));
    setImageFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleImageFilesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    
    files.forEach(file => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreviews(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
    
    setImageFiles(prev => [...prev, ...files]);
  };

  const handleAddProduct = async () => {
    try {
      if (!newProduct.name || !newProduct.price) {
        toast({
          title: "Error",
          description: "Please fill in all required fields",
          variant: "destructive"
        });
        return;
      }

      const productId = newProduct.name.toLowerCase().replace(/\s+/g, '-') + '-' + Date.now();

      let imageUrls: string[] = [];
      if (imageFiles.length > 0) {
        imageUrls = await Promise.all(
          imageFiles.map(async (file) => {
            const fileExt = file.name.split('.').pop();
            const fileName = `${productId}-${Date.now()}-${Math.random()}.${fileExt}`;
            
            const { error: uploadError } = await supabase.storage
              .from('product-images')
              .upload(fileName, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
              .from('product-images')
              .getPublicUrl(fileName);

            return publicUrl;
          })
        );
      }

      const { error } = await supabase
        .from('products')
        .insert([{
          id: productId,
          name: newProduct.name,
          description: newProduct.description,
          price: parseFloat(newProduct.price),
          category: newProduct.category,
          stock_quantity: parseInt(newProduct.stock_quantity) || 0,
          image: imageUrls,
          is_available: parseInt(newProduct.stock_quantity) > 0,
          is_visible: true,
        }]);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Product added successfully"
      });

      setShowAddDialog(false);
      setNewProduct({
        id: '',
        name: '',
        description: '',
        price: '',
        category: 'original',
        stock_quantity: '',
        image: ''
      });
      setImageFiles([]);
      setImagePreviews([]);
      loadProducts();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleDeleteProductImage = async (imageUrl: string) => {
    if (!editingProductFull) return;

    try {
      const currentImages = Array.isArray(editingProductFull.image) 
        ? editingProductFull.image 
        : editingProductFull.image ? [editingProductFull.image] : [];
      
      const updatedImages = currentImages.filter(img => img !== imageUrl);

      const { error } = await supabase
        .from('products')
        .update({ image: updatedImages })
        .eq('id', editingProductFull.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Image deleted successfully"
      });

      setEditImagePreviews(updatedImages);
      setEditingProductFull({ ...editingProductFull, image: updatedImages });
      loadProducts();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to delete image",
        variant: "destructive"
      });
    }
  };

  const handleSaveProductEdit = async () => {
    if (!editingProductFull) return;

    try {
      let imageUrls: string[] = editImagePreviews.filter(preview => preview.startsWith('http'));

      if (editImageFiles.length > 0) {
        const uploadedUrls = await Promise.all(
          editImageFiles.map(async (file) => {
            const fileExt = file.name.split('.').pop();
            const fileName = `${editingProductFull.id}-${Date.now()}-${Math.random()}.${fileExt}`;
            
            const { error: uploadError } = await supabase.storage
              .from('product-images')
              .upload(fileName, file);

            if (uploadError) throw uploadError;

            const { data: { publicUrl } } = supabase.storage
              .from('product-images')
              .getPublicUrl(fileName);

            return publicUrl;
          })
        );
        imageUrls = [...imageUrls, ...uploadedUrls];
      }

      const stockQuantity = parseInt(editProductData.stock_quantity);
      const { error } = await supabase
        .from('products')
        .update({
          name: editProductData.name,
          description: editProductData.description,
          price: parseFloat(editProductData.price),
          category: editProductData.category,
          stock_quantity: stockQuantity,
          image: imageUrls,
          is_available: stockQuantity > 0,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingProductFull.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Product updated successfully"
      });

      setShowEditDialog(false);
      setEditingProductFull(null);
      setEditImageFiles([]);
      setEditImagePreviews([]);
      loadProducts();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  const handleAddVariant = async (variantType: 'blind_box' | 'full_sealed_case' | 'full_unsealed_case' | 'full_package' | 'ready_to_ship' | 'pre_order') => {
    if (!selectedProduct) return;

    try {
      const { error } = await supabase
        .from('product_variants')
        .insert([{
          product_id: selectedProduct.id,
          variant_type: variantType,
          price: selectedProduct.price,
          stock_quantity: 0,
          is_available: false,
        }]);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Variant added successfully"
      });

      loadVariants(selectedProduct.id);
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to add variant",
        variant: "destructive"
      });
    }
  };

  const handleAddDesignVariant = async () => {
    if (!selectedProduct || !newDesignName || !newDesignPrice) {
      toast({
        title: "Error",
        description: "Please fill in design name and price",
        variant: "destructive"
      });
      return;
    }

    // Validate and sanitize price input
    const sanitizedPriceStr = newDesignPrice
      .toString()
      .replace(/[^0-9.,]/g, '') // remove currency symbols and letters
      .replace(',', '.'); // support locales using comma
    const priceNumber = parseFloat(sanitizedPriceStr);

    if (!isFinite(priceNumber) || priceNumber < 0) {
      toast({
        title: "Invalid price",
        description: "Enter a valid non-negative number (e.g., 29.99)",
        variant: "destructive"
      });
      return;
    }

    // Optional image validation (max 5MB)
    if (variantImageFile && variantImageFile.size > 5 * 1024 * 1024) {
      toast({
        title: "Image too large",
        description: "Please upload an image smaller than 5MB",
        variant: "destructive"
      });
      return;
    }

    try {
      let imageUrl = null as string | null;
      if (variantImageFile) {
        const fileExt = variantImageFile.name.split('.').pop();
        const fileName = `${selectedProduct.id}-design-${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('product-images')
          .upload(fileName, variantImageFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('product-images')
          .getPublicUrl(fileName);

        imageUrl = publicUrl;
      }

      // Prevent duplicate design names for this product (case-insensitive)
      const exists = variants.some(
        (v) => v.product_id === selectedProduct.id &&
          v.variant_type.toLowerCase() === newDesignName.trim().toLowerCase()
      );
      if (exists) {
        toast({
          title: "Duplicate design",
          description: "This design name already exists for this product.",
          variant: "destructive",
        });
        return;
      }

      const { error } = await supabase
        .from('product_variants')
        .insert([
          {
            product_id: selectedProduct.id,
            // Use the design name as variant_type to satisfy unique (product_id, variant_type)
            variant_type: newDesignName.trim(),
            price: priceNumber,
            stock_quantity: 0,
            is_available: false,
            image: imageUrl,
          }
        ]);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Design variant added successfully"
      });

      setShowAddDesignDialog(false);
      setNewDesignName('');
      setNewDesignPrice('');
      setVariantImageFile(null);
      setVariantImagePreview('');
      loadVariants(selectedProduct.id);
    } catch (error: any) {
      toast({
        title: "Failed to add design variant",
        description: error?.message ?? 'Please try again',
        variant: "destructive"
      });
    }
  };

  const handleDeleteVariantImage = async (variantId: string) => {
    try {
      const { error } = await supabase
        .from('product_variants')
        .update({ image: null })
        .eq('id', variantId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Image deleted successfully"
      });

      if (selectedProduct) {
        loadVariants(selectedProduct.id);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to delete image",
        variant: "destructive"
      });
    }
  };

  const handleDeleteVariant = async (variantId: string) => {
    if (!selectedProduct) return;

    try {
      const { error } = await supabase
        .from('product_variants')
        .delete()
        .eq('id', variantId);

      if (error) throw error;

      const { data: variantsData } = await supabase
        .from('product_variants')
        .select('stock_quantity')
        .eq('product_id', selectedProduct.id);

      const totalStock = (variantsData || []).reduce((sum, v) => sum + v.stock_quantity, 0);

      await supabase
        .from('products')
        .update({
          stock_quantity: totalStock,
          is_available: totalStock > 0,
          updated_at: new Date().toISOString(),
        })
        .eq('id', selectedProduct.id);

      toast({
        title: "Success",
        description: "Variant deleted successfully"
      });

      loadVariants(selectedProduct.id);
      loadProducts();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to delete variant",
        variant: "destructive"
      });
    }
  };

  const handleUpdateVariant = async () => {
    if (!editingVariant || !selectedProduct) return;

    try {
      let imageUrl = editingVariant.image;
      if (variantImageFile) {
        const fileExt = variantImageFile.name.split('.').pop();
        const fileName = `${selectedProduct.id}-variant-${Date.now()}.${fileExt}`;
        
        const { error: uploadError } = await supabase.storage
          .from('product-images')
          .upload(fileName, variantImageFile);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('product-images')
          .getPublicUrl(fileName);

        imageUrl = publicUrl;
      }

      const updateData: any = {
        price: variantPrice,
        stock_quantity: variantStock,
        is_available: variantStock > 0,
        image: imageUrl,
        updated_at: new Date().toISOString(),
      };

      // Only update variant_name for design variants
      if (editingVariant.variant_type === 'design') {
        updateData.variant_name = variantName;
      }

      const { error } = await supabase
        .from('product_variants')
        .update(updateData)
        .eq('id', editingVariant.id);

      if (error) throw error;

      const { data: variantsData } = await supabase
        .from('product_variants')
        .select('stock_quantity')
        .eq('product_id', selectedProduct.id);

      const totalStock = (variantsData || []).reduce((sum, v) => sum + v.stock_quantity, 0);

      await supabase
        .from('products')
        .update({
          stock_quantity: totalStock,
          is_available: totalStock > 0,
          updated_at: new Date().toISOString(),
        })
        .eq('id', selectedProduct.id);

      toast({
        title: "Success",
        description: "Variant updated successfully"
      });

      setEditingVariant(null);
      setVariantImageFile(null);
      setVariantImagePreview('');
      loadVariants(selectedProduct.id);
      loadProducts();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to update variant",
        variant: "destructive"
      });
    }
  };

  const handleUpdateTracking = async () => {
    if (!editingOrder) return;

    try {
      const { error } = await supabase
        .from('orders')
        .update({
          status: orderStatus,
          payment_status: paymentStatus,
          tracking_number: trackingNumber || null,
          tracking_url: trackingUrl || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', editingOrder.id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Order updated successfully"
      });

      setEditingOrder(null);
      loadOrders();
    } catch (error: any) {
      toast({
        title: "Error",
        description: "Failed to update order",
        variant: "destructive"
      });
    }
  };

  const handleSiteImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSiteImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setSiteImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpdateSiteImage = async (imageId: string) => {
    if (!siteImageFile || !editingSiteImage) return;

    try {
      setUploadingImage(true);

      const fileExt = siteImageFile.name.split('.').pop();
      const fileName = `${editingSiteImage.image_key}-${Date.now()}.${fileExt}`;
      
      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(fileName, siteImageFile);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('product-images')
        .getPublicUrl(fileName);

      const { error: updateError } = await supabase
        .from('site_images')
        .update({
          image_url: publicUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', imageId);

      if (updateError) throw updateError;

      toast({
        title: "Success",
        description: "Image updated successfully"
      });

      setEditingSiteImage(null);
      setSiteImageFile(null);
      setSiteImagePreview('');
      loadSiteImages();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setUploadingImage(false);
    }
  };

  const isOrderInDateRange = (createdAt: string) => {
    if (orderDateFilter === 'all') return true;

    const orderDate = new Date(createdAt);
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (orderDateFilter === 'today') {
      const tomorrowStart = new Date(todayStart);
      tomorrowStart.setDate(todayStart.getDate() + 1);
      return orderDate >= todayStart && orderDate < tomorrowStart;
    }

    if (orderDateFilter === 'this_week') {
      const weekStart = new Date(todayStart);
      weekStart.setDate(todayStart.getDate() - todayStart.getDay());
      return orderDate >= weekStart;
    }

    if (orderDateFilter === 'this_month') {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      return orderDate >= monthStart;
    }

    if (orderDateFilter === 'last_month') {
      const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      return orderDate >= lastMonthStart && orderDate < thisMonthStart;
    }

    if (orderDateFilter === 'custom') {
      if (customDateFrom && customDateTo) {
        const fromStart = new Date(customDateFrom.getFullYear(), customDateFrom.getMonth(), customDateFrom.getDate());
        const toEnd = new Date(customDateTo.getFullYear(), customDateTo.getMonth(), customDateTo.getDate() + 1);
        return orderDate >= fromStart && orderDate < toEnd;
      }
      if (customDateFrom) {
        const fromStart = new Date(customDateFrom.getFullYear(), customDateFrom.getMonth(), customDateFrom.getDate());
        return orderDate >= fromStart;
      }
      if (customDateTo) {
        const toEnd = new Date(customDateTo.getFullYear(), customDateTo.getMonth(), customDateTo.getDate() + 1);
        return orderDate < toEnd;
      }
    }

    return true;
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

  if (!isAdmin) {
    return null;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <main className="flex-1 container mx-auto px-4 py-16">
        <Tabs defaultValue="inventory" className="w-full">
          <TabsList className="grid w-full max-w-5xl mx-auto grid-cols-5 mb-8">
            <TabsTrigger value="inventory">
              <Package className="h-4 w-4 mr-2" />
              Inventory
            </TabsTrigger>
            <TabsTrigger value="orders">
              <Truck className="h-4 w-4 mr-2" />
              Orders
            </TabsTrigger>
            <TabsTrigger value="vouchers">
              <Ticket className="h-4 w-4 mr-2" />
              Vouchers
            </TabsTrigger>
            <TabsTrigger value="feedback">
              <MessageSquare className="h-4 w-4 mr-2" />
              Reviews
            </TabsTrigger>
            <TabsTrigger value="site-images">
              <ImageIcon className="h-4 w-4 mr-2" />
              Site Images
            </TabsTrigger>
          </TabsList>

          <TabsContent value="inventory">
            <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-6 w-6" />
                  Inventory Management
                </CardTitle>
                <CardDescription>Manage product stock levels and availability</CardDescription>
              </div>
              <Button onClick={() => setShowAddDialog(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Product
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <div className="mb-6 flex justify-between items-center">
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={selectedCategory === 'all' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory('all')}
                >
                  All Products
                </Button>
                <Button
                  variant={selectedCategory === 'original' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory('original')}
                >
                  Original
                </Button>
                <Button
                  variant={selectedCategory === 'custom' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory('custom')}
                >
                  Custom
                </Button>
                <Button
                  variant={selectedCategory === 'opened' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory('opened')}
                >
                  Opened
                </Button>
                <Button
                  variant={selectedCategory === 'popmart' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory('popmart')}
                >
                  Pop Mart
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  variant={stockFilter === 'all' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStockFilter('all')}
                >
                  All Stock
                </Button>
                <Button
                  variant={stockFilter === 'in_stock' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStockFilter('in_stock')}
                >
                  In Stock
                </Button>
                <Button
                  variant={stockFilter === 'out_of_stock' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setStockFilter('out_of_stock')}
                >
                  Out of Stock
                </Button>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    try {
                      const { error } = await supabase
                        .from('products')
                        .update({ is_visible: true })
                        .neq('id', '');
                      
                      if (error) throw error;
                      
                      toast({
                        title: "Success",
                        description: "All products are now visible",
                      });
                      
                      loadProducts();
                    } catch (error) {
                      console.error('Error showing all products:', error);
                      toast({
                        title: "Error",
                        description: "Failed to update product visibility",
                        variant: "destructive",
                      });
                    }
                  }}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  Show All
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    try {
                      const { error } = await supabase
                        .from('products')
                        .update({ is_visible: false })
                        .neq('id', '');
                      
                      if (error) throw error;
                      
                      toast({
                        title: "Success",
                        description: "All products are now hidden",
                      });
                      
                      loadProducts();
                    } catch (error) {
                      console.error('Error hiding all products:', error);
                      toast({
                        title: "Error",
                        description: "Failed to update product visibility",
                        variant: "destructive",
                      });
                    }
                  }}
                >
                  <EyeOff className="h-4 w-4 mr-2" />
                  Hide All
                </Button>
              </div>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Best Seller</TableHead>
                  <TableHead>Visibility</TableHead>
                  <TableHead>Variants</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products
                  .filter(product => selectedCategory === 'all' || product.category === selectedCategory)
                  .filter(product => stockFilter === 'all' || (stockFilter === 'in_stock' ? product.stock_quantity > 0 : product.stock_quantity === 0))
                  .map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="font-medium">{product.name}</TableCell>
                    <TableCell>{product.category}</TableCell>
                    <TableCell>${product.price}</TableCell>
                    <TableCell>
                      <span className={product.stock_quantity === 0 ? 'text-destructive font-semibold' : ''}>
                        {product.stock_quantity}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                        product.is_available 
                          ? 'bg-green-100 text-green-800' 
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {product.is_available ? 'Available' : 'Out of Stock'}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleBestSeller(product.id, product.is_best_seller || false)}
                        className="gap-2"
                      >
                        {product.is_best_seller ? '⭐ Best Seller' : '☆ Regular'}
                      </Button>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => toggleProductVisibility(product.id, product.is_visible)}
                        className="gap-2"
                      >
                        {product.is_visible ? '👁️ Visible' : '🙈 Hidden'}
                      </Button>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleManageVariants(product)}
                      >
                        Manage Variants
                      </Button>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => handleOpenEditDialog(product)}
                        >
                          <Edit className="h-4 w-4 mr-2" />
                          Edit
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setEditingProduct(product);
                            setEditStock(product.stock_quantity);
                          }}
                        >
                          <Package className="h-4 w-4 mr-2" />
                          Stock
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => handleDeleteProduct(product.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
          </TabsContent>

          <TabsContent value="orders">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="h-6 w-6" />
                  Order Management
                </CardTitle>
                <CardDescription>View and manage customer orders and shipping</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-4">
                    <Label htmlFor="payment-filter" className="whitespace-nowrap">Payment Status:</Label>
                    <Select value={paymentStatusFilter} onValueChange={setPaymentStatusFilter}>
                      <SelectTrigger id="payment-filter" className="w-[200px]">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Payments</SelectItem>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="paid">Paid</SelectItem>
                        <SelectItem value="failed">Failed</SelectItem>
                        <SelectItem value="refunded">Refunded</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Label className="whitespace-nowrap mr-1">Date:</Label>
                    <Button variant={orderDateFilter === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setOrderDateFilter('all')}>
                      All
                    </Button>
                    <Button variant={orderDateFilter === 'today' ? 'default' : 'outline'} size="sm" onClick={() => setOrderDateFilter('today')}>
                      Today
                    </Button>
                    <Button variant={orderDateFilter === 'this_week' ? 'default' : 'outline'} size="sm" onClick={() => setOrderDateFilter('this_week')}>
                      This Week
                    </Button>
                    <Button variant={orderDateFilter === 'this_month' ? 'default' : 'outline'} size="sm" onClick={() => setOrderDateFilter('this_month')}>
                      This Month
                    </Button>
                    <Button variant={orderDateFilter === 'last_month' ? 'default' : 'outline'} size="sm" onClick={() => setOrderDateFilter('last_month')}>
                      Last Month
                    </Button>
                    <Button variant={orderDateFilter === 'custom' ? 'default' : 'outline'} size="sm" onClick={() => setOrderDateFilter('custom')}>
                      Custom Range
                    </Button>
                  </div>

                  {orderDateFilter === 'custom' && (
                    <div className="flex flex-wrap items-center gap-2">
                      <Label className="whitespace-nowrap mr-1">From:</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" size="sm" className={cn("w-[150px] justify-start text-left font-normal", !customDateFrom && "text-muted-foreground")}>
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {customDateFrom ? format(customDateFrom, "MMM dd, yyyy") : "Start date"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar mode="single" selected={customDateFrom} onSelect={setCustomDateFrom} initialFocus className="p-3 pointer-events-auto" />
                        </PopoverContent>
                      </Popover>
                      <Label className="whitespace-nowrap mr-1">To:</Label>
                      <Popover>
                        <PopoverTrigger asChild>
                          <Button variant="outline" size="sm" className={cn("w-[150px] justify-start text-left font-normal", !customDateTo && "text-muted-foreground")}>
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {customDateTo ? format(customDateTo, "MMM dd, yyyy") : "End date"}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                          <Calendar mode="single" selected={customDateTo} onSelect={setCustomDateTo} initialFocus className="p-3 pointer-events-auto" />
                        </PopoverContent>
                      </Popover>
                      {(customDateFrom || customDateTo) && (
                        <Button variant="ghost" size="sm" onClick={() => { setCustomDateFrom(undefined); setCustomDateTo(undefined); }}>
                          Clear
                        </Button>
                      )}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <Label className="whitespace-nowrap mr-1">Messages:</Label>
                    <Button variant={messageFilter === 'all' ? 'default' : 'outline'} size="sm" onClick={() => setMessageFilter('all')}>
                      All
                    </Button>
                    <Button variant={messageFilter === 'unread' ? 'default' : 'outline'} size="sm" onClick={() => setMessageFilter('unread')}>
                      Unread ({Object.values(messageStatus).filter(s => s === 'unread').length})
                    </Button>
                    <Button variant={messageFilter === 'read' ? 'default' : 'outline'} size="sm" onClick={() => setMessageFilter('read')}>
                      Read ({Object.values(messageStatus).filter(s => s === 'read').length})
                    </Button>
                    <Button variant={messageFilter === 'replied' ? 'default' : 'outline'} size="sm" onClick={() => setMessageFilter('replied')}>
                      Replied ({Object.values(messageStatus).filter(s => s === 'replied').length})
                    </Button>
                  </div>
                </div>
                <Table>
                  <TableHeader>
                    <TableRow>
                  <TableHead>Order ID</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Date</TableHead>
                  <TableHead>Order Details</TableHead>
                  <TableHead>Shipping Address</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Order Status</TableHead>
                  <TableHead>Payment</TableHead>
                  <TableHead>Tracking</TableHead>
                  <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {orders
                      .filter(order => paymentStatusFilter === 'all' || order.payment_status === paymentStatusFilter)
                      .filter(order => isOrderInDateRange(order.created_at))
                      .filter(order => {
                        if (messageFilter === 'all') return true;
                        return messageStatus[order.id] === messageFilter;
                      })
                      .map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-mono text-xs">
                          {order.id.slice(0, 8)}
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{order.customer_name || 'Unknown'}</div>
                            {order.customer_nickname && (
                              <div className="text-xs text-muted-foreground">@{order.customer_nickname}</div>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          {format(new Date(order.created_at), 'MMM d, yyyy')}
                        </TableCell>
                        <TableCell>
                          <div className="max-w-xs">
                            {order.items && order.items.length > 0 ? (
                              <div className="space-y-1">
                                {order.items.map((item, idx) => (
                                  <div key={idx} className="text-xs">
                                    <span className="font-medium">{item.quantity}x</span> {item.product_name}
                                    {item.variant_type && (
                                      <span className="text-muted-foreground"> ({item.variant_type})</span>
                                    )}
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <span className="text-xs text-muted-foreground">No items</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="max-w-xs text-xs">
                            {order.shipping_address ? (
                              <>
                                <div>{order.shipping_address}</div>
                                <div>
                                  {order.shipping_city}
                                  {order.shipping_state && `, ${order.shipping_state}`}
                                  {' '}{order.shipping_zip}
                                </div>
                                {order.shipping_country && <div>{order.shipping_country}</div>}
                                {order.shipping_email && (
                                  <div className="mt-1 text-muted-foreground">📧 {order.shipping_email}</div>
                                )}
                                {order.shipping_phone && (
                                  <div className="text-muted-foreground">📱 {order.shipping_phone}</div>
                                )}
                              </>
                            ) : (
                              <span className="text-muted-foreground">No address</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="font-semibold">
                          ${Number(order.total_amount).toFixed(2)}
                        </TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            order.status === 'shipped' 
                              ? 'bg-blue-100 text-blue-800'
                              : order.status === 'completed'
                              ? 'bg-green-100 text-green-800'
                              : order.status === 'cancelled'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {order.status}
                          </span>
                        </TableCell>
                        <TableCell>
                          <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                            order.payment_status === 'paid' 
                              ? 'bg-green-100 text-green-800'
                              : order.payment_status === 'failed'
                              ? 'bg-red-100 text-red-800'
                              : order.payment_status === 'refunded'
                              ? 'bg-gray-100 text-gray-800'
                              : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {order.payment_status}
                          </span>
                        </TableCell>
                        <TableCell>
                          {order.tracking_number ? (
                            <span className="text-xs font-mono">{order.tracking_number}</span>
                          ) : (
                            <span className="text-muted-foreground text-xs">No tracking</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                              setEditingOrder(order);
                              setTrackingNumber(order.tracking_number || '');
                              setTrackingUrl(order.tracking_url || '');
                              setOrderStatus(order.status);
                              setPaymentStatus(order.payment_status);
                              }}
                            >
                              <Edit className="h-4 w-4 mr-2" />
                              Update
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={async () => {
                                setChatOrderId(order.id);
                                // Clear unread count when opening chat
                                setUnreadMessages(prev => {
                                  const updated = { ...prev };
                                  delete updated[order.id];
                                  return updated;
                                });
                                // Mark as read (unless already replied)
                                setMessageStatus(prev => {
                                  if (prev[order.id] === 'replied') return prev;
                                  if (!ordersWithMessages.has(order.id)) return prev;
                                  return { ...prev, [order.id]: 'read' };
                                });
                                // Record the view timestamp for this admin
                                if (user) {
                                  await supabase
                                    .from('admin_order_views')
                                    .upsert(
                                      { admin_id: user.id, order_id: order.id, last_viewed_at: new Date().toISOString() },
                                      { onConflict: 'admin_id,order_id' }
                                    );
                                }
                              }}
                              className="relative"
                            >
                              <MessageSquare className="h-4 w-4 mr-2" />
                              Chat
                              {unreadMessages[order.id] > 0 && (
                                <Badge 
                                  variant="destructive" 
                                  className="absolute -top-2 -right-2 h-5 w-5 flex items-center justify-center p-0 text-xs"
                                >
                                  {unreadMessages[order.id]}
                                </Badge>
                              )}
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDeleteOrder(order.id)}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="vouchers">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Ticket className="h-6 w-6" />
                  Voucher Management
                </CardTitle>
                <CardDescription>Create and manage discount vouchers</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="border rounded-lg p-4 space-y-4">
                  <h3 className="font-semibold">Create New Voucher</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="voucher-code">Voucher Code *</Label>
                      <Input
                        id="voucher-code"
                        placeholder="e.g., SUMMER20"
                        value={newVoucher.code}
                        onChange={(e) => setNewVoucher({ ...newVoucher, code: e.target.value.toUpperCase() })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="discount-amount">Discount Amount ($)</Label>
                      <Input
                        id="discount-amount"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="e.g., 10.00"
                        value={newVoucher.discount_amount}
                        onChange={(e) => setNewVoucher({ ...newVoucher, discount_amount: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="discount-percentage">Discount Percentage (%)</Label>
                      <Input
                        id="discount-percentage"
                        type="number"
                        min="0"
                        max="100"
                        placeholder="e.g., 20"
                        value={newVoucher.discount_percentage}
                        onChange={(e) => setNewVoucher({ ...newVoucher, discount_percentage: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="usage-limit">Usage Limit</Label>
                      <Input
                        id="usage-limit"
                        type="number"
                        min="1"
                        placeholder="e.g., 1 (leave empty for unlimited)"
                        value={newVoucher.usage_limit}
                        onChange={(e) => setNewVoucher({ ...newVoucher, usage_limit: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="expires-at">Expiration Date</Label>
                      <Input
                        id="expires-at"
                        type="datetime-local"
                        value={newVoucher.expires_at}
                        onChange={(e) => setNewVoucher({ ...newVoucher, expires_at: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="minimum-spend">Minimum Spend ($)</Label>
                      <Input
                        id="minimum-spend"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="e.g., 50.00 (leave empty for no minimum)"
                        value={newVoucher.minimum_spend}
                        onChange={(e) => setNewVoucher({ ...newVoucher, minimum_spend: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="uses-per-account">Uses Per Account</Label>
                      <Input
                        id="uses-per-account"
                        type="number"
                        min="1"
                        placeholder="e.g., 1 (how many times each user can use this)"
                        value={newVoucher.uses_per_account}
                        onChange={(e) => setNewVoucher({ ...newVoucher, uses_per_account: e.target.value })}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="voucher-type">Type</Label>
                      <Select
                        value={newVoucher.voucher_type}
                        onValueChange={(value) => setNewVoucher({ ...newVoucher, voucher_type: value })}
                      >
                        <SelectTrigger id="voucher-type">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="promo">Promo</SelectItem>
                          <SelectItem value="birthday">Birthday</SelectItem>
                          <SelectItem value="seasonal">Seasonal</SelectItem>
                          <SelectItem value="influencer">Influencer</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Button onClick={handleCreateVoucher} className="w-full">
                    <Plus className="h-4 w-4 mr-2" />
                    Create Voucher
                  </Button>
                  <p className="text-sm text-muted-foreground">
                    * Provide either discount amount OR percentage (not both). If left empty, expiration defaults to 30 days.
                  </p>
                </div>

                <div>
                  <h3 className="font-semibold mb-4">Existing Vouchers</h3>
                  {vouchers.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">No vouchers yet</p>
                  ) : (
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Code</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Discount</TableHead>
                          <TableHead>Usage</TableHead>
                          <TableHead>Expires</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {vouchers.map((voucher) => (
                          <TableRow key={voucher.id}>
                            <TableCell className="font-mono font-semibold">{voucher.code}</TableCell>
                            <TableCell className="capitalize">{voucher.voucher_type}</TableCell>
                            <TableCell>
                              {voucher.discount_amount 
                                ? `$${Number(voucher.discount_amount).toFixed(2)}`
                                : `${voucher.discount_percentage}%`
                              }
                            </TableCell>
                            <TableCell>
                              {voucher.used_count || 0}
                              {voucher.usage_limit ? ` / ${voucher.usage_limit}` : ' / ∞'}
                            </TableCell>
                            <TableCell>
                              {format(new Date(voucher.expires_at), 'MMM d, yyyy')}
                            </TableCell>
                            <TableCell>
                              <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                new Date(voucher.expires_at) < new Date()
                                  ? 'bg-red-100 text-red-800'
                                  : voucher.usage_limit && voucher.used_count >= voucher.usage_limit
                                  ? 'bg-gray-100 text-gray-800'
                                  : 'bg-green-100 text-green-800'
                              }`}>
                                {new Date(voucher.expires_at) < new Date()
                                  ? 'Expired'
                                  : voucher.usage_limit && voucher.used_count >= voucher.usage_limit
                                  ? 'Used Up'
                                  : 'Active'
                                }
                              </span>
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleEditVoucher(voucher)}
                                >
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => handleDeleteVoucher(voucher.id)}
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Delete
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="feedback">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-6 w-6" />
                  Customer Reviews
                </CardTitle>
                <CardDescription>Manage customer feedback and reviews</CardDescription>
              </CardHeader>
              <CardContent>
                {feedback.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No reviews yet</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Customer</TableHead>
                        <TableHead>Rating</TableHead>
                        <TableHead>Comment</TableHead>
                        <TableHead>Date</TableHead>
                        <TableHead>Photo</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {feedback.map((fb) => (
                        <TableRow key={fb.id}>
                          <TableCell className="font-medium">{fb.customer_name}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              {Array.from({ length: 5 }).map((_, i) => (
                                <Star
                                  key={i}
                                  className={`h-4 w-4 ${
                                    i < fb.rating ? 'fill-yellow-400 text-yellow-400' : 'text-gray-300'
                                  }`}
                                />
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="max-w-md truncate">{fb.comment}</TableCell>
                          <TableCell>{format(new Date(fb.created_at), 'MMM d, yyyy')}</TableCell>
                          <TableCell>
                            {fb.photo_url ? (
                              <img src={fb.photo_url} alt="Review" className="h-12 w-12 object-cover rounded" />
                            ) : (
                              <span className="text-muted-foreground text-sm">No photo</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => handleDeleteFeedback(fb.id)}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="site-images">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ImageIcon className="h-6 w-6" />
                  Site Images
                </CardTitle>
                <CardDescription>Manage images displayed across the website</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Location</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Current Image</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {siteImages.map((img) => (
                      <TableRow key={img.id}>
                        <TableCell className="font-medium">
                          {img.image_key === 'hero_home' && 'Home Hero'}
                          {img.image_key === 'about_workspace' && 'About Workspace'}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {img.description}
                        </TableCell>
                        <TableCell>
                          {img.image_url ? (
                            <img src={img.image_url} alt={img.alt_text} className="h-16 w-24 object-cover rounded" />
                          ) : (
                            <span className="text-muted-foreground text-sm">No image</span>
                          )}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setEditingSiteImage(img)}
                          >
                            <Upload className="h-4 w-4 mr-2" />
                            Change
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
      <Footer />

      {/* Update Stock Dialog */}
      <Dialog open={!!editingProduct} onOpenChange={() => {
        setEditingProduct(null);
        setEditImageFiles([]);
        setEditImagePreviews([]);
      }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Update Product: {editingProduct?.name}</DialogTitle>
            <DialogDescription>
              Update stock quantity and product images
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="stock">Stock Quantity</Label>
              <Input
                id="stock"
                type="number"
                min="0"
                value={editStock}
                onChange={(e) => setEditStock(parseInt(e.target.value) || 0)}
              />
              <p className="text-sm text-muted-foreground">
                Current: {editingProduct?.stock_quantity} | Status will automatically update based on stock
              </p>
            </div>

            <div className="space-y-2">
              <Label>Product Images</Label>
              {editingProduct?.image && Array.isArray(editingProduct.image) && editingProduct.image.length > 0 && (
                <div className="mb-2">
                  <div className="grid grid-cols-3 gap-2">
                    {editingProduct.image.map((img, idx) => (
                      <div key={idx} className="relative">
                        <img
                          src={img}
                          alt={`Product ${idx + 1}`}
                          className="w-full h-24 object-cover rounded-lg"
                        />
                      </div>
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">Current images ({editingProduct.image.length})</p>
                </div>
              )}
              {editImagePreviews.length > 0 && (
                <div className="mb-2">
                  <div className="grid grid-cols-3 gap-2">
                    {editImagePreviews.map((preview, idx) => (
                      <div key={idx} className="relative">
                        <img
                          src={preview}
                          alt={`New preview ${idx + 1}`}
                          className="w-full h-24 object-cover rounded-lg"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute top-1 right-1 h-6 w-6 p-0"
                          onClick={() => removeEditImage(idx)}
                        >
                          ×
                        </Button>
                      </div>
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">New images ({editImagePreviews.length})</p>
                </div>
              )}
              <Input
                id="edit-image-upload"
                type="file"
                accept="image/*"
                multiple
                onChange={handleEditImageFilesChange}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => document.getElementById('edit-image-upload')?.click()}
                className="w-full"
              >
                <Upload className="h-4 w-4 mr-2" />
                Add More Images
              </Button>
              <p className="text-sm text-muted-foreground">
                Upload multiple images (max 5MB each). New images will be added to existing ones.
              </p>
            </div>

            <div className="flex gap-2">
              <Button onClick={handleUpdateStock} className="flex-1" disabled={uploadingImage}>
                {uploadingImage ? 'Updating...' : 'Save Changes'}
              </Button>
              <Button variant="outline" onClick={() => {
                setEditingProduct(null);
                setEditImageFiles([]);
                setEditImagePreviews([]);
              }} className="flex-1">
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Product Dialog */}
      <Dialog open={showAddDialog} onOpenChange={setShowAddDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add New Product</DialogTitle>
            <DialogDescription>
              Create a new product in your inventory
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="product-id">Product ID *</Label>
              <Input
                id="product-id"
                placeholder="e.g., orig-animal-v1"
                value={newProduct.id}
                onChange={(e) => setNewProduct({ ...newProduct, id: e.target.value })}
              />
              <p className="text-sm text-muted-foreground">Unique identifier (no spaces)</p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-name">Product Name *</Label>
              <Input
                id="product-name"
                placeholder="e.g., Animal Version 1"
                value={newProduct.name}
                onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-description">Description</Label>
              <Textarea
                id="product-description"
                placeholder="Detailed product description..."
                value={newProduct.description}
                onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="product-price">Price *</Label>
                <Input
                  id="product-price"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="14.99"
                  value={newProduct.price}
                  onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-stock">Stock Quantity *</Label>
                <Input
                  id="product-stock"
                  type="number"
                  min="0"
                  placeholder="10"
                  value={newProduct.stock_quantity}
                  onChange={(e) => setNewProduct({ ...newProduct, stock_quantity: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-category">Category</Label>
              <Select
                value={newProduct.category}
                onValueChange={(value) => setNewProduct({ ...newProduct, category: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="original">Original</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                  <SelectItem value="opened">Opened</SelectItem>
                  <SelectItem value="popmart">Pop Mart</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Product Images (Optional)</Label>
              {imagePreviews.length > 0 && (
                <div className="mb-2">
                  <div className="grid grid-cols-3 gap-2">
                    {imagePreviews.map((preview, idx) => (
                      <div key={idx} className="relative">
                        <img
                          src={preview}
                          alt={`Preview ${idx + 1}`}
                          className="w-full h-24 object-cover rounded-lg"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute top-1 right-1 h-6 w-6 p-0"
                          onClick={() => removeImage(idx)}
                        >
                          ×
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <Input
                id="image-upload"
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageFilesChange}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => document.getElementById('image-upload')?.click()}
                className="w-full"
              >
                <ImageIcon className="h-4 w-4 mr-2" />
                {imagePreviews.length > 0 ? `Add More (${imagePreviews.length} selected)` : 'Upload Images'}
              </Button>
              <div className="text-sm text-muted-foreground">
                <p>Or enter an image URL:</p>
                <Input
                  id="product-image"
                  type="url"
                  placeholder="https://example.com/image.jpg"
                  value={newProduct.image}
                  onChange={(e) => setNewProduct({ ...newProduct, image: e.target.value })}
                  className="mt-1"
                />
              </div>
              <p className="text-sm text-muted-foreground">Max 5MB for uploads</p>
            </div>

            <div className="flex gap-2 pt-4">
              <Button onClick={handleAddProduct} className="flex-1" disabled={uploadingImage}>
                {uploadingImage ? 'Adding...' : 'Add Product'}
              </Button>
              <Button variant="outline" onClick={() => setShowAddDialog(false)} className="flex-1">
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Product Dialog */}
      <Dialog open={showEditDialog} onOpenChange={() => {
        setShowEditDialog(false);
        setEditingProductFull(null);
        setEditImageFiles([]);
        setEditImagePreviews([]);
      }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Product: {editingProductFull?.name}</DialogTitle>
            <DialogDescription>
              Update product details, price, description, and image
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-product-name">Product Name *</Label>
              <Input
                id="edit-product-name"
                placeholder="Product name"
                value={editProductData.name}
                onChange={(e) => setEditProductData({ ...editProductData, name: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-product-description">Description</Label>
              <Textarea
                id="edit-product-description"
                placeholder="Product description"
                rows={4}
                value={editProductData.description}
                onChange={(e) => setEditProductData({ ...editProductData, description: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-product-price">Price *</Label>
                <Input
                  id="edit-product-price"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="14.99"
                  value={editProductData.price}
                  onChange={(e) => setEditProductData({ ...editProductData, price: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="edit-product-stock">Stock Quantity *</Label>
                <Input
                  id="edit-product-stock"
                  type="number"
                  min="0"
                  placeholder="10"
                  value={editProductData.stock_quantity}
                  onChange={(e) => setEditProductData({ ...editProductData, stock_quantity: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-product-category">Category</Label>
              <Select
                value={editProductData.category}
                onValueChange={(value) => setEditProductData({ ...editProductData, category: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="original">Original</SelectItem>
                  <SelectItem value="custom">Custom</SelectItem>
                  <SelectItem value="opened">Opened</SelectItem>
                  <SelectItem value="popmart">Pop Mart</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Product Images</Label>
              {editingProductFull?.image && Array.isArray(editingProductFull.image) && editingProductFull.image.length > 0 && (
                <div className="mb-2">
                  <div className="grid grid-cols-3 gap-2">
                    {editingProductFull.image.map((img, idx) => (
                      <div key={idx} className="relative group">
                        <img
                          src={img}
                          alt={`Product ${idx + 1}`}
                          className="w-full h-24 object-cover rounded-lg"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute top-1 right-1 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity"
                          onClick={() => handleDeleteProductImage(img)}
                          disabled={uploadingImage}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">Current images ({editingProductFull.image.length})</p>
                </div>
              )}
              {editImagePreviews.length > 0 && (
                <div className="mb-2">
                  <div className="grid grid-cols-3 gap-2">
                    {editImagePreviews.map((preview, idx) => (
                      <div key={idx} className="relative">
                        <img
                          src={preview}
                          alt={`New preview ${idx + 1}`}
                          className="w-full h-24 object-cover rounded-lg"
                        />
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          className="absolute top-1 right-1 h-6 w-6 p-0"
                          onClick={() => removeEditImage(idx)}
                        >
                          ×
                        </Button>
                      </div>
                    ))}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">New images ({editImagePreviews.length})</p>
                </div>
              )}
              <Input
                id="edit-full-image-upload"
                type="file"
                accept="image/*"
                multiple
                onChange={handleEditImageFilesChange}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => document.getElementById('edit-full-image-upload')?.click()}
                className="w-full"
              >
                <Upload className="h-4 w-4 mr-2" />
                Add More Images
              </Button>
              <p className="text-sm text-muted-foreground">
                Upload multiple images (max 5MB each). New images will be added to existing ones.
              </p>
            </div>

            <div className="flex gap-2 pt-4">
              <Button onClick={handleSaveProductEdit} className="flex-1" disabled={uploadingImage}>
                {uploadingImage ? 'Saving...' : 'Save Changes'}
              </Button>
              <Button variant="outline" onClick={() => {
                setShowEditDialog(false);
                setEditingProductFull(null);
                setEditImageFiles([]);
                setEditImagePreviews([]);
              }} className="flex-1">
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Manage Variants Dialog */}
      <Dialog open={showVariantsDialog} onOpenChange={setShowVariantsDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Manage Variants - {selectedProduct?.name}</DialogTitle>
            <DialogDescription>
              Add and manage product variants
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Add Variant Buttons */}
            <div className="space-y-2">
              {selectedProduct?.category === 'custom' || selectedProduct?.category === 'opened' ? (
                // Custom & Opened products: ready-to-ship, pre-order, and design options
                <>
                  <p className="text-sm font-medium">Availability Types:</p>
                  <div className="flex flex-wrap gap-2">
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleAddVariant('ready_to_ship')}
                      disabled={variants.some(v => v.variant_type === 'ready_to_ship')}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Ready to Ship
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleAddVariant('pre_order')}
                      disabled={variants.some(v => v.variant_type === 'pre_order')}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Pre-Order
                    </Button>
                  </div>
                  <p className="text-sm font-medium mt-4">Design Options:</p>
                  <div className="flex flex-wrap gap-2">
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => setShowAddDesignDialog(true)}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Design Option
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">Add multiple design variants (colors, bows, etc.) as needed</p>
                </>
              ) : selectedProduct?.category === 'original' || selectedProduct?.category === 'popmart' ? (
                // Original & Pop Mart products: blind box and case options
                <>
                  <p className="text-sm font-medium">Product Variants:</p>
                  <div className="flex flex-wrap gap-2">
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleAddVariant('blind_box')}
                      disabled={variants.some(v => v.variant_type === 'blind_box')}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Blind Box
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleAddVariant('full_sealed_case')}
                      disabled={variants.some(v => v.variant_type === 'full_sealed_case')}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Full Sealed Case
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleAddVariant('full_unsealed_case')}
                      disabled={variants.some(v => v.variant_type === 'full_unsealed_case')}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Full Unsealed Case
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline"
                      onClick={() => handleAddVariant('full_package')}
                      disabled={variants.some(v => v.variant_type === 'full_package')}
                    >
                      <Plus className="h-4 w-4 mr-2" />
                      Add Full Package
                    </Button>
                  </div>
                </>
              ) : null}
            </div>

            {/* Variants List */}
            {variants.length > 0 ? (
              <div className="space-y-4">
                {variants.map((variant) => (
                  <Card key={variant.id}>
                     <CardContent className="pt-6">
                      <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-4 flex-1">
                          {variant.image && (
                            <img 
                              src={variant.image} 
                              alt={variant.variant_type}
                              className="w-16 h-16 object-cover rounded-lg"
                            />
                          )}
                          <div>
                            <h3 className="font-semibold capitalize">
                              {variant.variant_type === 'design' && variant.variant_name 
                                ? variant.variant_name 
                                : variant.variant_type.replace('_', ' ')}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              Price: ${Number(variant.price).toFixed(2)} | Stock: {variant.stock_quantity}
                            </p>
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium mt-2 ${
                              variant.is_available 
                                ? 'bg-green-100 text-green-800' 
                                : 'bg-red-100 text-red-800'
                            }`}>
                              {variant.is_available ? 'Available' : 'Out of Stock'}
                            </span>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setEditingVariant(variant);
                              setVariantStock(variant.stock_quantity);
                              setVariantPrice(Number(variant.price));
                              setVariantName(variant.variant_name || variant.variant_type);
                              setVariantImagePreview(variant.image || '');
                              setVariantImageFile(null);
                            }}
                          >
                            <Edit className="h-4 w-4 mr-2" />
                            Edit
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDeleteVariant(variant.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <p className="text-center text-muted-foreground py-8">
                No variants added yet. Add variants using the buttons above.
              </p>
            )}

            <div className="flex justify-end">
              <Button variant="outline" onClick={() => setShowVariantsDialog(false)}>
                Close
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Add Design Variant Dialog */}
      <Dialog open={showAddDesignDialog} onOpenChange={setShowAddDesignDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Design Variant</DialogTitle>
            <DialogDescription>
              Create a custom design variant with its own name, price, and image
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="design-name">Design Name *</Label>
              <Input
                id="design-name"
                type="text"
                value={newDesignName}
                onChange={(e) => setNewDesignName(e.target.value)}
                placeholder="e.g., Pink Bow, Blue Hearts, Milky Cow"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="design-price">Price *</Label>
              <Input
                id="design-price"
                type="number"
                step="0.01"
                min="0"
                value={newDesignPrice}
                onChange={(e) => setNewDesignPrice(e.target.value)}
                placeholder="e.g., 29.99"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="design-image">Design Image *</Label>
              {variantImagePreview && (
                <div className="relative w-full h-32 mb-2">
                  <img
                    src={variantImagePreview}
                    alt="Design preview"
                    className="w-full h-full object-cover rounded-lg"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="absolute top-1 right-1 h-6 w-6 p-0"
                    onClick={() => {
                      setVariantImagePreview('');
                      setVariantImageFile(null);
                    }}
                  >
                    ×
                  </Button>
                </div>
              )}
              <Input
                id="design-image"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    if (file.size > 5 * 1024 * 1024) {
                      toast({
                        title: "Image too large",
                        description: "Please upload an image smaller than 5MB",
                        variant: "destructive",
                      });
                      (e.target as HTMLInputElement).value = '';
                      return;
                    }
                    setVariantImageFile(file);
                    const reader = new FileReader();
                    reader.onloadend = () => {
                      setVariantImagePreview(reader.result as string);
                    };
                    reader.readAsDataURL(file);
                  }
                }}
                className="hidden"
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => document.getElementById('design-image')?.click()}
                className="w-full"
              >
                <Upload className="h-4 w-4 mr-2" />
                {variantImagePreview ? 'Change Image' : 'Upload Image'}
              </Button>
            </div>
            
            <div className="flex gap-2">
              <Button onClick={handleAddDesignVariant} className="flex-1">
                Add Design Variant
              </Button>
              <Button variant="outline" onClick={() => {
                setShowAddDesignDialog(false);
                setNewDesignName('');
                setNewDesignPrice('');
                setVariantImageFile(null);
                setVariantImagePreview('');
              }} className="flex-1">
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Variant Stock Dialog */}
      <Dialog open={!!editingVariant} onOpenChange={() => {
        setEditingVariant(null);
        setVariantName('');
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Update Variant - {editingVariant?.variant_type.replace('_', ' ')}
            </DialogTitle>
            <DialogDescription>
              Set the price and quantity for this variant
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Show name field for design variants or custom products */}
            {(editingVariant?.variant_type && 
              !['ready_to_ship', 'pre_order', 'blind_box', 'full_sealed_case', 'full_unsealed_case'].includes(editingVariant.variant_type)) && (
              <div className="space-y-2">
                <Label htmlFor="variant-name">Design Name</Label>
                <Input
                  id="variant-name"
                  type="text"
                  value={variantName}
                  onChange={(e) => setVariantName(e.target.value)}
                  placeholder="e.g., Pink, Blue, With Bow"
                />
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="variant-price">Price ($)</Label>
              <Input
                id="variant-price"
                type="number"
                min="0"
                step="0.01"
                value={variantPrice}
                onChange={(e) => setVariantPrice(parseFloat(e.target.value) || 0)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="variant-stock">Stock Quantity</Label>
              <Input
                id="variant-stock"
                type="number"
                min="0"
                value={variantStock}
                onChange={(e) => setVariantStock(parseInt(e.target.value) || 0)}
              />
              <p className="text-sm text-muted-foreground">
                Current: {editingVariant?.stock_quantity} | Price: ${Number(editingVariant?.price).toFixed(2)}
              </p>
            </div>
            
            {/* Variant Image Upload - especially useful for design variants */}
            <div className="space-y-2">
              <Label htmlFor="variant-image">Variant Image (optional)</Label>
              {variantImagePreview && (
                <div className="mb-2 relative inline-block">
                  <img 
                    src={variantImagePreview} 
                    alt="Variant preview" 
                    className="w-32 h-32 object-cover rounded-lg"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="absolute top-1 right-1 h-6 w-6 p-0"
                    onClick={() => editingVariant && handleDeleteVariantImage(editingVariant.id)}
                  >
                    <Trash2 className="h-3 w-3" />
                  </Button>
                </div>
              )}
              <Input
                id="variant-image"
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    if (file.size > 5 * 1024 * 1024) {
                      toast({
                        title: "Error",
                        description: "Image must be less than 5MB",
                        variant: "destructive"
                      });
                      return;
                    }
                    setVariantImageFile(file);
                    const reader = new FileReader();
                    reader.onloadend = () => {
                      setVariantImagePreview(reader.result as string);
                    };
                    reader.readAsDataURL(file);
                  }
                }}
              />
              <p className="text-xs text-muted-foreground">Upload an image specific to this variant (especially useful for design options)</p>
            </div>
            
            <div className="flex gap-2">
              <Button onClick={handleUpdateVariant} className="flex-1">
                Save Changes
              </Button>
              <Button variant="outline" onClick={() => {
                setEditingVariant(null);
                setVariantName('');
                setVariantImageFile(null);
                setVariantImagePreview('');
              }} className="flex-1">
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Order Tracking Dialog */}
      <Dialog open={!!editingOrder} onOpenChange={() => setEditingOrder(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Order</DialogTitle>
            <DialogDescription>
              Update order status, payment, and tracking information for order #{editingOrder?.id.slice(0, 8)}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="payment-status">Payment Status</Label>
              <Select value={paymentStatus} onValueChange={setPaymentStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Select payment status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="paid">Paid</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="refunded">Refunded</SelectItem>
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground">
                Points are awarded when both payment is "Paid" and order is "Completed"
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="order-status">Order Status</Label>
              <Select value={orderStatus} onValueChange={setOrderStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="processing">Processing</SelectItem>
                  <SelectItem value="shipped">Shipped</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="tracking-number">Tracking Number</Label>
              <Input
                id="tracking-number"
                placeholder="e.g., 1Z999AA10123456784"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tracking-url">Tracking URL (Optional)</Label>
              <Input
                id="tracking-url"
                type="url"
                placeholder="https://www.ups.com/track?tracknum=..."
                value={trackingUrl}
                onChange={(e) => setTrackingUrl(e.target.value)}
              />
              <p className="text-sm text-muted-foreground">
                Customers can click this link to track their package
              </p>
            </div>

            <div className="flex gap-2">
              <Button onClick={handleUpdateTracking} className="flex-1">
                Save Changes
              </Button>
              <Button variant="outline" onClick={() => setEditingOrder(null)} className="flex-1">
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Update Site Image Dialog */}
      <Dialog open={!!editingSiteImage} onOpenChange={() => {
        setEditingSiteImage(null);
        setSiteImageFile(null);
        setSiteImagePreview('');
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Site Image</DialogTitle>
            <DialogDescription>
              Upload a new image for {editingSiteImage?.image_key === 'hero_home' ? 'Home Hero' : 'About Workspace'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="site-image">Select Image</Label>
              <Input
                id="site-image"
                type="file"
                accept="image/*"
                onChange={handleSiteImageFileChange}
              />
              {siteImagePreview && (
                <div className="mt-2">
                  <img src={siteImagePreview} alt="Preview" className="max-h-48 rounded" />
                </div>
              )}
              {editingSiteImage?.image_url && !siteImagePreview && (
                <div className="mt-2">
                  <p className="text-sm text-muted-foreground mb-1">Current image:</p>
                  <img src={editingSiteImage.image_url} alt="Current" className="max-h-48 rounded" />
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => handleUpdateSiteImage(editingSiteImage?.id)}
                disabled={uploadingImage || !siteImageFile}
              >
                {uploadingImage ? 'Uploading...' : 'Update Image'}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setEditingSiteImage(null);
                  setSiteImageFile(null);
                  setSiteImagePreview('');
                }}
              >
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Voucher Dialog */}
      <Dialog open={!!editingVoucher} onOpenChange={() => setEditingVoucher(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Voucher</DialogTitle>
            <DialogDescription>Update voucher details</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-voucher-code">Voucher Code *</Label>
                <Input
                  id="edit-voucher-code"
                  value={editVoucherData.code}
                  onChange={(e) => setEditVoucherData({ ...editVoucherData, code: e.target.value.toUpperCase() })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-voucher-type">Type</Label>
                <Select
                  value={editVoucherData.voucher_type}
                  onValueChange={(value) => setEditVoucherData({ ...editVoucherData, voucher_type: value })}
                >
                  <SelectTrigger id="edit-voucher-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="promo">Promo</SelectItem>
                    <SelectItem value="birthday">Birthday</SelectItem>
                    <SelectItem value="seasonal">Seasonal</SelectItem>
                    <SelectItem value="influencer">Influencer</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-discount-amount">Discount Amount ($)</Label>
                <Input
                  id="edit-discount-amount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={editVoucherData.discount_amount}
                  onChange={(e) => setEditVoucherData({ ...editVoucherData, discount_amount: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-discount-percentage">Discount Percentage (%)</Label>
                <Input
                  id="edit-discount-percentage"
                  type="number"
                  min="0"
                  max="100"
                  value={editVoucherData.discount_percentage}
                  onChange={(e) => setEditVoucherData({ ...editVoucherData, discount_percentage: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-usage-limit">Usage Limit</Label>
                <Input
                  id="edit-usage-limit"
                  type="number"
                  min="1"
                  value={editVoucherData.usage_limit}
                  onChange={(e) => setEditVoucherData({ ...editVoucherData, usage_limit: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-expires-at">Expiration Date</Label>
                <Input
                  id="edit-expires-at"
                  type="datetime-local"
                  value={editVoucherData.expires_at}
                  onChange={(e) => setEditVoucherData({ ...editVoucherData, expires_at: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-minimum-spend">Minimum Spend ($)</Label>
                <Input
                  id="edit-minimum-spend"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="No minimum"
                  value={editVoucherData.minimum_spend}
                  onChange={(e) => setEditVoucherData({ ...editVoucherData, minimum_spend: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-uses-per-account">Uses Per Account</Label>
                <Input
                  id="edit-uses-per-account"
                  type="number"
                  min="1"
                  placeholder="1"
                  value={editVoucherData.uses_per_account}
                  onChange={(e) => setEditVoucherData({ ...editVoucherData, uses_per_account: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-used-count">Times Used</Label>
                <Input
                  id="edit-used-count"
                  type="number"
                  min="0"
                  value={editVoucherData.used_count}
                  onChange={(e) => setEditVoucherData({ ...editVoucherData, used_count: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="edit-is-used">Mark as Used</Label>
                  <Switch
                    id="edit-is-used"
                    checked={editVoucherData.is_used}
                    onCheckedChange={(checked) => setEditVoucherData({ ...editVoucherData, is_used: checked })}
                  />
                </div>
                <p className="text-xs text-muted-foreground">Toggle to manually mark voucher as used/unused</p>
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleSaveVoucherEdit} className="flex-1">
                Save Changes
              </Button>
              <Button variant="outline" onClick={() => setEditingVoucher(null)} className="flex-1">
                Cancel
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Order Chat Dialog */}
      <Dialog open={!!chatOrderId} onOpenChange={(open) => !open && setChatOrderId(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Order Chat</DialogTitle>
            <DialogDescription>
              Communicate with the customer about order #{chatOrderId?.slice(0, 8)}
            </DialogDescription>
          </DialogHeader>
          {chatOrderId && user && (
            <OrderChat orderId={chatOrderId} isAdmin={true} userId={user.id} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Admin;