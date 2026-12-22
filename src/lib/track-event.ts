'use client';

export type StandardTrackEvent = 'PageView' | 'ViewContent' | 'AddToCart' | 'InitiateCheckout' | 'Purchase';

export interface TrackEventPayload {
  value?: number;
  currency?: string;
  contentIds?: string[];
  contentType?: string;
  contentName?: string;
  numItems?: number;
  eventId?: string;
  googleConversionLabel?: string;
}

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    ttq?: { track: (event: string, params?: Record<string, unknown>) => void; page: () => void; };
    gtag?: (...args: unknown[]) => void;
  }
}

const isDev = process.env.NODE_ENV === 'development';

const TIKTOK_EVENT_MAP: Record<StandardTrackEvent, string> = {
  PageView: 'Browse', ViewContent: 'ViewContent', AddToCart: 'AddToCart', InitiateCheckout: 'InitiateCheckout', Purchase: 'CompletePayment',
};

export function trackEvent(eventName: StandardTrackEvent, payload: TrackEventPayload = {}): void {
  if (typeof window === 'undefined' || isDev) return;

  const { value, currency = 'DZD', contentIds, contentType = 'product', contentName, numItems, eventId, googleConversionLabel } = payload;

  // 1. Meta Pixel (Purchase يُرسل حصرياً من السيرفر send-to-fb بعد تأكيد الطلب فقط)
  if (typeof window.fbq === 'function' && eventName !== 'Purchase') {
    const metaParams: Record<string, unknown> = {};
    if (value !== undefined) metaParams.value = value;
    if (currency) metaParams.currency = currency;
    if (contentIds?.length) metaParams.content_ids = contentIds;
    if (contentType) metaParams.content_type = contentType;
    if (contentName) metaParams.content_name = contentName;
    if (numItems !== undefined) metaParams.num_items = numItems;

    if (eventId) {
      window.fbq('track', eventName, metaParams, { eventID: eventId });
    } else {
      window.fbq('track', eventName, metaParams);
    }
  }

  // 2. TikTok Pixel
  if (window.ttq && eventName !== 'PageView') {
    const ttEvent = TIKTOK_EVENT_MAP[eventName];
    const ttParams: Record<string, unknown> = {};
    if (value !== undefined) ttParams.value = value;
    if (currency) ttParams.currency = currency;
    if (contentIds?.length) ttParams.contents = contentIds.map((id) => ({ content_id: id, content_type: contentType, content_name: contentName }));
    if (eventId) ttParams.event_id = eventId;
    window.ttq.track(ttEvent, ttParams);
  }

  // 3. Google Ads
  if (typeof window.gtag === 'function' && eventName === 'Purchase' && googleConversionLabel) {
    const gtagParams: Record<string, unknown> = { send_to: googleConversionLabel };
    if (value !== undefined) gtagParams.value = value;
    if (currency) gtagParams.currency = currency;
    if (eventId) gtagParams.transaction_id = eventId;
    window.gtag('event', 'conversion', gtagParams);
  }
}
