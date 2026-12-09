import React, { useEffect, useState } from 'react';
import { Heart, LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { ProductCard } from '../components/ProductCard.tsx';
import { apiRequest } from '../lib/api.ts';
import { BANGLADESH_DISTRICTS, formatBdt } from '../lib/commerce.ts';
import { ORDER_STATUS_LABELS, pickLang, UI_TEXT } from '../lib/i18n.ts';
import type { AddressDTO, OrderDTO, ProductDTO, UserDTO } from '../types/ecommerce.ts';

export const AccountPage: React.FC = () => {
  const {
    user,
    setUserSession,
    signInWithGoogle,
    logout,
    searchParams,
    navigate,
    lang,
    setLang,
    notify,
  } = useStore();
  const t = UI_TEXT[lang];

  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const initialTab = searchParams.get('tab') || 'orders';
  const [tab, setTab] = useState<'orders' | 'wishlist' | 'addresses' | 'profile'>(
    initialTab === 'wishlist' || initialTab === 'addresses' || initialTab === 'profile'
      ? initialTab
      : 'orders'
  );

  const [orders, setOrders] = useState<OrderDTO[]>([]);
  const [wishlistProducts, setWishlistProducts] = useState<ProductDTO[]>([]);
  const [addresses, setAddresses] = useState<AddressDTO[]>([]);

  // Profile & password forms
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [curPass, setCurPass] = useState('');
  const [newPass, setNewPass] = useState('');

  // New Address Form
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState('Home');
  const [addrName, setAddrName] = useState('');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrDistrict, setAddrDistrict] = useState('Dhaka');
  const [addrArea, setAddrArea] = useState('');
  const [addrFull, setAddrFull] = useState('');

  useEffect(() => {
    if (!user) return;
    setProfileName(user.fullName || '');
    setProfilePhone(user.phone || '');
    setAddrName(user.fullName || '');
    setAddrPhone(user.phone || '');

    apiRequest<{ orders: OrderDTO[] }>('/api/account/orders')
      .then((r) => setOrders(r.orders))
      .catch(() => {});
    apiRequest<{ products: ProductDTO[] }>('/api/account/wishlist')
      .then((r) => setWishlistProducts(r.products))
      .catch(() => {});
    apiRequest<{ addresses: AddressDTO[] }>('/api/account/addresses')
      .then((r) => setAddresses(r.addresses))
      .catch(() => {});
  }, [user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await apiRequest<{ user: UserDTO; accessToken: string; refreshToken: string }>(
        '/api/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ identifier: identifier.trim(), password }),
        }
      );
      setUserSession(res.user, res.accessToken, res.refreshToken);
      notify(`Welcome back, ${res.user.fullName}!`, 'success');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await apiRequest<{ user: UserDTO; accessToken: string; refreshToken: string }>(
        '/api/auth/register',
        {
          method: 'POST',
          body: JSON.stringify({
            fullName: regName.trim(),
            phone: regPhone.trim(),
            email: regEmail.trim() || undefined,
            password,
          }),
        }
      );
      setUserSession(res.user, res.accessToken, res.refreshToken);
      notify(`Account created for ${res.user.fullName}!`, 'success');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ user: UserDTO }>('/api/auth/profile', {
        method: 'PATCH',
        body: JSON.stringify({
          fullName: profileName.trim(),
          phone: profilePhone.trim() || null,
          preferredLang: lang,
        }),
      });
      setUserSession(res.user);
      notify(lang === 'bn' ? 'প্রোফাইল হালনাগাদ হয়েছে।' : 'Profile updated.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update profile.', 'error');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ currentPassword: curPass || undefined, newPassword: newPass }),
      });
      setCurPass('');
      setNewPass('');
      notify('Password updated successfully.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to update password.', 'error');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ address: AddressDTO }>('/api/account/addresses', {
        method: 'POST',
        body: JSON.stringify({
          label: addrLabel,
          fullName: addrName,
          phone: addrPhone,
          district: addrDistrict,
          area: addrArea,
          fullAddress: addrFull,
          isDefault: addresses.length === 0,
        }),
      });
      setAddresses((prev) => [res.address, ...prev]);
      setShowAddrForm(false);
      setAddrArea('');
      setAddrFull('');
      notify('Address saved.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save address.', 'error');
    }
  };

  const handleDeleteAddress = async (id: number) => {
    await apiRequest(`/api/account/addresses/${id}`, { method: 'DELETE' });
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    notify('Address removed.', 'info');
  };

  if (!user) {
    return (
      <main className="max-w-md mx-auto px-4 py-12 sm:py-16">
        <div className="bg-white border border-[#D7E3D1] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="text-center space-y-1.5">
            <img
              src="/assets/aistudio/logo_2b84a276.jpg"
              alt="KINBONI"
              className="w-12 h-12 rounded-lg mx-auto object-cover"
            />
            <h1 className="font-serif-display text-2xl font-semibold text-[#072516]">
              {authMode === 'login' ? t.signIn : t.register}
            </h1>
            <p className="text-xs text-[#3E5647]">
              {lang === 'bn'
                ? 'অর্ডার ইতিহাস, ঠিকানা ও উইশলিস্ট সংরক্ষণ করুন'
                : 'Manage your Bangladesh delivery addresses, wishlist & orders'}
            </p>
          </div>

          <div className="grid grid-cols-2 p-1 bg-[#EAF2E2] rounded-xl text-xs font-medium">
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError(null);
              }}
              className={`py-2 rounded-lg transition-colors ${
                authMode === 'login' ? 'bg-white text-[#0F4228] shadow-sm' : 'text-[#3E5647]'
              }`}
            >
              {t.signIn}
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('register');
                setAuthError(null);
              }}
              className={`py-2 rounded-lg transition-colors ${
                authMode === 'register' ? 'bg-white text-[#0F4228] shadow-sm' : 'text-[#3E5647]'
              }`}
            >
              {t.register}
            </button>
          </div>

          {authError && (
            <div role="alert" className="p-3 bg-[#FEF2F2] text-[#991B1B] text-xs rounded-lg border border-[#FECACA]">
              {authError}
            </div>
          )}

          {authMode === 'login' ? (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="login-id" className="block text-xs font-medium text-[#3E5647] mb-1">
                  {lang === 'bn' ? 'মোবাইল নম্বর বা ইমেইল' : 'Mobile Number or Email'}
                </label>
                <input
                  id="login-id"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="017XXXXXXXX or email@example.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#D7E3D1] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="login-pass" className="block text-xs font-medium text-[#3E5647] mb-1">
                  {lang === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
                </label>
                <input
                  id="login-pass"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#D7E3D1] rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 bg-[#0F4228] hover:bg-[#0A2E1B] text-[#F5F9F0] text-sm font-semibold rounded-lg"
              >
                {authLoading ? '...' : t.signIn}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div>
                <label htmlFor="reg-name" className="block text-xs font-medium text-[#3E5647] mb-1">
                  {lang === 'bn' ? 'পূর্ণ নাম *' : 'Full Name *'}
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#D7E3D1] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="reg-phone" className="block text-xs font-medium text-[#3E5647] mb-1">
                  {lang === 'bn' ? 'মোবাইল নম্বর (বাংলাদেশ) *' : 'Mobile Number (Bangladesh) *'}
                </label>
                <input
                  id="reg-phone"
                  type="tel"
                  required
                  value={regPhone}
                  onChange={(e) => setRegPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#D7E3D1] rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label htmlFor="reg-email" className="block text-xs font-medium text-[#3E5647] mb-1">
                  {lang === 'bn' ? 'ইমেইল (ঐচ্ছিক)' : 'Email (Optional)'}
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={regEmail}
                  onChange={(e) => setRegEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#D7E3D1] rounded-lg"
                />
              </div>
              <div>
                <label htmlFor="reg-pass" className="block text-xs font-medium text-[#3E5647] mb-1">
                  {lang === 'bn' ? 'পাসওয়ার্ড (ন্যূনতম ৬ অক্ষর) *' : 'Password (min 6 characters) *'}
                </label>
                <input
                  id="reg-pass"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#D7E3D1] rounded-lg"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-2.5 bg-[#0F4228] hover:bg-[#0A2E1B] text-[#F5F9F0] text-sm font-semibold rounded-lg"
              >
                {authLoading ? '...' : t.register}
              </button>
            </form>
          )}

          <div className="relative flex items-center justify-center">
            <div className="border-t border-[#D7E3D1] w-full" />
            <span className="bg-white px-3 text-xs text-[#3E5647] shrink-0">
              {lang === 'bn' ? 'অথবা' : 'or'}
            </span>
            <div className="border-t border-[#D7E3D1] w-full" />
          </div>

          <button
            type="button"
            onClick={() => signInWithGoogle()}
            className="w-full py-2.5 px-4 border border-[#D7E3D1] bg-[#F5F9F0] hover:bg-[#EAF2E2] text-sm font-medium text-[#072516] rounded-lg transition-colors"
          >
            {lang === 'bn' ? 'Google দিয়ে সাইন ইন করুন' : 'Continue with Google'}
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#D7E3D1]">
        <div>
          <h1 className="font-serif-display text-3xl font-semibold text-[#072516]">
            {user.fullName}
          </h1>
          <p className="text-sm text-[#3E5647]">
            {[user.phone, user.email].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {(user.role === 'admin' || user.role === 'manager') && (
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="px-4 py-2 bg-[#C49642] text-white text-xs font-semibold rounded-lg hover:bg-[#B08330]"
            >
              Open Admin Dashboard
            </button>
          )}
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2 border border-[#D7E3D1] bg-white hover:bg-[#EAF2E2] text-xs font-medium rounded-lg inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{t.signOut}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'orders', label: lang === 'bn' ? 'অর্ডারসমূহ' : 'Order History', icon: Package },
          { id: 'wishlist', label: lang === 'bn' ? 'উইশলিস্ট' : 'Wishlist', icon: Heart },
          { id: 'addresses', label: lang === 'bn' ? 'ঠিকানাসমূহ' : 'Addresses', icon: MapPin },
          { id: 'profile', label: lang === 'bn' ? 'প্রোফাইল ও পাসওয়ার্ড' : 'Profile & Security', icon: User },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id as typeof tab)}
              className={`px-4 py-2.5 text-sm font-medium rounded-xl inline-flex items-center gap-2 transition-colors ${
                tab === item.id
                  ? 'bg-[#0F4228] text-[#F5F9F0]'
                  : 'bg-white border border-[#D7E3D1] text-[#072516] hover:bg-[#EAF2E2]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="bg-white border border-[#D7E3D1] rounded-2xl p-10 text-center space-y-3">
              <p className="text-sm text-[#3E5647]">
                {lang === 'bn' ? 'আপনার এখনো কোনো অর্ডার নেই।' : 'You have not placed any orders yet.'}
              </p>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="px-5 py-2.5 bg-[#0F4228] text-[#F5F9F0] text-sm font-medium rounded-lg"
              >
                {t.continueShopping}
              </button>
            </div>
          ) : (
            orders.map((ord) => {
              const st = ORDER_STATUS_LABELS[ord.orderStatus];
              return (
                <article
                  key={ord.id}
                  className="bg-white border border-[#D7E3D1] rounded-2xl p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-3 border-b border-[#EAF2E2]">
                    <div>
                      <span className="font-mono font-bold text-[#0F4228]">{ord.orderNumber}</span>
                      <span className="text-xs text-[#3E5647] ml-3">
                        {new Date(ord.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className={`px-2.5 py-1 rounded text-xs font-semibold ${st.tone}`}>
                        {pickLang(lang, st.en, st.bn)}
                      </span>
                      <span className="font-mono tabular-nums font-semibold text-[#072516]">
                        {formatBdt(ord.totalBdt, lang)}
                      </span>
                    </div>
                  </div>
                  <div className="space-y-1.5 text-sm">
                    {ord.items.map((it) => (
                      <div key={it.id} className="flex justify-between text-[#3E5647]">
                        <span>
                          {pickLang(lang, it.productNameSnapshotEn, it.productNameSnapshotBn)} (
                          {it.variantLabelSnapshot}) × {it.quantity}
                        </span>
                        <span className="tabular-nums">{formatBdt(it.lineTotalBdt, lang)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => navigate(`/track-order?order=${encodeURIComponent(ord.orderNumber)}`)}
                      className="text-xs font-semibold text-[#0F4228] hover:underline"
                    >
                      {t.trackYourOrder} →
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </div>
      )}

      {/* Wishlist Tab */}
      {tab === 'wishlist' && (
        <div>
          {wishlistProducts.length === 0 ? (
            <div className="bg-white border border-[#D7E3D1] rounded-2xl p-10 text-center text-sm text-[#3E5647]">
              {lang === 'bn' ? 'উইশলিস্টে এখনো কোনো পণ্য নেই।' : 'Your wishlist is currently empty.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {wishlistProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Addresses Tab */}
      {tab === 'addresses' && (
        <div className="space-y-5">
          <button
            type="button"
            onClick={() => setShowAddrForm((v) => !v)}
            className="px-4 py-2.5 bg-[#0F4228] text-[#F5F9F0] text-sm font-medium rounded-lg inline-flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'bn' ? 'নতুন ঠিকানা যোগ করুন' : 'Add Delivery Address'}</span>
          </button>

          {showAddrForm && (
            <form
              onSubmit={handleAddAddress}
              className="bg-white border border-[#D7E3D1] rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              <input
                type="text"
                required
                value={addrLabel}
                onChange={(e) => setAddrLabel(e.target.value)}
                placeholder="Label (Home, Office)"
                className="px-3.5 py-2 text-sm bg-[#F5F9F0] border border-[#D7E3D1] rounded-lg"
              />
              <input
                type="text"
                required
                value={addrName}
                onChange={(e) => setAddrName(e.target.value)}
                placeholder="Recipient Name"
                className="px-3.5 py-2 text-sm bg-[#F5F9F0] border border-[#D7E3D1] rounded-lg"
              />
              <input
                type="tel"
                required
                value={addrPhone}
                onChange={(e) => setAddrPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="px-3.5 py-2 text-sm bg-[#F5F9F0] border border-[#D7E3D1] rounded-lg"
              />
              <select
                value={addrDistrict}
                onChange={(e) => setAddrDistrict(e.target.value)}
                className="px-3.5 py-2 text-sm bg-[#F5F9F0] border border-[#D7E3D1] rounded-lg"
              >
                {BANGLADESH_DISTRICTS.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={addrArea}
                onChange={(e) => setAddrArea(e.target.value)}
                placeholder="Area / Thana"
                className="px-3.5 py-2 text-sm bg-[#F5F9F0] border border-[#D7E3D1] rounded-lg"
              />
              <input
                type="text"
                required
                value={addrFull}
                onChange={(e) => setAddrFull(e.target.value)}
                placeholder="Full street address"
                className="px-3.5 py-2 text-sm bg-[#F5F9F0] border border-[#D7E3D1] rounded-lg"
              />
              <div className="sm:col-span-2 flex gap-2">
                <button
                  type="submit"
                  className="px-5 py-2 bg-[#0F4228] text-[#F5F9F0] text-sm font-medium rounded-lg"
                >
                  Save Address
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddrForm(false)}
                  className="px-4 py-2 text-sm text-[#3E5647]"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {addresses.map((a) => (
              <div
                key={a.id}
                className="bg-white border border-[#D7E3D1] rounded-xl p-5 flex items-start justify-between gap-4"
              >
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-[#072516]">
                    {a.label} {a.isDefault && <span className="text-xs text-[#0F4228]">· Default</span>}
                  </p>
                  <p className="text-[#3E5647]">
                    {a.fullName} · {a.phone}
                  </p>
                  <p className="text-[#3E5647]">
                    {a.fullAddress}, {a.area}, {a.district}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAddress(a.id)}
                  aria-label={`Delete address ${a.label}`}
                  className="text-[#3E5647] hover:text-[#B91C1C] p-1"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Profile & Security Tab */}
      {tab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form
            onSubmit={handleSaveProfile}
            className="bg-white border border-[#D7E3D1] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-serif-display text-xl font-semibold text-[#072516]">
              {lang === 'bn' ? 'প্রোফাইল তথ্য' : 'Profile Settings'}
            </h2>
            <div>
              <label htmlFor="prof-name" className="block text-xs font-medium text-[#3E5647] mb-1">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#F5F9F0] border border-[#D7E3D1] rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="prof-phone" className="block text-xs font-medium text-[#3E5647] mb-1">
                Mobile Number
              </label>
              <input
                id="prof-phone"
                type="tel"
                value={profilePhone}
                onChange={(e) => setProfilePhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3.5 py-2 text-sm bg-[#F5F9F0] border border-[#D7E3D1] rounded-lg"
              />
            </div>
            <div>
              <span className="block text-xs font-medium text-[#3E5647] mb-1.5">Language</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-4 py-1.5 text-xs rounded-lg border ${
                    lang === 'en' ? 'bg-[#0F4228] text-white border-[#0F4228]' : 'bg-[#F5F9F0] border-[#D7E3D1]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => setLang('bn')}
                  className={`px-4 py-1.5 text-xs rounded-lg border ${
                    lang === 'bn' ? 'bg-[#0F4228] text-white border-[#0F4228]' : 'bg-[#F5F9F0] border-[#D7E3D1]'
                  }`}
                >
                  বাংলা
                </button>
              </div>
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#0F4228] text-[#F5F9F0] text-sm font-medium rounded-lg"
            >
              Save Profile
            </button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="bg-white border border-[#D7E3D1] rounded-2xl p-6 space-y-4"
          >
            <h2 className="font-serif-display text-xl font-semibold text-[#072516]">
              {lang === 'bn' ? 'পাসওয়ার্ড পরিবর্তন' : 'Password Management'}
            </h2>
            <div>
              <label htmlFor="cur-pass" className="block text-xs font-medium text-[#3E5647] mb-1">
                Current Password (leave blank if signed up via Google)
              </label>
              <input
                id="cur-pass"
                type="password"
                value={curPass}
                onChange={(e) => setCurPass(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#F5F9F0] border border-[#D7E3D1] rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="new-pass" className="block text-xs font-medium text-[#3E5647] mb-1">
                New Password
              </label>
              <input
                id="new-pass"
                type="password"
                required
                minLength={6}
                value={newPass}
                onChange={(e) => setNewPass(e.target.value)}
                className="w-full px-3.5 py-2 text-sm bg-[#F5F9F0] border border-[#D7E3D1] rounded-lg"
              />
            </div>
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#0F4228] text-[#F5F9F0] text-sm font-medium rounded-lg"
            >
              Update Password
            </button>
          </form>
        </div>
      )}
    </main>
  );
};
