import type { OrderStatus } from '../types/ecommerce.ts';

export interface PricedCartItem {
  regularPriceBdt: number;
  discountPriceBdt: number | null;
  quantity: number;
}

export interface CouponInput {
  code: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  maxDiscountBdt: number | null;
  minOrderBdt: number;
  usageLimit: number | null;
  usedCount: number;
  startsAt: Date | string | null;
  expiresAt: Date | string | null;
  isActive: boolean;
}

export interface ShippingZoneInput {
  chargeBdt: number;
  freeShippingMinBdt: number | null;
}

/**
 * Returns the effective unit price for a variant in integer BDT.
 */
export function getEffectivePriceBdt(
  regularPriceBdt: number,
  discountPriceBdt: number | null | undefined
): number {
  if (
    typeof discountPriceBdt === 'number' &&
    discountPriceBdt > 0 &&
    discountPriceBdt < regularPriceBdt
  ) {
    return Math.round(discountPriceBdt);
  }
  return Math.max(0, Math.round(regularPriceBdt));
}

/**
 * Calculates discount percentage rounded to nearest integer.
 */
export function getDiscountPercentage(
  regularPriceBdt: number,
  discountPriceBdt: number | null | undefined
): number {
  if (
    typeof discountPriceBdt !== 'number' ||
    regularPriceBdt <= 0 ||
    discountPriceBdt >= regularPriceBdt ||
    discountPriceBdt <= 0
  ) {
    return 0;
  }
  return Math.round(((regularPriceBdt - discountPriceBdt) / regularPriceBdt) * 100);
}

/**
 * Calculates cart subtotal across items using effective variant prices.
 */
export function calculateSubtotalBdt(items: PricedCartItem[]): number {
  return items.reduce((sum, item) => {
    const qty = Math.max(0, Math.floor(item.quantity));
    const unit = getEffectivePriceBdt(item.regularPriceBdt, item.discountPriceBdt);
    return sum + unit * qty;
  }, 0);
}

/**
 * Validates and calculates coupon discount in integer BDT.
 */
export function evaluateCouponDiscount(
  coupon: CouponInput | null | undefined,
  subtotalBdt: number,
  now: Date = new Date()
): { valid: boolean; discountBdt: number; error?: string } {
  if (!coupon) {
    return { valid: false, discountBdt: 0, error: 'Coupon code not found.' };
  }
  if (!coupon.isActive) {
    return { valid: false, discountBdt: 0, error: 'This coupon is no longer active.' };
  }
  if (coupon.startsAt && new Date(coupon.startsAt) > now) {
    return { valid: false, discountBdt: 0, error: 'This coupon is not active yet.' };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt) < now) {
    return { valid: false, discountBdt: 0, error: 'This coupon has expired.' };
  }
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discountBdt: 0, error: 'This coupon has reached its usage limit.' };
  }
  if (subtotalBdt < coupon.minOrderBdt) {
    return {
      valid: false,
      discountBdt: 0,
      error: `Minimum order of ৳${coupon.minOrderBdt.toLocaleString('en-BD')} required for this coupon.`,
    };
  }

  let discount = 0;
  if (coupon.discountType === 'percentage') {
    discount = Math.floor((subtotalBdt * coupon.discountValue) / 100);
    if (coupon.maxDiscountBdt !== null && discount > coupon.maxDiscountBdt) {
      discount = coupon.maxDiscountBdt;
    }
  } else {
    discount = Math.round(coupon.discountValue);
  }

  discount = Math.max(0, Math.min(discount, subtotalBdt));
  return { valid: true, discountBdt: discount };
}

/**
 * Computes delivery charge in BDT considering free shipping threshold.
 */
export function calculateDeliveryChargeBdt(
  zone: ShippingZoneInput,
  subtotalAfterDiscountBdt: number
): number {
  if (subtotalAfterDiscountBdt <= 0) return 0;
  if (
    zone.freeShippingMinBdt !== null &&
    subtotalAfterDiscountBdt >= zone.freeShippingMinBdt
  ) {
    return 0;
  }
  return Math.max(0, Math.round(zone.chargeBdt));
}

/**
 * Computes final payable order total in integer BDT.
 */
