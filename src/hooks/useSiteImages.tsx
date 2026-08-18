import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface SiteImage {
  id: string;
  image_key: string;
  image_url: string;
  alt_text: string | null;
  description: string | null;
}

export const useSiteImages = () => {
  const [images, setImages] = useState<Record<string, SiteImage>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadImages();
  }, []);

  const loadImages = async () => {
    try {
      const { data, error } = await supabase
        .from('site_images')
        .select('*');

      if (error) throw error;

      const imageMap = (data || []).reduce((acc, img) => {
        acc[img.image_key] = img;
        return acc;
      }, {} as Record<string, SiteImage>);

      setImages(imageMap);
    } catch (error) {
      console.error('Error loading site images:', error);
    } finally {
      setLoading(false);
    }
  };

  const getImageUrl = (key: string, fallback: string = '') => {
    return images[key]?.image_url || fallback;
  };

  const getAltText = (key: string, fallback: string = '') => {
    return images[key]?.alt_text || fallback;
  };

  return { images, loading, getImageUrl, getAltText };
};
