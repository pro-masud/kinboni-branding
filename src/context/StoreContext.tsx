import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as fbSignOut } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import { apiRequest, getRefreshToken, setAuthTokens } from '../lib/api.ts';
import type {
  BannerDTO,
  CartDTO,
  CategoryDTO,
  Lang,
  ProductDTO,
  ShippingZoneDTO,
  SiteSettingsDTO,
  UserDTO,
} from '../types/ecommerce.ts';

export interface StoreReviewItem {
  id: number;
  productId: number;
  authorName: string;
  authorLocation: string | null;
  rating: number;
  comment: string;
  isVerifiedPurchase: boolean;
  createdAt: string;
  productNameEn: string;
  productNameBn: string;
  productSlug: string;
}

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface StoreContextValue {
  pathname: string;
  searchParams: URLSearchParams;
  navigate: (to: string) => void;
  lang: Lang;
  setLang: (l: Lang) => void;
  loadingBootstrap: boolean;
  bootstrapError: string | null;
  settings: SiteSettingsDTO | null;
  categories: CategoryDTO[];
  banners: BannerDTO[];
  shippingZones: ShippingZoneDTO[];
  products: ProductDTO[];
  reviews: StoreReviewItem[];
  refreshBootstrap: () => Promise<void>;
  cart: CartDTO;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
  refreshCart: () => Promise<void>;
  addToCart: (productId: number, variantId: number, quantity?: number, openDrawer?: boolean) => Promise<void>;
  updateCartItem: (itemId: number, payload: { quantity?: number; variantId?: number }) => Promise<void>;
  removeCartItem: (itemId: number) => Promise<void>;
  applyCoupon: (code: string) => Promise<boolean>;
  removeCoupon: () => Promise<void>;
  user: UserDTO | null;
  setUserSession: (user: UserDTO | null, accessToken?: string | null, refreshToken?: string | null) => void;
  signInWithGoogle: () => Promise<UserDTO | null>;
  logout: () => Promise<void>;
  wishlistIds: number[];
  toggleWishlist: (productId: number) => Promise<void>;
  quickViewProduct: ProductDTO | null;
  setQuickViewProduct: (p: ProductDTO | null) => void;
  toasts: ToastMessage[];
  notify: (text: string, type?: 'success' | 'error' | 'info') => void;
}

