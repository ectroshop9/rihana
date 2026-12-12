import { unstable_cache } from 'next/cache';
import { createClient } from '@supabase/supabase-js';

export interface PixelSettings {
  metaPixelIds: string[];
  metaEnabled: boolean;
  tiktokPixelId: string;
  tiktokEnabled: boolean;
  googleAdsId: string;
  googleAdsConversionLabel: string;
  googleAdsEnabled: boolean;
}

function parseIds(raw?: string): string[] {
  if (!raw) return [];
  return raw.split(',').map((id) => id.trim()).filter(Boolean);
}

async function fetchPixelSettingsFromDb(): Promise<PixelSettings> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const emptySettings: PixelSettings = {
    metaPixelIds: [],
    metaEnabled: false,
    tiktokPixelId: '',
    tiktokEnabled: false,
    googleAdsId: '',
    googleAdsConversionLabel: '',
    googleAdsEnabled: false,
  };

  if (!supabaseUrl || !supabaseKey) return emptySettings;

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false },
  });

  const keys = [
    'meta_pixel_id',
    'meta_pixel_enabled',
    'tiktok_pixel_id',
    'tiktok_pixel_enabled',
    'google_ads_id',
    'google_ads_conversion_label',
    'google_ads_enabled',
  ];

  const { data, error } = await supabase
    .from('settings')
    .select('key, value')
    .in('key', keys);

  if (error || !data) return emptySettings;

  const map = new Map<string, string>(
    data.map((row) => [row.key, row.value ?? ''])
  );

  return {
    metaPixelIds: parseIds(map.get('meta_pixel_id')),
    metaEnabled: map.get('meta_pixel_enabled') === 'true',
    tiktokPixelId: (map.get('tiktok_pixel_id') ?? '').trim(),
    tiktokEnabled: map.get('tiktok_pixel_enabled') === 'true',
    googleAdsId: (map.get('google_ads_id') ?? '').trim(),
    googleAdsConversionLabel: (map.get('google_ads_conversion_label') ?? '').trim(),
    googleAdsEnabled: map.get('google_ads_enabled') === 'true',
  };
}

export const getPixelSettings = unstable_cache(
  fetchPixelSettingsFromDb,
  ['pixel-settings-cache-v2'],
  { tags: ['pixel-settings'], revalidate: 60 }
);