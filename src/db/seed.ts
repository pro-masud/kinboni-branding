import { eq, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  banners,
  categories,
  coupons,
  inventoryLogs,
  orderItems,
  orders,
  payments,
  productImages,
  products,
  productVariants,
  reviews,
  roles,
  shippingZones,
  websiteSettings,
} from './schema.ts';
import type { SiteSettingsDTO } from '../types/ecommerce.ts';

export const IMG = {
  logo: '/assets/aistudio/logo_2b84a276.jpg',
  hero: '/src/assets/images/hero_kinboni_heritage_1796808134807.jpg',
  ajwa: '/src/assets/images/product_ajwa_dates_1796808131960.jpg',
  medjool: '/src/assets/images/product_medjool_dates_1796808134355.jpg',
  jhola: '/src/assets/images/product_jhola_gur_1796808141788.jpg',
  patali: '/src/assets/images/product_patali_gur_1796808134229.jpg',
  combo: '/src/assets/images/product_heritage_combo_1796808134764.jpg',
};

export const DEFAULT_SITE_SETTINGS: SiteSettingsDTO = {
  businessNameEn: 'KINBONI',
  businessNameBn: 'কিনবনি',
  taglineEn: 'Pure & Natural Heritage Foods',
  taglineBn: 'খাঁটি ও প্রাকৃতিক ঐতিহ্যবাহী খাবার',
  logoUrl: IMG.logo,
  announcementEn:
    'Cash on Delivery across Bangladesh · Free Dhaka delivery on orders above ৳2,500 · Sample Demo Storefront',
  announcementBn:
    'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি · ঢাকায় ৳২,৫০০+ অর্ডারে ফ্রি ডেলিভারি · ডেমো স্টোরফ্রন্ট',
  phone: '+880 1700-000000',
  whatsapp: '+8801700000000',
  email: 'kinboni.bd@gmail.com',
  addressEn: 'House 14, Road 7, Dhanmondi, Dhaka 1209, Bangladesh',
  addressBn: 'বাড়ি ১৪, রোড ৭, ধানমন্ডি, ঢাকা ১২০৯, বাংলাদেশ',
  currencySymbol: '৳',
  currencyCode: 'BDT',
  codEnabled: true,
  maintenanceMode: false,
  socialLinks: {
    facebook: 'https://facebook.com',
    instagram: 'https://instagram.com',
    youtube: 'https://youtube.com',
  },
  homepageSections: {
    showHero: true,
    showCategories: true,
    showBestSellers: true,
    showNewArrivals: true,
    showDatesCollection: true,
    showGurCollection: true,
    showCombosCollection: true,
    showPromoBanner: true,
    showWhyChooseUs: true,
    showBrandStory: true,
    showReviews: true,
    showFaq: true,
    showNewsletter: true,
  },
  heroSlider: {
    autoplay: true,
    autoplayDelayMs: 4500,
    transitionEffect: 'fade',
    showArrows: true,
    showPagination: true,
  },
  brandStory: {
    titleEn: 'Rooted in Bangladeshi Food Heritage',
    titleBn: 'বাংলার ঐতিহ্যবাহী খাবারের শিকড়ে',
    bodyEn:
      'KINBONI (কিনবনি) was created to bring honest, traditional food staples to modern Bangladeshi households. From carefully graded dates for daily nourishment and Ramadan gatherings to winter date palm molasses crafted in time-honored batches, every listing is managed directly by our team with transparent weight options and reliable Cash on Delivery.',
    bodyBn:
      'আধুনিক বাংলাদেশি পরিবারের টেবিলে ঐতিহ্যবাহী ও মানসম্মত খাবার পৌঁছে দেওয়ার লক্ষ্যে কিনবনি-র পথচলা। বাছাইকৃত খেজুর থেকে শুরু করে শীতকালীন ঐতিহ্যবাহী খেজুরের গুড় ও গিফট কম্বো—প্রতিটি পণ্য স্বচ্ছ ওজন ও নির্ভরযোগ্য ক্যাশ অন ডেলিভারির মাধ্যমে পৌঁছে দেওয়াই আমাদের লক্ষ্য।',
    sourcingNoteEn:
      'Note: Initial storefront products, prices, and descriptions are sample demonstration listings editable directly from the KINBONI Admin Dashboard.',
    sourcingNoteBn:
      'দ্রষ্টব্য: প্রাথমিক পণ্য, মূল্য ও বিবরণসমূহ ডেমো প্রদর্শনের জন্য দেওয়া হয়েছে, যা অ্যাডমিন ড্যাশবোর্ড থেকে সহজেই পরিবর্তন করা যাবে।',
  },
  aboutUs: {
    titleEn: 'About KINBONI (কিনবনি)',
    titleBn: 'কিনবনি সম্পর্কে',
    bodyEn:
      'KINBONI is a Bangladesh-focused specialty food platform dedicated to premium dates, traditional date palm molasses (khejurer gur), and curated family combo packages. Built with a commitment to clarity, freshness, and straightforward Cash on Delivery across all 64 districts, KINBONI makes shopping for heritage pantry staples effortless.',
    bodyBn:
      'কিনবনি একটি বাংলাদেশভিত্তিক ঐতিহ্যবাহী খাদ্য ই-কমার্স প্ল্যাটফর্ম, যেখানে প্রিমিয়াম খেজুর, ঐতিহ্যবাহী খেজুরের গুড় এবং বিশেষ কম্বো প্যাক পাওয়া যায়। সারা দেশের ৬৪ জেলায় সহজ ক্যাশ অন ডেলিভারি ও স্বচ্ছ সেবার মাধ্যমে খাঁটি পণ্যের অভিজ্ঞতা দেওয়াই আমাদের উদ্দেশ্য।',
  },
  policies: {
    shippingEn:
      'Inside Dhaka City: 1–2 business days. Dhaka Suburbs: 2–3 business days. Outside Dhaka (Nationwide): 2–4 business days. Delivery charges are calculated transparently at checkout and may be updated anytime in Admin Delivery Settings.',
    shippingBn:
      'ঢাকা সিটির ভেতরে ১–২ কর্মদিবস, ঢাকা পার্শ্ববর্তী এলাকায় ২–৩ কর্মদিবস এবং ঢাকার বাইরে সারা বাংলাদেশে ২–৪ কর্মদিবসের মধ্যে ডেলিভারি করা হয়।',
    returnsEn:
      'Please inspect your parcel in front of the delivery rider upon arrival. If any jar is damaged in transit or an incorrect weight variant was delivered, contact our support line within 24 hours with your Order ID for a swift replacement or refund.',
    returnsBn:
      'ডেলিভারি রাইডারের সামনে পার্সেল যাচাই করে নিন। পরিবহনে কোনো ক্ষতি বা ভুল ওজনের পণ্য হলে অর্ডার আইডিসহ ২৪ ঘণ্টার মধ্যে আমাদের সাথে যোগাযোগ করুন।',
    privacyEn:
      'We collect only the customer name, phone number, delivery address, and order details required to fulfill your order and provide order tracking. We never sell or share customer phone numbers with third parties.',
    privacyBn:
      'শুধুমাত্র অর্ডার প্রক্রিয়াকরণ, ডেলিভারি ও ট্র্যাকিংয়ের জন্য গ্রাহকের নাম, ফোন নম্বর ও ঠিকানা সংরক্ষণ করা হয়। গ্রাহকের তথ্য কখনোই তৃতীয় পক্ষের সাথে বিনিময় করা হয় না।',
    termsEn:
      'All prices are listed in Bangladeshi Taka (BDT ৳). Orders placed via Cash on Delivery are confirmed by our fulfillment team before dispatch. Sample catalog entries can be updated or replaced by store administrators at any time.',
    termsBn:
      'সকল মূল্য বাংলাদেশি টাকায় (৳) প্রদর্শিত। ক্যাশ অন ডেলিভারি অর্ডার ডিসপ্যাচের আগে আমাদের টিম কর্তৃক নিশ্চিত করা হয়।',
  },
  faqs: [
    {
      id: 'faq-1',
      questionEn: 'How does Cash on Delivery (COD) work across Bangladesh?',
      questionBn: 'সারা বাংলাদেশে ক্যাশ অন ডেলিভারি কীভাবে কাজ করে?',
      answerEn:
        'Place your order online without any upfront card payment. Pay the exact invoice total in cash directly to the delivery rider when your parcel arrives at your doorstep.',
      answerBn:
        'অগ্রিম পেমেন্ট ছাড়াই অনলাইনে অর্ডার করুন। পণ্য হাতে পাওয়ার পর ডেলিভারি রাইডারের কাছে নির্ধারিত মূল্য নগদ পরিশোধ করুন।',
    },
    {
      id: 'faq-2',
      questionEn: 'How should I store Khejurer Gur (Date Molasses) after delivery?',
      questionBn: 'খেজুরের গুড় হাতে পাওয়ার পর কীভাবে সংরক্ষণ করব?',
      answerEn:
        'Keep Jhola (liquid) Gur in a clean, dry airtight glass jar refrigerated when weather is warm. Store Patali and Danadar Gur in a cool, dry sealed container away from direct moisture.',
      answerBn:
        'ঝোলা গুড় পরিষ্কার ও শুকনো কাচের বয়ামে রেখে গরমের সময় ফ্রিজে সংরক্ষণ করুন। পাটালি ও দানাদার গুড় শুষ্ক ও বাতাসরোধী পাত্রে রাখুন।',
    },
    {
      id: 'faq-3',
      questionEn: 'Can I track my order without creating an account?',
      questionBn: 'অ্যাকাউন্ট ছাড়াই কি আমার অর্ডার ট্র্যাক করা যাবে?',
      answerEn:
        'Yes. Visit our Track Order page and enter your unique KINBONI Order ID (e.g., KB-20261209-1001) along with your phone number to view live fulfillment progress.',
      answerBn:
        'হ্যাঁ, অর্ডার ট্র্যাকিং পেজে গিয়ে আপনার অর্ডার আইডি ও ফোন নম্বর দিয়ে যেকোনো সময় অর্ডারের বর্তমান অবস্থা দেখতে পারবেন।',
    },
    {
      id: 'faq-4',
      questionEn: 'Will bKash, Nagad, or card payments be supported in the future?',
      questionBn: 'ভবিষ্যতে কি বিকাশ, নগদ বা কার্ড পেমেন্ট যুক্ত হবে?',
      answerEn:
        'Cash on Delivery is our active payment method at launch. Our platform architecture is prepared for bKash, Nagad, SSLCommerz, and card gateways once merchant credentials are activated.',
      answerBn:
        'বর্তমানে ক্যাশ অন ডেলিভারি চালু রয়েছে। মার্চেন্ট সংযোগ যুক্ত হলে ভবিষ্যতে বিকাশ, নগদ ও কার্ড পেমেন্ট চালু করা যাবে।',
    },
  ],
  seo: {
    metaTitle: 'KINBONI (কিনবনি) – Pure & Natural Dates, Khejurer Gur & Combos',
    metaDescription:
      'Shop authentic Bangladeshi heritage foods at KINBONI — premium dates, traditional Jhola & Patali Khejurer Gur, and curated combos with nationwide Cash on Delivery.',
  },
  paymentGateways: {
    cod: { enabled: true, label: 'Cash on Delivery (COD)' },
    bkash: { enabled: false, configured: false, label: 'bKash (Coming Soon)' },
    nagad: { enabled: false, configured: false, label: 'Nagad (Coming Soon)' },
    sslcommerz: { enabled: false, configured: false, label: 'SSLCommerz (Coming Soon)' },
    card: { enabled: false, configured: false, label: 'Debit / Credit Card (Coming Soon)' },
  },
};

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeed(): Promise<void> {
  // 1. Seed Roles
  await db
    .insert(roles)
    .values([
      { name: 'customer', description: 'Standard storefront shopper' },
      { name: 'manager', description: 'Operations & order fulfillment manager' },
      { name: 'admin', description: 'Full KINBONI platform administrator' },
    ])
    .onConflictDoNothing({ target: roles.name });

  // 2. Seed Website Settings
  await db
    .insert(websiteSettings)
    .values({
      key: 'site_settings',
      valueJson: JSON.stringify(DEFAULT_SITE_SETTINGS),
    })
    .onConflictDoNothing({ target: websiteSettings.key });

  // 3. Seed Shipping Zones
  const existingZones = await db.select({ count: sql<number>`count(*)::int` }).from(shippingZones);
  if ((existingZones[0]?.count ?? 0) === 0) {
    await db.insert(shippingZones).values([
      {
        nameEn: 'Inside Dhaka City',
        nameBn: 'ঢাকা সিটির ভেতরে',
        code: 'inside_dhaka',
        districtsJson: JSON.stringify(['Dhaka']),
        chargeBdt: 60,
        freeShippingMinBdt: 2500,
        estimatedDaysEn: '1–2 Business Days',
        estimatedDaysBn: '১–২ কর্মদিবস',
        isActive: true,
        sortOrder: 1,
      },
      {
        nameEn: 'Dhaka Suburbs',
        nameBn: 'ঢাকা পার্শ্ববর্তী এলাকা',
        code: 'dhaka_suburbs',
        districtsJson: JSON.stringify(['Gazipur', 'Narayanganj', 'Savar', 'Munshiganj', 'Manikganj', 'Narsingdi']),
        chargeBdt: 100,
        freeShippingMinBdt: 3000,
        estimatedDaysEn: '2–3 Business Days',
        estimatedDaysBn: '২–৩ কর্মদিবস',
        isActive: true,
        sortOrder: 2,
      },
      {
        nameEn: 'Outside Dhaka (Nationwide)',
        nameBn: 'ঢাকার বাইরে (সারা বাংলাদেশ)',
        code: 'outside_dhaka',
        districtsJson: JSON.stringify(['*']),
        chargeBdt: 130,
        freeShippingMinBdt: 3500,
        estimatedDaysEn: '2–4 Business Days',
        estimatedDaysBn: '২–৪ কর্মদিবস',
        isActive: true,
        sortOrder: 3,
      },
    ]);
  }

  // 4. Seed Coupons
  const existingCoupons = await db.select({ count: sql<number>`count(*)::int` }).from(coupons);
  if ((existingCoupons[0]?.count ?? 0) === 0) {
    await db.insert(coupons).values([
      {
        code: 'WELCOME10',
        descriptionEn: '10% off on orders above ৳800 (up to ৳300 discount) — Sample Demo Coupon',
        descriptionBn: '৳৮০০+ অর্ডারে ১০% ছাড় (সর্বোচ্চ ৳৩০০) — ডেমো কুপন',
        discountType: 'percentage',
        discountValue: 10,
        maxDiscountBdt: 300,
        minOrderBdt: 800,
        usageLimit: 500,
        usedCount: 0,
        isActive: true,
      },
      {
        code: 'KINBONI150',
        descriptionEn: 'Flat ৳150 off on orders above ৳1,500 — Sample Demo Coupon',
        descriptionBn: '৳১,৫০০+ অর্ডারে সরাসরি ৳১৫০ ছাড় — ডেমো কুপন',
        discountType: 'fixed',
        discountValue: 150,
        maxDiscountBdt: null,
        minOrderBdt: 1500,
        usageLimit: 300,
        usedCount: 0,
        isActive: true,
      },
    ]);
  }

  // 5. Seed Banners
  const existingBanners = await db.select({ count: sql<number>`count(*)::int` }).from(banners);
  if ((existingBanners[0]?.count ?? 0) === 0) {
    await db.insert(banners).values([
      {
        placement: 'hero',
        titleEn: 'Timeless Bangladeshi Heritage, Delivered Pure.',
        titleBn: 'বাংলার ঐতিহ্যবাহী খাঁটি স্বাদ, সরাসরি আপনার ঘরে।',
        subtitleEn:
          'Discover carefully selected dates, traditional winter date palm molasses (Khejurer Gur), and curated family gift combos across Bangladesh with Cash on Delivery.',
        subtitleBn:
          'বাছাইকৃত প্রিমিয়াম খেজুর, ঐতিহ্যবাহী শীতকালীন খেজুরের গুড় এবং বিশেষ ফ্যামিলি কম্বো প্যাক—সারা বাংলাদেশে নির্ভরযোগ্য ক্যাশ অন ডেলিভারিতে।',
        ctaLabelEn: 'Explore Collection',
        ctaLabelBn: 'পণ্য দেখুন',
        ctaLink: '/shop',
        imageUrl: IMG.hero,
        isActive: true,
        sortOrder: 1,
      },
      {
        placement: 'hero',
        titleEn: 'Artisanal Winter Khejurer Gur Collection',
        titleBn: 'শীতকালীন ঐতিহ্যবাহী খেজুরের গুড় কালেকশন',
        subtitleEn:
          'Rich liquid Jhola Gur, hand-molded Patali discs, and golden Danadar Gur — sample demonstration catalog ready for seasonal batches.',
        subtitleBn:
          'ঝোলা গুড়, পাটালি গুড় এবং দানাদার গুড়ের সমৃদ্ধ সংগ্রহ—পিঠা-পায়েস ও পারিবারিক স্বাদের জন্য।',
        ctaLabelEn: 'Shop Khejurer Gur',
        ctaLabelBn: 'খেজুরের গুড় দেখুন',
        ctaLink: '/category/traditional-date-molasses',
        imageUrl: IMG.jhola,
        isActive: true,
        sortOrder: 2,
      },
      {
        placement: 'promo',
        titleEn: 'Curated Heritage Gift Boxes for Family & Corporate Gifting',
        titleBn: 'পরিবার ও প্রিয়জনদের জন্য বিশেষ হেরিটেজ গিফট বক্স',
        subtitleEn:
          'Combine premium Ajwa & Medjool dates with traditional Khejurer Gur in a single thoughtfully packed gift hamper. Use sample code WELCOME10 at checkout.',
        subtitleBn:
          'প্রিমিয়াম খেজুর ও ঐতিহ্যবাহী খেজুরের গুড়ের সমন্বয়ে সাজানো গিফট হ্যাম্পার। চেকআউটে ডেমো কোড WELCOME10 ব্যবহার করুন।',
        ctaLabelEn: 'View Combo Packages',
        ctaLabelBn: 'কম্বো প্যাক দেখুন',
        ctaLink: '/category/premium-combo-packages',
        imageUrl: IMG.combo,
        isActive: true,
        sortOrder: 1,
      },
    ]);
  }

  // 6. Seed Categories & Demo Products
  const existingCats = await db.select({ count: sql<number>`count(*)::int` }).from(categories);
  if ((existingCats[0]?.count ?? 0) === 0) {
    const insertedCats = await db
      .insert(categories)
      .values([
        {
          nameEn: 'Premium Dates',
          nameBn: 'প্রিমিয়াম খেজুর',
          slug: 'premium-dates',
          descriptionEn:
            'Carefully graded Ajwa, Medjool, Mabroom, and Sukkari date varieties packaged for everyday nourishment and gifting. (Sample demonstration catalog)',
          descriptionBn:
            'দৈনন্দিন পুষ্টি ও উপহারের জন্য বাছাইকৃত আজওয়া, মেডজুল, মাবরুম ও সুক্কারি খেজুর। (ডেমো প্রদর্শনী ক্যাটালগ)',
          imageUrl: IMG.ajwa,
          isVisible: true,
          sortOrder: 1,
        },
        {
          nameEn: 'Traditional Date Molasses',
          nameBn: 'খেজুরের গুড়',
          slug: 'traditional-date-molasses',
          descriptionEn:
            'Traditional Bangladeshi Jhola, Patali, and Danadar Khejurer Gur prepared for winter pitha, payesh, and classic desserts. (Sample demonstration catalog)',
          descriptionBn:
            'শীতের পিঠা-পায়েস ও ঐতিহ্যবাহী মিষ্টান্নের জন্য ঝোলা, পাটালি ও দানাদার খেজুরের গুড়। (ডেমো প্রদর্শনী ক্যাটালগ)',
          imageUrl: IMG.jhola,
          isVisible: true,
          sortOrder: 2,
        },
        {
          nameEn: 'Premium Combo Packages',
          nameBn: 'প্রিমিয়াম কম্বো প্যাক',
          slug: 'premium-combo-packages',
          descriptionEn:
            'Thoughtfully paired date assortments, winter gur bundles, and signature KINBONI heritage gift boxes with combo savings.',
          descriptionBn:
            'সাশ্রয়ী মূল্যে প্রিমিয়াম খেজুর ও ঐতিহ্যবাহী গুড়ের বিশেষ কম্বো এবং হেরিটেজ গিফট বক্স।',
          imageUrl: IMG.combo,
          isVisible: true,
          sortOrder: 3,
        },
      ])
      .returning();

    const catBySlug = Object.fromEntries(insertedCats.map((c) => [c.slug, c.id]));

    const demoProducts = [
      {
        categoryId: catBySlug['premium-dates'],
        nameEn: 'Select Ajwa Dates',
        nameBn: 'সিলেক্ট আজওয়া খেজুর',
        slug: 'select-ajwa-dates',
        shortDescEn: 'Soft, dark mahogany dates with balanced natural sweetness and rich texture.',
        shortDescBn: 'গাঢ় রঙের নরম ও পরিমিত প্রাকৃতিক মিষ্টতার বাছাইকৃত আজওয়া খেজুর।',
        descriptionEn:
          'A demonstration listing representing KINBONI’s flagship Ajwa date variety. Known for its deep dark hue, fine natural wrinkles, and mellow caramel-plum notes, ideal for daily energy, morning routines, and Ramadan tables. All pricing and stock counts shown are editable sample values.',
        descriptionBn:
          'কিনবনি-র অন্যতম জনপ্রিয় আজওয়া খেজুরের ডেমো প্রদর্শনী পণ্য। গাঢ় রঙ, নরম শাঁস এবং পরিমিত প্রাকৃতিক মিষ্টতার জন্য দৈনন্দিন পুষ্টি ও ইফতারে সমান জনপ্রিয়। প্রদর্শিত মূল্য ও স্টক অ্যাডমিন প্যানেল থেকে পরিবর্তনযোগ্য।',
        basePriceBdt: 850,
        discountPriceBdt: 790,
        originInfoEn: 'Sample listing — update verified batch origin details in Admin Dashboard before live sales.',
        originInfoBn: 'ডেমো তথ্য — লাইভ বিক্রয়ের আগে অ্যাডমিন ড্যাশবোর্ড থেকে যাচাইকৃত উৎসের তথ্য যুক্ত করুন।',
        storageInfoEn: 'Store in an airtight box in a cool, dry place or refrigerate for extended freshness.',
        storageInfoBn: 'দীর্ঘদিন সতেজ রাখতে বাতাসরোধী পাত্রে ঠান্ডা ও শুষ্ক স্থানে অথবা ফ্রিজে সংরক্ষণ করুন।',
        specifications: [
          { labelEn: 'Category', labelBn: 'ক্যাটাগরি', valueEn: 'Premium Dates', valueBn: 'প্রিমিয়াম খেজুর' },
          { labelEn: 'Texture', labelBn: 'ধরন', valueEn: 'Soft & Fleshy', valueBn: 'নরম ও রসালো' },
          { labelEn: 'Packaging', labelBn: 'প্যাকেজিং', valueEn: 'Food-grade sealed box', valueBn: 'ফুড-গ্রেড সিলড বক্স' },
          { labelEn: 'Catalog Status', labelBn: 'তথ্যের ধরন', valueEn: 'Sample Demo Listing', valueBn: 'ডেমো প্রদর্শনী পণ্য' },
        ],
        isFeatured: true,
        isBestSeller: true,
        isNewArrival: false,
        images: [IMG.ajwa, IMG.hero],
        variants: [
          { sku: 'KB-AJWA-500', labelEn: '500g Box', labelBn: '৫০০ গ্রাম বক্স', weightGrams: 500, regularPriceBdt: 850, discountPriceBdt: 790, stockQuantity: 45, isDefault: true },
          { sku: 'KB-AJWA-1000', labelEn: '1kg Family Box', labelBn: '১ কেজি ফ্যামিলি বক্স', weightGrams: 1000, regularPriceBdt: 1650, discountPriceBdt: 1490, stockQuantity: 32, isDefault: false },
          { sku: 'KB-AJWA-2000', labelEn: '2kg Value Pack', labelBn: '২ কেজি ভ্যালু প্যাক', weightGrams: 2000, regularPriceBdt: 3200, discountPriceBdt: 2850, stockQuantity: 14, isDefault: false },
        ],
      },
      {
        categoryId: catBySlug['premium-dates'],
        nameEn: 'Jumbo Medjool Dates',
        nameBn: 'জাম্বো মেডজুল খেজুর',
        slug: 'jumbo-medjool-dates',
        shortDescEn: 'Plump amber-brown dates celebrated for rich caramel softness.',
        shortDescBn: 'বড় আকৃতির নরম ও ক্যারামেল স্বাদের প্রিমিয়াম মেডজুল খেজুর।',
        descriptionEn:
          'A demonstration listing for large-grade Medjool dates. Treasured for their generous size, succulent flesh, and deep toffee-like sweetness, Medjool dates are suited for family platters, nutritious snacks, and festive gifting.',
        descriptionBn:
          'বড় আকৃতির জাম্বো মেডজুল খেজুরের ডেমো প্রদর্শনী তালিকা। রসালো শাঁস ও ক্যারামেলধর্মী প্রাকৃতিক স্বাদের জন্য উপহার ও দৈনন্দিন নাশতায় অত্যন্ত মানানসই।',
        basePriceBdt: 950,
        discountPriceBdt: 890,
        originInfoEn: 'Sample listing — update verified batch origin details in Admin Dashboard before live sales.',
        originInfoBn: 'ডেমো তথ্য — লাইভ বিক্রয়ের আগে অ্যাডমিন ড্যাশবোর্ড থেকে যাচাইকৃত উৎসের তথ্য যুক্ত করুন।',
        storageInfoEn: 'Keep refrigerated in a sealed container to maintain plump softness.',
        storageInfoBn: 'নরম ও সতেজ রাখতে বাতাসরোধী পাত্রে ফ্রিজে সংরক্ষণ করুন।',
        specifications: [
          { labelEn: 'Grade', labelBn: 'গ্রেড', valueEn: 'Large / Jumbo (Sample)', valueBn: 'জাম্বো সাইজ (ডেমো)' },
          { labelEn: 'Flavor Profile', labelBn: 'স্বাদ', valueEn: 'Rich Caramel & Honeyed', valueBn: 'ক্যারামেল ও মধুসম মিষ্টতা' },
          { labelEn: 'Packaging', labelBn: 'প্যাকেজিং', valueEn: 'Moisture-locked rigid box', valueBn: 'ময়েশ্চার-লকড বক্স' },
        ],
        isFeatured: true,
        isBestSeller: true,
        isNewArrival: true,
        images: [IMG.medjool, IMG.hero],
        variants: [
          { sku: 'KB-MEDJ-500', labelEn: '500g Box', labelBn: '৫০০ গ্রাম বক্স', weightGrams: 500, regularPriceBdt: 950, discountPriceBdt: 890, stockQuantity: 38, isDefault: true },
          { sku: 'KB-MEDJ-1000', labelEn: '1kg Box', labelBn: '১ কেজি বক্স', weightGrams: 1000, regularPriceBdt: 1850, discountPriceBdt: 1690, stockQuantity: 24, isDefault: false },
        ],
      },
      {
        categoryId: catBySlug['premium-dates'],
        nameEn: 'Select Mabroom Dates',
        nameBn: 'সিলেক্ট মাবরুম খেজুর',
        slug: 'select-mabroom-dates',
        shortDescEn: 'Slender dark-amber dates with pleasant chewy bite and subtle sweetness.',
        shortDescBn: 'লম্বাটে গড়ন ও পরিমিত মিষ্টতার সুস্বাদু মাবরুম খেজুর।',
        descriptionEn:
          'A demonstration listing for Mabroom dates, appreciated by those who prefer a slightly firmer, pleasantly chewy texture with gentle natural sweetness that pairs well with tea or nuts.',
        descriptionBn:
          'যারা অতিরিক্ত মিষ্টি নয় বরং পরিমিত মিষ্টতা ও সুন্দর চিউই টেক্সচারের খেজুর পছন্দ করেন, তাদের জন্য মাবরুম খেজুরের ডেমো প্রদর্শনী।',
        basePriceBdt: 680,
        discountPriceBdt: 620,
        originInfoEn: 'Sample listing — configurable in Admin Dashboard.',
        originInfoBn: 'ডেমো তথ্য — অ্যাডমিন ড্যাশবোর্ড থেকে পরিবর্তনযোগ্য।',
        storageInfoEn: 'Store in a cool, dry place away from direct sunlight.',
        storageInfoBn: 'সরাসরি রোদ থেকে দূরে ঠান্ডা ও শুষ্ক স্থানে সংরক্ষণ করুন।',
        specifications: [
          { labelEn: 'Texture', labelBn: 'ধরন', valueEn: 'Firm & Pleasantly Chewy', valueBn: 'হালকা চিউই ও আঁশযুক্ত' },
          { labelEn: 'Sweetness', labelBn: 'মিষ্টতা', valueEn: 'Mild & Balanced', valueBn: 'পরিমিত মিষ্টি' },
        ],
        isFeatured: false,
        isBestSeller: false,
        isNewArrival: true,
        images: [IMG.medjool, IMG.ajwa],
        variants: [
          { sku: 'KB-MABR-500', labelEn: '500g Box', labelBn: '৫০০ গ্রাম বক্স', weightGrams: 500, regularPriceBdt: 680, discountPriceBdt: 620, stockQuantity: 40, isDefault: true },
          { sku: 'KB-MABR-1000', labelEn: '1kg Box', labelBn: '১ কেজি বক্স', weightGrams: 1000, regularPriceBdt: 1320, discountPriceBdt: 1190, stockQuantity: 22, isDefault: false },
        ],
      },
      {
        categoryId: catBySlug['premium-dates'],
        nameEn: 'Golden Sukkari Dates',
        nameBn: 'গোল্ডেন সুক্কারি খেজুর',
        slug: 'golden-sukkari-dates',
        shortDescEn: 'Melt-in-mouth golden dates with crisp honeyed sweetness.',
        shortDescBn: 'সোনালি রঙের মুখে মিলিয়ে যাওয়া মধুসম স্বাদের সুক্কারি খেজুর।',
        descriptionEn:
          'A demonstration listing for Sukkari dates, beloved across Bangladeshi households for their bright golden-brown color and soft, melt-in-the-mouth sweetness.',
        descriptionBn:
          'সোনালি-বাদামি রঙ ও নরম মিষ্টি স্বাদের সুক্কারি খেজুরের ডেমো প্রদর্শনী পণ্য, যা ছোট-বড় সবার কাছেই অত্যন্ত প্রিয়।',
        basePriceBdt: 560,
        discountPriceBdt: 490,
        originInfoEn: 'Sample listing — configurable in Admin Dashboard.',
        originInfoBn: 'ডেমো তথ্য — অ্যাডমিন ড্যাশবোর্ড থেকে পরিবর্তনযোগ্য।',
        storageInfoEn: 'Refrigerate upon arrival to keep optimal moisture.',
        storageInfoBn: 'সঠিক আর্দ্রতা বজায় রাখতে ফ্রিজে সংরক্ষণ করুন।',
        specifications: [
          { labelEn: 'Texture', labelBn: 'ধরন', valueEn: 'Soft & Creamy', valueBn: 'নরম ও কোমল' },
          { labelEn: 'Ideal For', labelBn: 'উপযোগী', valueEn: 'Daily Snacks & Desserts', valueBn: 'দৈনন্দিন পুষ্টি ও ডেজার্ট' },
        ],
        isFeatured: false,
        isBestSeller: false,
        isNewArrival: true,
        images: [IMG.ajwa, IMG.medjool],
        variants: [
          { sku: 'KB-SUKK-500', labelEn: '500g Box', labelBn: '৫০০ গ্রাম বক্স', weightGrams: 500, regularPriceBdt: 560, discountPriceBdt: 490, stockQuantity: 50, isDefault: true },
          { sku: 'KB-SUKK-1000', labelEn: '1kg Box', labelBn: '১ কেজি বক্স', weightGrams: 1000, regularPriceBdt: 1080, discountPriceBdt: 950, stockQuantity: 28, isDefault: false },
        ],
      },
      {
        categoryId: catBySlug['traditional-date-molasses'],
        nameEn: 'Traditional Jhola Gur (Liquid Date Molasses)',
        nameBn: 'ঐতিহ্যবাহী ঝোলা খেজুরের গুড়',
        slug: 'traditional-jhola-gur',
        shortDescEn: 'Aromatic pourable date palm molasses crafted for pitha, payesh, and warm breakfast dishes.',
        shortDescBn: 'পিঠা, পায়েস ও সকালের রুটির সাথে পরিবেশনের জন্য সুগন্ধি ঝোলা খেজুরের গুড়।',
        descriptionEn:
          'A demonstration listing for traditional Bangladeshi Jhola (Nolen) Khejurer Gur. Rich amber in color with an unmistakable winter palm-sap aroma, packed in leak-resistant food-grade jars for safe nationwide Cash on Delivery.',
        descriptionBn:
          'বাংলার শীতকালীন ঐতিহ্যের অবিচ্ছেদ্য অংশ ঝোলা খেজুরের গুড়ের ডেমো প্রদর্শনী। চিতই পিঠা, ভাপা পিঠা, পায়েস ও রুটির সাথে পরিবেশনের জন্য ফুড-গ্রেড জারে প্যাক করা।',
        basePriceBdt: 520,
        discountPriceBdt: 480,
        originInfoEn: 'Sample seasonal listing — update batch harvest notes in Admin Dashboard.',
        originInfoBn: 'ডেমো মৌসুমি তথ্য — অ্যাডমিন ড্যাশবোর্ড থেকে ব্যাচের তথ্য হালনাগাদ করুন।',
        storageInfoEn: 'Store tightly sealed; refrigerate during warmer months to preserve aroma.',
        storageInfoBn: 'বয়ামের মুখ ভালোভাবে বন্ধ রাখুন এবং গরমের সময় ফ্রিজে সংরক্ষণ করুন।',
        specifications: [
          { labelEn: 'Form', labelBn: 'ধরন', valueEn: 'Liquid / Pourable Molasses', valueBn: 'তরল ঝোলা গুড়' },
          { labelEn: 'Container', labelBn: 'পাত্র', valueEn: 'Leak-sealed food-grade jar', valueBn: 'লিক-প্রুফ ফুড-গ্রেড জার' },
          { labelEn: 'Catalog Status', labelBn: 'তথ্যের ধরন', valueEn: 'Sample Demo Listing', valueBn: 'ডেমো প্রদর্শনী পণ্য' },
        ],
        isFeatured: true,
        isBestSeller: true,
        isNewArrival: false,
        images: [IMG.jhola, IMG.hero],
        variants: [
          { sku: 'KB-JHOLA-1000', labelEn: '1kg Jar', labelBn: '১ কেজি জার', weightGrams: 1000, regularPriceBdt: 520, discountPriceBdt: 480, stockQuantity: 60, isDefault: true },
          { sku: 'KB-JHOLA-2000', labelEn: '2kg Family Pack', labelBn: '২ কেজি ফ্যামিলি প্যাক', weightGrams: 2000, regularPriceBdt: 1000, discountPriceBdt: 910, stockQuantity: 25, isDefault: false },
        ],
      },
      {
        categoryId: catBySlug['traditional-date-molasses'],
        nameEn: 'Traditional Patali Gur (Solid Date Jaggery)',
        nameBn: 'ঐতিহ্যবাহী পাটালি খেজুরের গুড়',
        slug: 'traditional-patali-gur',
        shortDescEn: 'Hand-molded round solid date palm jaggery discs with classic crumbly richness.',
        shortDescBn: 'হাতে তৈরি গোল চাকার ঐতিহ্যবাহী পাটালি খেজুরের গুড়।',
        descriptionEn:
          'A demonstration listing for classic Patali Khejurer Gur. Molded into traditional round discs that break cleanly for vapa pitha, patishapta, sandesh, and warm milk desserts.',
        descriptionBn:
          'ভাপা পিঠা, পাটিসাপটা, পায়েস ও সন্দেশ তৈরির জন্য ঐতিহ্যবাহী গোল চাকার পাটালি গুড়ের ডেমো প্রদর্শনী পণ্য।',
        basePriceBdt: 490,
        discountPriceBdt: 450,
        originInfoEn: 'Sample seasonal listing — update batch details in Admin Dashboard.',
        originInfoBn: 'ডেমো মৌসুমি তথ্য — অ্যাডমিন ড্যাশবোর্ড থেকে হালনাগাদযোগ্য।',
        storageInfoEn: 'Store in a dry, airtight container away from humidity; may be chilled in summer.',
        storageInfoBn: 'আর্দ্রতা থেকে দূরে বাতাসরোধী শুকনো পাত্রে সংরক্ষণ করুন।',
        specifications: [
          { labelEn: 'Form', labelBn: 'ধরন', valueEn: 'Solid Round Patali Discs', valueBn: 'শক্ত গোল পাটালি চাকা' },
          { labelEn: 'Best For', labelBn: 'সেরা ব্যবহার', valueEn: 'Vapa Pitha, Payesh, Sandesh', valueBn: 'ভাপা পিঠা, পায়েস, সন্দেশ' },
        ],
        isFeatured: true,
        isBestSeller: true,
        isNewArrival: false,
        images: [IMG.patali, IMG.hero],
        variants: [
          { sku: 'KB-PATALI-1000', labelEn: '1kg Pack', labelBn: '১ কেজি প্যাক', weightGrams: 1000, regularPriceBdt: 490, discountPriceBdt: 450, stockQuantity: 54, isDefault: true },
          { sku: 'KB-PATALI-2000', labelEn: '2kg Family Pack', labelBn: '২ কেজি ফ্যামিলি প্যাক', weightGrams: 2000, regularPriceBdt: 950, discountPriceBdt: 860, stockQuantity: 19, isDefault: false },
        ],
      },
      {
        categoryId: catBySlug['traditional-date-molasses'],
        nameEn: 'Granular Danadar Gur',
        nameBn: 'দানাদার খেজুরের গুড়',
        slug: 'granular-danadar-gur',
        shortDescEn: 'Soft, crystalline granular date jaggery easy to spoon into tea, kheer, and breakfast bowls.',
        shortDescBn: 'সহজে ব্যবহারযোগ্য দানাদার খেজুরের গুড়—পায়েস, ক্ষীর ও সকালের খাবারের জন্য দারুণ।',
        descriptionEn:
          'A demonstration listing for Danadar Khejurer Gur featuring a delicate granular texture that dissolves effortlessly into milk, oatmeal, payesh, and traditional sweets.',
        descriptionBn:
          'ক্ষীর, পায়েস, চা ও সকালের নাশতায় সহজেই মিশে যাওয়া দানাদার খেজুরের গুড়ের ডেমো প্রদর্শনী পণ্য।',
        basePriceBdt: 540,
        discountPriceBdt: 495,
        originInfoEn: 'Sample seasonal listing — editable in Admin Dashboard.',
        originInfoBn: 'ডেমো মৌসুমি তথ্য — অ্যাডমিন ড্যাশবোর্ড থেকে পরিবর্তনযোগ্য।',
        storageInfoEn: 'Use a clean, dry spoon and keep lid tightly closed after each use.',
        storageInfoBn: 'ব্যবহারের সময় শুকনো চামচ ব্যবহার করুন এবং মুখ ভালোভাবে আটকে রাখুন।',
        specifications: [
          { labelEn: 'Form', labelBn: 'ধরন', valueEn: 'Soft Granular / Crystalline', valueBn: 'নরম দানাদার গুড়' },
          { labelEn: 'Container', labelBn: 'পাত্র', valueEn: 'Wide-mouth sealed jar', valueBn: 'প্রশস্ত মুখের সিলড জার' },
        ],
        isFeatured: false,
        isBestSeller: false,
        isNewArrival: true,
        images: [IMG.patali, IMG.jhola],
        variants: [
          { sku: 'KB-DANA-1000', labelEn: '1kg Jar', labelBn: '১ কেজি জার', weightGrams: 1000, regularPriceBdt: 540, discountPriceBdt: 495, stockQuantity: 35, isDefault: true },
          { sku: 'KB-DANA-2000', labelEn: '2kg Pack', labelBn: '২ কেজি প্যাক', weightGrams: 2000, regularPriceBdt: 1040, discountPriceBdt: 940, stockQuantity: 15, isDefault: false },
        ],
      },
      {
        categoryId: catBySlug['premium-combo-packages'],
        nameEn: 'Premium Dates Trio Combo',
        nameBn: 'প্রিমিয়াম খেজুর ট্রিও কম্বো',
        slug: 'premium-dates-trio-combo',
        shortDescEn: 'Curated 1.5kg trio featuring 500g each of Ajwa, Medjool, and Mabroom dates.',
        shortDescBn: '৫০০ গ্রাম করে আজওয়া, মেডজুল ও মাবরুম—মোট ১.৫ কেজি প্রিমিয়াম খেজুরের কম্বো।',
        descriptionEn:
          'Experience three distinct date profiles in one curated bundle: 500g Select Ajwa, 500g Jumbo Medjool, and 500g Select Mabroom dates packed individually inside a presentation box with combo savings.',
        descriptionBn:
          'একই প্যাকের ভেতর তিনটি ভিন্ন স্বাদের প্রিমিয়াম খেজুর: ৫০০ গ্রাম আজওয়া, ৫০০ গ্রাম জাম্বো মেডজুল ও ৫০০ গ্রাম মাবরুম—বিশেষ কম্বো ছাড়ে।',
        basePriceBdt: 2480,
        discountPriceBdt: 2150,
        originInfoEn: 'Sample combo package — contents and pricing configurable in Admin Dashboard.',
        originInfoBn: 'ডেমো কম্বো প্যাক — অ্যাডমিন ড্যাশবোর্ড থেকে উপাদান ও মূল্য পরিবর্তনযোগ্য।',
        storageInfoEn: 'Keep boxes sealed in a cool dry place or refrigerate.',
        storageInfoBn: 'ঠান্ডা ও শুষ্ক স্থানে বা ফ্রিজে সংরক্ষণ করুন।',
        specifications: [
          { labelEn: 'Includes', labelBn: 'যা থাকছে', valueEn: 'Ajwa 500g + Medjool 500g + Mabroom 500g', valueBn: 'আজওয়া ৫০০ গ্রাম + মেডজুল ৫০০ গ্রাম + মাবরুম ৫০০ গ্রাম' },
          { labelEn: 'Net Weight', labelBn: 'মোট ওজন', valueEn: '1.5 kg', valueBn: '১.৫ কেজি' },
        ],
        isFeatured: true,
        isBestSeller: true,
        isNewArrival: false,
        images: [IMG.combo, IMG.ajwa, IMG.medjool],
        variants: [
          { sku: 'KB-COMBO-DATES-1500', labelEn: '1.5kg Trio Box', labelBn: '১.৫ কেজি ট্রিও বক্স', weightGrams: 1500, regularPriceBdt: 2480, discountPriceBdt: 2150, stockQuantity: 20, isDefault: true },
          { sku: 'KB-COMBO-DATES-3000', labelEn: '3kg Grand Family Trio', labelBn: '৩ কেজি ফ্যামিলি ট্রিও', weightGrams: 3000, regularPriceBdt: 4800, discountPriceBdt: 4090, stockQuantity: 8, isDefault: false },
        ],
      },
      {
        categoryId: catBySlug['premium-combo-packages'],
        nameEn: 'Winter Gur Combo',
        nameBn: 'শীতকালীন গুড় কম্বো',
        slug: 'winter-gur-combo',
        shortDescEn: 'Complete winter pitha pantry bundle: 1kg Jhola Gur + 1kg Patali Gur.',
        shortDescBn: 'শীতের পিঠা উৎসবের সম্পূর্ণ কম্বো: ১ কেজি ঝোলা গুড় + ১ কেজি পাটালি গুড়।',
        descriptionEn:
          'Bring home both classic forms of traditional Bangladeshi date molasses in one value bundle: 1kg aromatic Jhola Gur jar paired with 1kg solid Patali Gur discs.',
        descriptionBn:
          'শীতকালীন পিঠা-পায়েসের জন্য ১ কেজি ঝোলা গুড় ও ১ কেজি পাটালি গুড়ের সাশ্রয়ী ডেমো কম্বো প্যাক।',
        basePriceBdt: 1010,
        discountPriceBdt: 890,
        originInfoEn: 'Sample combo package — editable in Admin Dashboard.',
        originInfoBn: 'ডেমো কম্বো প্যাক — অ্যাডমিন ড্যাশবোর্ড থেকে পরিবর্তনযোগ্য।',
        storageInfoEn: 'Refrigerate Jhola Gur in warm weather; store Patali in a dry sealed box.',
        storageInfoBn: 'ঝোলা গুড় ফ্রিজে এবং পাটালি গুড় শুকনো বাতাসরোধী পাত্রে রাখুন।',
        specifications: [
          { labelEn: 'Includes', labelBn: 'যা থাকছে', valueEn: '1kg Jhola Gur + 1kg Patali Gur', valueBn: '১ কেজি ঝোলা গুড় + ১ কেজি পাটালি গুড়' },
          { labelEn: 'Net Weight', labelBn: 'মোট ওজন', valueEn: '2.0 kg', valueBn: '২ কেজি' },
        ],
        isFeatured: true,
        isBestSeller: false,
        isNewArrival: true,
        images: [IMG.jhola, IMG.patali],
        variants: [
          { sku: 'KB-COMBO-GUR-2000', labelEn: '2kg Standard Combo', labelBn: '২ কেজি স্ট্যান্ডার্ড কম্বো', weightGrams: 2000, regularPriceBdt: 1010, discountPriceBdt: 890, stockQuantity: 26, isDefault: true },
          { sku: 'KB-COMBO-GUR-3000', labelEn: '3kg Complete Trio (+Danadar)', labelBn: '৩ কেজি সম্পূর্ণ কম্বো (+দানাদার)', weightGrams: 3000, regularPriceBdt: 1550, discountPriceBdt: 1350, stockQuantity: 12, isDefault: false },
        ],
      },
      {
        categoryId: catBySlug['premium-combo-packages'],
        nameEn: 'KINBONI Heritage Gift Box',
        nameBn: 'কিনবনি হেরিটেজ গিফট বক্স',
        slug: 'kinboni-heritage-gift-box',
        shortDescEn: 'Signature deep-green presentation hamper with Ajwa, Medjool, Jhola Gur & Patali Gur.',
        shortDescBn: 'আজওয়া, মেডজুল, ঝোলা গুড় ও পাটালি গুড়ের সমন্বয়ে সাজানো সিগনেচার গিফট হ্যাম্পার।',
        descriptionEn:
          'Our signature gifting centerpiece pairing KINBONI’s finest selections: 500g Select Ajwa Dates, 500g Jumbo Medjool Dates, 500g Jhola Gur in a glass jar, and 500g parchment-wrapped Patali Gur discs inside a rigid forest-green presentation box.',
        descriptionBn:
          'প্রিয়জন ও কর্পোরেট উপহারের জন্য আমাদের সিগনেচার হেরিটেজ গিফট বক্স: ৫০০ গ্রাম আজওয়া খেজুর, ৫০০ গ্রাম মেডজুল খেজুর, ৫০০ গ্রাম ঝোলা গুড় এবং ৫০০ গ্রাম পাটালি গুড়।',
        basePriceBdt: 2850,
        discountPriceBdt: 2490,
        originInfoEn: 'Sample gift hamper — contents and gift messaging customizable from Admin Dashboard.',
        originInfoBn: 'ডেমো গিফট হ্যাম্পার — অ্যাডমিন ড্যাশবোর্ড থেকে তথ্য পরিবর্তনযোগ্য।',
        storageInfoEn: 'Keep in a cool, dry place; refrigerate open jars.',
        storageInfoBn: 'ঠান্ডা ও শুষ্ক স্থানে রাখুন; বয়াম খোলার পর ফ্রিজে সংরক্ষণ করুন।',
        specifications: [
          { labelEn: 'Includes', labelBn: 'যা থাকছে', valueEn: 'Ajwa 500g + Medjool 500g + Jhola 500g + Patali 500g', valueBn: 'আজওয়া ৫০০ গ্রাম + মেডজুল ৫০০ গ্রাম + ঝোলা ৫০০ গ্রাম + পাটালি ৫০০ গ্রাম' },
          { labelEn: 'Presentation', labelBn: 'উপস্থাপনা', valueEn: 'Forest-green rigid keepsake gift box', valueBn: 'প্রিমিয়াম গিফট বক্স' },
        ],
        isFeatured: true,
        isBestSeller: true,
        isNewArrival: true,
        images: [IMG.combo, IMG.hero],
        variants: [
          { sku: 'KB-GIFT-HERITAGE-2000', labelEn: '2kg Signature Gift Box', labelBn: '২ কেজি সিগনেচার গিফট বক্স', weightGrams: 2000, regularPriceBdt: 2850, discountPriceBdt: 2490, stockQuantity: 7, isDefault: true },
        ],
      },
    ];

    const createdProducts: { id: number; slug: string; defaultVariantId: number; nameEn: string; nameBn: string; variantLabel: string; price: number; regular: number; image: string }[] = [];

    for (const p of demoProducts) {
      const [insertedProduct] = await db
        .insert(products)
        .values({
          categoryId: p.categoryId,
          nameEn: p.nameEn,
          nameBn: p.nameBn,
          slug: p.slug,
          shortDescEn: p.shortDescEn,
          shortDescBn: p.shortDescBn,
          descriptionEn: p.descriptionEn,
          descriptionBn: p.descriptionBn,
          basePriceBdt: p.basePriceBdt,
          discountPriceBdt: p.discountPriceBdt,
          originInfoEn: p.originInfoEn,
          originInfoBn: p.originInfoBn,
          storageInfoEn: p.storageInfoEn,
          storageInfoBn: p.storageInfoBn,
          specificationsJson: JSON.stringify(p.specifications),
          isPublished: true,
          isFeatured: p.isFeatured,
          isBestSeller: p.isBestSeller,
          isNewArrival: p.isNewArrival,
          isSampleData: true,
          metaTitle: `${p.nameEn} | KINBONI (কিনবনি)`,
          metaDescription: p.shortDescEn,
        })
        .returning();

      for (let idx = 0; idx < p.images.length; idx++) {
        await db.insert(productImages).values({
          productId: insertedProduct.id,
          url: p.images[idx],
          altEn: p.nameEn,
          altBn: p.nameBn,
          isPrimary: idx === 0,
          sortOrder: idx,
        });
      }

      let defaultVariantId = 0;
      let defaultVariantLabel = '';
      let defaultPrice = p.discountPriceBdt ?? p.basePriceBdt;
      let defaultRegular = p.basePriceBdt;

      for (const v of p.variants) {
        const [insertedVariant] = await db
          .insert(productVariants)
          .values({
            productId: insertedProduct.id,
            sku: v.sku,
            labelEn: v.labelEn,
            labelBn: v.labelBn,
            weightGrams: v.weightGrams,
            regularPriceBdt: v.regularPriceBdt,
            discountPriceBdt: v.discountPriceBdt,
            stockQuantity: v.stockQuantity,
            lowStockThreshold: 10,
            isDefault: v.isDefault,
            isActive: true,
          })
          .returning();

        await db.insert(inventoryLogs).values({
          variantId: insertedVariant.id,
          productId: insertedProduct.id,
          changeAmount: v.stockQuantity,
          previousStock: 0,
          newStock: v.stockQuantity,
          reason: 'initial_seed',
          referenceId: 'DEMO-SEED',
        });

        if (v.isDefault) {
          defaultVariantId = insertedVariant.id;
          defaultVariantLabel = v.labelEn;
          defaultPrice = v.discountPriceBdt ?? v.regularPriceBdt;
          defaultRegular = v.regularPriceBdt;
        }
      }

      createdProducts.push({
        id: insertedProduct.id,
        slug: insertedProduct.slug,
        defaultVariantId,
        nameEn: p.nameEn,
        nameBn: p.nameBn,
        variantLabel: defaultVariantLabel,
        price: defaultPrice,
        regular: defaultRegular,
        image: p.images[0],
      });
    }

    // 7. Seed Sample Reviews (clearly authentic demonstration customer feedback)
    const ajwaProd = createdProducts.find((c) => c.slug === 'select-ajwa-dates');
    const jholaProd = createdProducts.find((c) => c.slug === 'traditional-jhola-gur');
    const comboProd = createdProducts.find((c) => c.slug === 'kinboni-heritage-gift-box');
    const pataliProd = createdProducts.find((c) => c.slug === 'traditional-patali-gur');

    if (ajwaProd && jholaProd && comboProd && pataliProd) {
      await db.insert(reviews).values([
        {
          productId: ajwaProd.id,
          authorName: 'Farhana Rahman',
          authorLocation: 'Dhanmondi, Dhaka',
          rating: 5,
          comment:
            'Soft texture, clean sealed packaging, and prompt Cash on Delivery in Dhaka. Looking forward to ordering again for Ramadan.',
          isVerifiedPurchase: true,
          isApproved: true,
        },
        {
          productId: jholaProd.id,
          authorName: 'Mahmudul Hasan',
          authorLocation: 'Uttara, Dhaka',
          rating: 5,
          comment:
            'Rich aroma and leak-proof glass jar delivery. Made winter chitoi pitha at home and the entire family loved the flavor.',
          isVerifiedPurchase: true,
          isApproved: true,
        },
        {
          productId: comboProd.id,
          authorName: 'Nusrat Jahan',
          authorLocation: 'Chattogram',
          rating: 5,
          comment:
            'Ordered the Heritage Gift Box for my parents in Chattogram. Arrived neatly packed in 3 days with easy COD payment.',
          isVerifiedPurchase: true,
          isApproved: true,
        },
        {
          productId: pataliProd.id,
          authorName: 'Tanvir Ahmed',
          authorLocation: 'Sylhet',
          rating: 4,
          comment:
            'Well-packed Patali discs that arrived intact. Great balance of sweetness for homemade payesh.',
          isVerifiedPurchase: true,
          isApproved: true,
        },
      ]);
    }

    // 8. Seed 3 Sample Historical Orders so Admin Dashboard charts & order table start rich & live
    const existingOrders = await db.select({ count: sql<number>`count(*)::int` }).from(orders);
    if ((existingOrders[0]?.count ?? 0) === 0 && ajwaProd && jholaProd && comboProd) {
      const zones = await db.select().from(shippingZones);
      const dhakaZone = zones.find((z) => z.code === 'inside_dhaka');
      const outsideZone = zones.find((z) => z.code === 'outside_dhaka');

      const sampleOrders = [
        {
          orderNumber: 'KB-20261206-1001',
          customerName: 'Farhana Rahman (Sample)',
          customerPhone: '01711000101',
          district: 'Dhaka',
          area: 'Dhanmondi',
          fullAddress: 'House 14, Road 7/A, Dhanmondi, Dhaka',
          shippingZoneId: dhakaZone?.id ?? null,
          shippingZoneName: 'Inside Dhaka City',
          subtotalBdt: 1580,
          deliveryChargeBdt: 60,
          discountBdt: 150,
          couponCode: 'KINBONI150',
          totalBdt: 1490,
          paymentStatus: 'paid',
          orderStatus: 'delivered',
          daysAgo: 3,
          items: [
            { prod: ajwaProd, qty: 2 },
          ],
        },
        {
          orderNumber: 'KB-20261207-1002',
          customerName: 'Nusrat Jahan (Sample)',
          customerPhone: '01811000202',
          district: 'Chattogram',
          area: 'Nasirabad',
          fullAddress: 'Road 4, Nasirabad Housing Society, Chattogram',
          shippingZoneId: outsideZone?.id ?? null,
          shippingZoneName: 'Outside Dhaka (Nationwide)',
          subtotalBdt: 2490,
          deliveryChargeBdt: 130,
          discountBdt: 249,
          couponCode: 'WELCOME10',
          totalBdt: 2371,
          paymentStatus: 'unpaid',
          orderStatus: 'confirmed',
          daysAgo: 2,
          items: [
            { prod: comboProd, qty: 1 },
          ],
        },
        {
          orderNumber: 'KB-20261208-1003',
          customerName: 'Mahmudul Hasan (Sample)',
          customerPhone: '01911000303',
          district: 'Dhaka',
          area: 'Uttara Sector 7',
          fullAddress: 'House 22, Road 11, Sector 7, Uttara, Dhaka',
          shippingZoneId: dhakaZone?.id ?? null,
          shippingZoneName: 'Inside Dhaka City',
          subtotalBdt: 960,
          deliveryChargeBdt: 60,
          discountBdt: 0,
          couponCode: null,
          totalBdt: 1020,
          paymentStatus: 'unpaid',
          orderStatus: 'pending',
          daysAgo: 0,
          items: [
            { prod: jholaProd, qty: 2 },
          ],
        },
      ];

      for (const so of sampleOrders) {
        const createdDate = new Date(Date.now() - so.daysAgo * 86400000);
        const [insertedOrder] = await db
          .insert(orders)
          .values({
            orderNumber: so.orderNumber,
            customerName: so.customerName,
            customerPhone: so.customerPhone,
            district: so.district,
            area: so.area,
            fullAddress: so.fullAddress,
            shippingZoneId: so.shippingZoneId,
            shippingZoneName: so.shippingZoneName,
            subtotalBdt: so.subtotalBdt,
            deliveryChargeBdt: so.deliveryChargeBdt,
            discountBdt: so.discountBdt,
            couponCode: so.couponCode,
            totalBdt: so.totalBdt,
            paymentMethod: 'cod',
            paymentStatus: so.paymentStatus,
            orderStatus: so.orderStatus,
            adminNotes: 'Initial sample demonstration order',
            createdAt: createdDate,
            updatedAt: createdDate,
          })
          .returning();

        for (const it of so.items) {
          await db.insert(orderItems).values({
            orderId: insertedOrder.id,
            productId: it.prod.id,
            variantId: it.prod.defaultVariantId,
            productNameSnapshotEn: it.prod.nameEn,
            productNameSnapshotBn: it.prod.nameBn,
            variantLabelSnapshot: it.prod.variantLabel,
            imageSnapshot: it.prod.image,
            unitPriceBdt: it.prod.price,
            regularPriceBdt: it.prod.regular,
            quantity: it.qty,
            lineTotalBdt: it.prod.price * it.qty,
          });
        }

        await db.insert(payments).values({
          orderId: insertedOrder.id,
          provider: 'cod',
          amountBdt: so.totalBdt,
          status: so.paymentStatus === 'paid' ? 'collected' : 'pending',
          paidAt: so.paymentStatus === 'paid' ? createdDate : null,
        });
      }
    }
  }
}

