import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

export const useSiteImage = (imageKey: string, fallbackImage?: string) => {
  const [imageUrl, setImageUrl] = useState<string>(fallbackImage || '');
  const [altText, setAltText] = useState<string>('');

  useEffect(() => {
    loadImage();
  }, [imageKey]);

  const loadImage = async () => {
    try {
      const { data, error } = await supabase
        .from('site_images')
        .select('image_url, alt_text')
        .eq('image_key', imageKey)
        .single();

      if (error) {
        console.error('Error loading site image:', error);
        return;
      }

      if (data && data.image_url) {
        setImageUrl(data.image_url);
        setAltText(data.alt_text || '');
      }
    } catch (error) {
      console.error('Error in useSiteImage:', error);
    }
  };

  return { imageUrl, altText };
};
