import type { Lang } from '../types/ecommerce.ts';

export interface FreeDeliveryProgress {
  eligible: boolean;
  thresholdBdt: number;
  remainingBdt: number;
  progressPercent: number;
}

/**
 * Computes live free-delivery progress for the shopping bag drawer & cart page.
 * Returns null if the active delivery zone has no free-shipping threshold configured.
 */
export function calculateFreeDeliveryProgress(
  netSubtotalBdt: number,
  freeShippingMinBdt: number | null | undefined
): FreeDeliveryProgress | null {
  if (!freeShippingMinBdt || freeShippingMinBdt <= 0) {
    return null;
  }

  const safeSubtotal = Math.max(0, Math.round(netSubtotalBdt));
  const threshold = Math.round(freeShippingMinBdt);
  const remaining = Math.max(0, threshold - safeSubtotal);
  const rawPct = Math.round((safeSubtotal / threshold) * 100);

  return {
    eligible: remaining === 0 && safeSubtotal > 0,
    thresholdBdt: threshold,
    remainingBdt: remaining,
    progressPercent: Math.max(0, Math.min(100, rawPct)),
  };
}

/**
 * Normalizes a Bangladesh local or international phone string into digits suitable for wa.me links.
 */
export function normalizeWhatsAppDigits(rawNumber: string | null | undefined, fallback = '8801700000000'): string {
  const digits = (rawNumber || '').replace(/\D+/g, '');
  if (!digits) return fallback;
  if (digits.startsWith('880') && digits.length >= 13) return digits;
  if (digits.startsWith('01') && digits.length === 11) return `88${digits}`;
  if (digits.startsWith('1') && digits.length === 10) return `880${digits}`;
  return digits.length >= 10 ? digits : fallback;
}

/**
 * Builds a clean WhatsApp click-to-chat URL with a localized pre-filled order message.
 */
export function buildWhatsAppOrderUrl(
  rawNumber: string | null | undefined,
  lang: Lang,
  productName?: string | null
): string {
  const digits = normalizeWhatsAppDigits(rawNumber);
  const message = productName
    ? lang === 'bn'
      ? `আসসালামু আলাইকুম, আমি KINBONI থেকে "${productName}" অর্ডার করতে চাই।`
      : `Assalamu Alaikum, I would like to order "${productName}" from KINBONI.`
    : lang === 'bn'
    ? 'আসসালামু আলাইকুম, আমি KINBONI থেকে খাঁটি খেজুর / খেজুরের গুড় অর্ডার করতে চাই।'
    : 'Assalamu Alaikum, I would like to place an order with KINBONI.';

  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

/**
 * Builds a safe tel: href from a store hotline string.
 */
export function buildTelHref(rawPhone: string | null | undefined, fallback = '+8801700000000'): string {
  const cleaned = (rawPhone || '').replace(/[^\d+]+/g, '');
  if (!cleaned) return `tel:${fallback}`;
  if (cleaned.startsWith('+')) return `tel:${cleaned}`;
  if (cleaned.startsWith('880')) return `tel:+${cleaned}`;
  if (cleaned.startsWith('01') && cleaned.length === 11) return `tel:+88${cleaned}`;
  return `tel:${cleaned}`;
}