export async function getSiteSettings(): Promise<SiteSettingsDTO> {
  try {
    const rows = await db
      .select()
      .from(websiteSettings)
      .where(eq(websiteSettings.key, 'site_settings'))
      .limit(1);
    if (!rows.length) return DEFAULT_SITE_SETTINGS;
    const parsed = JSON.parse(rows[0].valueJson);
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...parsed,
      socialLinks: { ...DEFAULT_SITE_SETTINGS.socialLinks, ...(parsed.socialLinks ?? {}) },
      homepageSections: {
        ...DEFAULT_SITE_SETTINGS.homepageSections,
        ...(parsed.homepageSections ?? {}),
      },
      brandStory: { ...DEFAULT_SITE_SETTINGS.brandStory, ...(parsed.brandStory ?? {}) },
      aboutUs: { ...DEFAULT_SITE_SETTINGS.aboutUs, ...(parsed.aboutUs ?? {}) },
      policies: { ...DEFAULT_SITE_SETTINGS.policies, ...(parsed.policies ?? {}) },
      seo: { ...DEFAULT_SITE_SETTINGS.seo, ...(parsed.seo ?? {}) },
      paymentGateways: {
        ...DEFAULT_SITE_SETTINGS.paymentGateways,
        ...(parsed.paymentGateways ?? {}),
        bkash: {
          ...DEFAULT_SITE_SETTINGS.paymentGateways.bkash,
          configured: Boolean(process.env.BKASH_APP_KEY && process.env.BKASH_APP_SECRET),
        },
        nagad: {
          ...DEFAULT_SITE_SETTINGS.paymentGateways.nagad,
          configured: Boolean(process.env.NAGAD_MERCHANT_ID),
        },
        sslcommerz: {
          ...DEFAULT_SITE_SETTINGS.paymentGateways.sslcommerz,
          configured: Boolean(process.env.SSLCOMMERZ_STORE_ID && process.env.SSLCOMMERZ_STORE_PASSWD),
        },
      },
    };
  } catch (error) {
    console.error('Failed to read site_settings:', error);
    return DEFAULT_SITE_SETTINGS;
  }
}