export function calculateOrderTotals(params: {
  items: PricedCartItem[];
  coupon?: CouponInput | null;
  shippingZone: ShippingZoneInput;
  now?: Date;
}): {
  subtotalBdt: number;
  discountBdt: number;
  deliveryChargeBdt: number;
  totalBdt: number;
  couponError?: string;
} {
  const subtotalBdt = calculateSubtotalBdt(params.items);
  let discountBdt = 0;
  let couponError: string | undefined;

  if (params.coupon) {
    const res = evaluateCouponDiscount(params.coupon, subtotalBdt, params.now);
    if (res.valid) {
      discountBdt = res.discountBdt;
    } else {
      couponError = res.error;
    }
  }

  const netSubtotal = Math.max(0, subtotalBdt - discountBdt);
  const deliveryChargeBdt = calculateDeliveryChargeBdt(params.shippingZone, netSubtotal);
  const totalBdt = netSubtotal + deliveryChargeBdt;

  return {
    subtotalBdt,
    discountBdt,
    deliveryChargeBdt,
    totalBdt,
    couponError,
  };
}

/**
 * Normalizes and validates Bangladeshi mobile numbers.
 * Accepts 01XXXXXXXXX, 8801XXXXXXXXX, +8801XXXXXXXXX, or numbers with spaces/hyphens.
 */
export function normalizeBangladeshPhone(raw: string): string | null {
  const cleaned = raw.replace(/[\s\-()]/g, '');
  if (/^\+8801[3-9]\d{8}$/.test(cleaned)) {
    return cleaned.slice(3); // Returns local 11-digit 01XXXXXXXXX
  }
  if (/^8801[3-9]\d{8}$/.test(cleaned)) {
    return cleaned.slice(2);
  }
  if (/^01[3-9]\d{8}$/.test(cleaned)) {
    return cleaned;
  }
  return null;
}

/**
 * Formats integer BDT amounts cleanly with currency symbol.
 */
export function formatBdt(amount: number, lang: 'en' | 'bn' = 'en'): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  const formatted = safe.toLocaleString('en-IN');
  if (lang === 'bn') {
    const bnDigits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
    const localized = formatted.replace(/\d/g, (d) => bnDigits[Number(d)]);
    return `৳${localized}`;
  }
  return `৳${formatted}`;
}

/**
 * Generates a unique, human-readable KINBONI Order Number (e.g., KB-20261209-4821).
 */
export function generateOrderNumber(date: Date = new Date(), randomSuffix?: number): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const suffix =
    typeof randomSuffix === 'number'
      ? String(Math.abs(Math.floor(randomSuffix)) % 10000).padStart(4, '0')
      : String(Math.floor(1000 + Math.random() * 9000));
  return `KB-${yyyy}${mm}${dd}-${suffix}`;
}

const VALID_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'processing', 'cancelled'],
  confirmed: ['processing', 'shipped', 'cancelled'],
  processing: ['shipped', 'delivered', 'cancelled'],
  shipped: ['delivered', 'returned'],
  delivered: ['returned'],
  cancelled: [],
  returned: [],
};

export function canTransitionOrderStatus(
  current: OrderStatus,
  next: OrderStatus
): boolean {
  if (current === next) return true;
  return VALID_ORDER_TRANSITIONS[current]?.includes(next) ?? false;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

export const BANGLADESH_DISTRICTS: string[] = [
  'Dhaka',
  'Gazipur',
  'Narayanganj',
  'Savar',
  'Chattogram',
  'Sylhet',
  'Rajshahi',
  'Khulna',
  'Barishal',
  'Rangpur',
  'Mymensingh',
  'Cumilla',
  'Bogura',
  'Jashore',
  'Faridpur',
  'Tangail',
  'Narsingdi',
  'Munshiganj',
  'Manikganj',
  'Cox\'s Bazar',
  'Dinajpur',
  'Kushtia',
  'Pabna',
  'Noakhali',
  'Feni',
  'Brahmanbaria',
  'Sirajganj',
  'Natore',
  'Naogaon',
  'Satkhira',
  'Bagerhat',
  'Jamalpur',
  'Kishoreganj',
  'Moulvibazar',
  'Habiganj',
  'Sunamganj',
  'Chandpur',
  'Lakshmipur',
  'Madaripur',
  'Gopalganj',
  'Shariatpur',
  'Rajbari',
  'Jhenaidah',
  'Magura',
  'Narail',
  'Chuadanga',
  'Meherpur',
  'Pirojpur',
  'Jhalokati',
  'Bhola',
  'Patuakhali',
  'Barguna',
  'Netrokona',
  'Sherpur',
  'Kurigram',
  'Gaibandha',
  'Lalmonirhat',
  'Nilphamari',
  'Panchagarh',
  'Thakurgaon',
  'Joypurhat',
  'Chapainawabganj',
  'Rangamati',
  'Bandarban',
  'Khagrachhari',
];