const EMPTY_CART: CartDTO = {
  sessionId: '',
  items: [],
  itemCount: 0,
  subtotalBdt: 0,
  couponCode: null,
  discountBdt: 0,
};

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locationUrl, setLocationUrl] = useState<string>(
    () => window.location.pathname + window.location.search
  );
  const [lang, setLangState] = useState<Lang>(() => {
    try {
      return window.localStorage.getItem('kinboni_lang') === 'bn' ? 'bn' : 'en';
    } catch {
      return 'en';
    }
  });

  const [loadingBootstrap, setLoadingBootstrap] = useState(true);
  const [bootstrapError, setBootstrapError] = useState<string | null>(null);
  const [settings, setSettings] = useState<SiteSettingsDTO | null>(null);
  const [categories, setCategories] = useState<CategoryDTO[]>([]);
  const [banners, setBanners] = useState<BannerDTO[]>([]);
  const [shippingZones, setShippingZones] = useState<ShippingZoneDTO[]>([]);
  const [products, setProducts] = useState<ProductDTO[]>([]);
  const [reviews, setReviews] = useState<StoreReviewItem[]>([]);

  const [cart, setCart] = useState<CartDTO>(EMPTY_CART);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  const [user, setUser] = useState<UserDTO | null>(null);
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductDTO | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const parsedUrl = new URL(locationUrl, window.location.origin);
  const pathname = parsedUrl.pathname;
  const searchParams = parsedUrl.searchParams;

  const notify = useCallback((text: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3800);
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    document.documentElement.lang = next;
    try {
      window.localStorage.setItem('kinboni_lang', next);
    } catch {
      // ignore storage failure
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const navigate = useCallback((to: string) => {
    const target = to.startsWith('/') ? to : `/${to}`;
    if (window.location.pathname + window.location.search !== target) {
      window.history.pushState({}, '', target);
    }
    setLocationUrl(target);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  useEffect(() => {
    const onPop = () => {
      setLocationUrl(window.location.pathname + window.location.search);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      setBootstrapError(null);
      const data = await apiRequest<{
        settings: SiteSettingsDTO;
        categories: CategoryDTO[];
        banners: BannerDTO[];
        shippingZones: ShippingZoneDTO[];
        products: ProductDTO[];
        reviews: StoreReviewItem[];
      }>('/api/storefront/bootstrap');
      setSettings(data.settings);
      setCategories(data.categories);
      setBanners(data.banners);
      setShippingZones(data.shippingZones);
      setProducts(data.products);
      setReviews(data.reviews);
    } catch (err) {
      setBootstrapError(err instanceof Error ? err.message : 'Unable to connect to KINBONI store.');
    } finally {
      setLoadingBootstrap(false);
    }
  }, []);

  const refreshCart = useCallback(async () => {
    try {
      const dto = await apiRequest<CartDTO>('/api/cart');
      setCart(dto);
    } catch {
      // keep existing cart on transient error
    }
  }, []);

  const loadWishlist = useCallback(async () => {
    try {
      const data = await apiRequest<{ productIds: number[] }>('/api/account/wishlist');
      setWishlistIds(data.productIds);
    } catch {
      setWishlistIds([]);
    }
  }, []);

  useEffect(() => {
    refreshBootstrap();
    refreshCart();
  }, [refreshBootstrap, refreshCart]);

  // Listen to Firebase Auth state (Google Sign-In)
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        try {
          const idToken = await fbUser.getIdToken();
          setAuthTokens(idToken, null);
          const me = await apiRequest<{ user: UserDTO }>('/api/auth/me');
          setUser(me.user);
          await loadWishlist();
          await refreshCart();
        } catch {
          // ignore if token verification fails
        }
      }
    });
    return () => unsub();
  }, [loadWishlist, refreshCart]);

  const setUserSession = useCallback(
    (nextUser: UserDTO | null, accessToken?: string | null, refreshToken?: string | null) => {
      if (accessToken !== undefined) {
        setAuthTokens(accessToken, refreshToken);
      }
      setUser(nextUser);
      if (nextUser) {
        loadWishlist();
        refreshCart();
      } else {
        setWishlistIds([]);
      }
    },
    [loadWishlist, refreshCart]
  );

  const signInWithGoogle = useCallback(async (): Promise<UserDTO | null> => {
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      setAuthTokens(idToken, null);
      const me = await apiRequest<{ user: UserDTO }>('/api/auth/me');
      setUser(me.user);
      await loadWishlist();
      await refreshCart();
      notify(`Welcome, ${me.user.fullName}!`, 'success');
      return me.user;
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Google Sign-In cancelled or unavailable.', 'error');
      return null;
    }
  }, [loadWishlist, notify, refreshCart]);

  const logout = useCallback(async () => {
    try {
      const rt = getRefreshToken();
      if (rt) {
        await apiRequest('/api/auth/logout', {
          method: 'POST',
          body: JSON.stringify({ refreshToken: rt }),
        });
      }
      await fbSignOut(auth).catch(() => {});
    } finally {
      setAuthTokens(null, null);
      setUser(null);
      setWishlistIds([]);
      notify(lang === 'bn' ? 'সফলভাবে লগআউট হয়েছে।' : 'Signed out successfully.', 'info');
    }
  }, [lang, notify]);

  const addToCart = useCallback(
    async (productId: number, variantId: number, quantity = 1, openDrawer = true) => {
      try {
        const dto = await apiRequest<CartDTO>('/api/cart/items', {
          method: 'POST',
          body: JSON.stringify({ productId, variantId, quantity }),
        });
        setCart(dto);
        if (openDrawer) setCartDrawerOpen(true);
        notify(lang === 'bn' ? 'পণ্যটি ব্যাগে যোগ করা হয়েছে।' : 'Added to your bag.', 'success');
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not add item.', 'error');
      }
    },
    [lang, notify]
  );

  const updateCartItem = useCallback(
    async (itemId: number, payload: { quantity?: number; variantId?: number }) => {
      try {
        const dto = await apiRequest<CartDTO>(`/api/cart/items/${itemId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setCart(dto);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not update cart.', 'error');
      }
    },
    [notify]
  );

  const removeCartItem = useCallback(
    async (itemId: number) => {
      try {
        const dto = await apiRequest<CartDTO>(`/api/cart/items/${itemId}`, {
          method: 'DELETE',
        });
        setCart(dto);
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not remove item.', 'error');
      }
    },
    [notify]
  );

  const applyCoupon = useCallback(
    async (code: string): Promise<boolean> => {
      try {
        const dto = await apiRequest<CartDTO>('/api/cart/coupon', {
          method: 'POST',
          body: JSON.stringify({ code }),
        });
        setCart(dto);
        notify(
          lang === 'bn' ? `কুপন ${code.toUpperCase()} প্রয়োগ করা হয়েছে।` : `Coupon ${code.toUpperCase()} applied.`,
          'success'
        );
        return true;
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Invalid coupon code.', 'error');
        return false;
      }
    },
    [lang, notify]
  );

  const removeCoupon = useCallback(async () => {
    try {
      const dto = await apiRequest<CartDTO>('/api/cart/coupon', { method: 'DELETE' });
      setCart(dto);
      notify(lang === 'bn' ? 'কুপন সরানো হয়েছে।' : 'Coupon removed.', 'info');
    } catch {
      // ignore
    }
  }, [lang, notify]);

  const toggleWishlist = useCallback(
    async (productId: number) => {
      if (!user) {
        notify(
          lang === 'bn'
            ? 'উইশলিস্ট সংরক্ষণ করতে অনুগ্রহ করে লগইন করুন।'
            : 'Please sign in to save items to your wishlist.',
          'info'
        );
        navigate('/account');
        return;
      }
      const isSaved = wishlistIds.includes(productId);
      try {
        if (isSaved) {
          await apiRequest(`/api/account/wishlist/${productId}`, { method: 'DELETE' });
          setWishlistIds((prev) => prev.filter((id) => id !== productId));
          notify(lang === 'bn' ? 'উইশলিস্ট থেকে সরানো হয়েছে।' : 'Removed from wishlist.', 'info');
        } else {
          await apiRequest('/api/account/wishlist', {
            method: 'POST',
            body: JSON.stringify({ productId }),
          });
          setWishlistIds((prev) => [...prev, productId]);
          notify(lang === 'bn' ? 'উইশলিস্টে সংরক্ষিত হয়েছে।' : 'Saved to wishlist.', 'success');
        }
      } catch (err) {
        notify(err instanceof Error ? err.message : 'Could not update wishlist.', 'error');
      }
    },
    [lang, navigate, notify, user, wishlistIds]
  );

  return (
    <StoreContext.Provider
      value={{
        pathname,
        searchParams,
        navigate,
        lang,
        setLang,
        loadingBootstrap,
        bootstrapError,
        settings,
        categories,
        banners,
        shippingZones,
        products,
        reviews,
        refreshBootstrap,
        cart,
        cartDrawerOpen,
        setCartDrawerOpen,
        refreshCart,
        addToCart,
        updateCartItem,
        removeCartItem,
        applyCoupon,
        removeCoupon,
        user,
        setUserSession,
        signInWithGoogle,
        logout,
        wishlistIds,
        toggleWishlist,
        quickViewProduct,
        setQuickViewProduct,
        toasts,
        notify,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
