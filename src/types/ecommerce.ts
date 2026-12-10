export type Lang = 'en' | 'bn';

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'cancelled'
  | 'returned';

export type PaymentStatus = 'unpaid' | 'paid' | 'refunded';

export type PaymentMethod = 'cod' | 'bkash' | 'nagad' | 'sslcommerz' | 'card';

export interface ProductVariantDTO {
  id: number;
  productId: number;
  sku: string;
  labelEn: string;
  labelBn: string;
  weightGrams: number;
  regularPriceBdt: number;
  discountPriceBdt: number | null;
  stockQuantity: number;
  lowStockThreshold: number;
  isDefault: boolean;
  isActive: boolean;
}

export interface ProductImageDTO {
  id: number;
  productId: number;
  url: string;
  altEn: string;
  altBn: string;
  isPrimary: boolean;
  sortOrder: number;
}

export interface ProductSpecification {
  labelEn: string;
  labelBn: string;
  valueEn: string;
  valueBn: string;
}

export interface ProductReviewDTO {
  id: number;
  productId: number;
  authorName: string;
  authorLocation: string | null;
  rating: number;
  comment: string;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  createdAt: string;
}

export interface CategoryDTO {
  id: number;
  nameEn: string;
  nameBn: string;
  slug: string;
  descriptionEn: string | null;
  descriptionBn: string | null;
  imageUrl: string | null;
  isVisible: boolean;
  sortOrder: number;
  productCount?: number;
}

export interface ProductDTO {
  id: number;
  categoryId: number;
  categoryNameEn?: string;
  categoryNameBn?: string;
  categorySlug?: string;
  nameEn: string;
  nameBn: string;
  slug: string;
  shortDescEn: string;
  shortDescBn: string;
  descriptionEn: string;
  descriptionBn: string;
  basePriceBdt: number;
  discountPriceBdt: number | null;
  originInfoEn: string | null;
  originInfoBn: string | null;
  storageInfoEn: string | null;
  storageInfoBn: string | null;
  specifications: ProductSpecification[];
  isPublished: boolean;
  isFeatured: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isSampleData: boolean;
  metaTitle: string | null;
  metaDescription: string | null;
  variants: ProductVariantDTO[];
  images: ProductImageDTO[];
  averageRating: number;
  reviewCount: number;
  totalStock: number;
}

export interface CartItemDTO {
  id: number;
  productId: number;
  variantId: number;
  productSlug: string;
  nameEn: string;
  nameBn: string;
  variantLabelEn: string;
  variantLabelBn: string;
  imageUrl: string;
  regularPriceBdt: number;
  unitPriceBdt: number;
  quantity: number;
  stockQuantity: number;
  lineTotalBdt: number;
}

export interface CartDTO {
  sessionId: string;
  items: CartItemDTO[];
  itemCount: number;
  subtotalBdt: number;
  couponCode: string | null;
  discountBdt: number;
  couponError?: string | null;
}

export interface ShippingZoneDTO {
  id: number;
  nameEn: string;
  nameBn: string;
  code: string;
  districts: string[];
  chargeBdt: number;
  freeShippingMinBdt: number | null;
  estimatedDaysEn: string;
  estimatedDaysBn: string;
  isActive: boolean;
  sortOrder: number;
}

export interface CouponDTO {
  id: number;
  code: string;
  descriptionEn: string | null;
  descriptionBn: string | null;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  maxDiscountBdt: number | null;
  minOrderBdt: number;
  usageLimit: number | null;
  usedCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
}

export interface BannerDTO {
  id: number;
  placement: 'hero' | 'promo';
  titleEn: string;
  titleBn: string;
  subtitleEn: string | null;
  subtitleBn: string | null;
  ctaLabelEn: string | null;
  ctaLabelBn: string | null;
  ctaLink: string;
  imageUrl: string;
  isActive: boolean;
  sortOrder: number;
}

export interface OrderItemDTO {
  id: number;
  productId: number | null;
  variantId: number | null;
  productNameSnapshotEn: string;
  productNameSnapshotBn: string;
  variantLabelSnapshot: string;
  imageSnapshot: string | null;
  unitPriceBdt: number;
  regularPriceBdt: number;
  quantity: number;
  lineTotalBdt: number;
}

export interface OrderDTO {
  id: number;
  orderNumber: string;
  userId: number | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  district: string;
  area: string;
  fullAddress: string;
  deliveryInstructions: string | null;
  shippingZoneId: number | null;
  shippingZoneName: string;
  subtotalBdt: number;
  deliveryChargeBdt: number;
  discountBdt: number;
  couponCode: string | null;
  totalBdt: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
  items: OrderItemDTO[];
}

export interface UserDTO {
  id: number;
  uid: string;
  role: 'customer' | 'admin' | 'manager';
  fullName: string;
  phone: string | null;
  email: string | null;
  preferredLang: Lang;
  createdAt: string;
}

export interface AddressDTO {
  id: number;
  label: string;
  fullName: string;
  phone: string;
  district: string;
  area: string;
  fullAddress: string;
  deliveryInstructions: string | null;
  isDefault: boolean;
}

export interface FaqItem {
  id: string;
  questionEn: string;
  questionBn: string;
  answerEn: string;
  answerBn: string;
}

export interface HeroSliderSettings {
  autoplay: boolean;
  autoplayDelayMs: number;
  transitionEffect: 'fade' | 'slide';
  showArrows: boolean;
  showPagination: boolean;
}

export interface SiteSettingsDTO {
  businessNameEn: string;
  businessNameBn: string;
  taglineEn: string;
  taglineBn: string;
  logoUrl: string;
  announcementEn: string;
  announcementBn: string;
  phone: string;
  whatsapp: string;
  email: string;
  addressEn: string;
  addressBn: string;
  currencySymbol: string;
  currencyCode: string;
  codEnabled: boolean;
  maintenanceMode: boolean;
  socialLinks: {
    facebook: string;
    instagram: string;
    youtube: string;
  };
  homepageSections: {
    showHero: boolean;
    showCategories: boolean;
    showBestSellers: boolean;
    showNewArrivals: boolean;
    showDatesCollection: boolean;
    showGurCollection: boolean;
    showCombosCollection: boolean;
    showPromoBanner: boolean;
    showWhyChooseUs: boolean;
    showBrandStory: boolean;
    showReviews: boolean;
    showFaq: boolean;
    showNewsletter: boolean;
  };
  heroSlider?: HeroSliderSettings;
  brandStory: {
    titleEn: string;
    titleBn: string;
    bodyEn: string;
    bodyBn: string;
    sourcingNoteEn: string;
    sourcingNoteBn: string;
  };
  aboutUs: {
    titleEn: string;
    titleBn: string;
    bodyEn: string;
    bodyBn: string;
  };
  policies: {
    shippingEn: string;
    shippingBn: string;
    returnsEn: string;
    returnsBn: string;
    privacyEn: string;
    privacyBn: string;
    termsEn: string;
    termsBn: string;
  };
  faqs: FaqItem[];
  seo: {
    metaTitle: string;
    metaDescription: string;
  };
  paymentGateways: {
    cod: { enabled: boolean; label: string };
    bkash: { enabled: boolean; configured: boolean; label: string };
    nagad: { enabled: boolean; configured: boolean; label: string };
    sslcommerz: { enabled: boolean; configured: boolean; label: string };
    card: { enabled: boolean; configured: boolean; label: string };
  };
}
