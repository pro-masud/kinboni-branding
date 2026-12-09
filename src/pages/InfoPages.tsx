import React, { useState } from 'react';
import { ChevronDown, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { apiRequest } from '../lib/api.ts';
import { pickLang } from '../lib/i18n.ts';

export type InfoPageType =
  | 'about'
  | 'contact'
  | 'faq'
  | 'shipping'
  | 'returns'
  | 'privacy'
  | 'terms';

export const InfoPage: React.FC<{ type: InfoPageType }> = ({ type }) => {
  const { settings, lang, notify } = useStore();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [openFaq, setOpenFaq] = useState<string | null>('faq-1');

  const handleContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await apiRequest('/api/contact', {
        method: 'POST',
        body: JSON.stringify({ name, phone, email, subject, message }),
      });
      setName('');
      setPhone('');
      setEmail('');
      setSubject('');
      setMessage('');
      notify(
        lang === 'bn'
          ? 'আপনার বার্তা সফলভাবে পাঠানো হয়েছে।'
          : 'Message received. Our team will get back to you soon.',
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  if (type === 'contact') {
    return (
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-5">
          <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#072516]">
            {lang === 'bn' ? 'আমাদের সাথে যোগাযোগ' : 'Contact KINBONI'}
          </h1>
          <p className="text-sm text-[#3E5647] leading-relaxed">
            {lang === 'bn'
              ? 'অর্ডার, কর্পোরেট গিফট বক্স বা পণ্য সম্পর্কে যেকোনো প্রশ্নে সরাসরি আমাদের বার্তা পাঠান।'
              : 'Questions about an order, weight options, or corporate heritage gift hampers? Reach our Dhaka team directly.'}
          </p>
          <div className="bg-white border border-[#0F4228]/10 rounded-3xl p-6 space-y-4 text-sm shadow-[0_6px_22px_rgba(7,37,22,0.04)]">
            <div className="flex items-start gap-3">
              <Phone className="w-4 h-4 text-[#9A6F22] mt-0.5" />
              <div>
                <p className="font-bold text-[#072516]">Phone / WhatsApp</p>
                <p className="text-[#3E5647] tabular-nums">{settings?.phone}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#9A6F22] mt-0.5" />
              <div>
                <p className="font-bold text-[#072516]">Email</p>
                <p className="text-[#3E5647]">{settings?.email}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="w-4 h-4 text-[#9A6F22] mt-0.5" />
              <div>
                <p className="font-bold text-[#072516]">Address</p>
                <p className="text-[#3E5647]">
                  {pickLang(lang, settings?.addressEn, settings?.addressBn)}
                </p>
              </div>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleContact}
          className="lg:col-span-7 bg-white border border-[#0F4228]/10 rounded-3xl p-6 sm:p-8 space-y-4 shadow-[0_6px_22px_rgba(7,37,22,0.04)]"
        >
          <h2 className="font-serif-display text-2xl font-bold text-[#072516]">
            {lang === 'bn' ? 'বার্তা পাঠান' : 'Send a Message'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ct-name" className="block text-xs font-semibold text-[#3E5647] mb-1">
                Name *
              </label>
              <input
                id="ct-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl focus:outline-none focus:border-[#C49642]"
              />
            </div>
            <div>
              <label htmlFor="ct-phone" className="block text-xs font-semibold text-[#3E5647] mb-1">
                Phone
              </label>
              <input
                id="ct-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl focus:outline-none focus:border-[#C49642]"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ct-email" className="block text-xs font-semibold text-[#3E5647] mb-1">
                Email
              </label>
              <input
                id="ct-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl focus:outline-none focus:border-[#C49642]"
              />
            </div>
            <div>
              <label htmlFor="ct-subject" className="block text-xs font-semibold text-[#3E5647] mb-1">
                Subject *
              </label>
              <input
                id="ct-subject"
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl focus:outline-none focus:border-[#C49642]"
              />
            </div>
          </div>
          <div>
            <label htmlFor="ct-msg" className="block text-xs font-semibold text-[#3E5647] mb-1">
              Message *
            </label>
            <textarea
              id="ct-msg"
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F5F9F0] border border-[#0F4228]/15 rounded-xl focus:outline-none focus:border-[#C49642]"
            />
          </div>
          <button
            type="submit"
            disabled={sending}
            className="px-7 py-3 bg-[#C49642] hover:bg-[#B08330] text-[#072516] text-sm font-bold rounded-full transition-colors"
          >
            {sending ? '...' : lang === 'bn' ? 'বার্তা পাঠান' : 'Submit Inquiry'}
          </button>
        </form>
      </main>
    );
  }

  if (type === 'faq') {
    return (
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#072516]">
          {lang === 'bn' ? 'সাধারণ জিজ্ঞাসা (FAQ)' : 'Frequently Asked Questions'}
        </h1>
        <div className="bg-white border border-[#0F4228]/10 rounded-3xl divide-y divide-[#0F4228]/10 overflow-hidden shadow-[0_6px_22px_rgba(7,37,22,0.04)]">
          {(settings?.faqs || []).map((faq) => {
            const open = openFaq === faq.id;
            return (
              <div key={faq.id}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenFaq(open ? null : faq.id)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F5F9F0]"
                >
                  <span className="text-sm font-semibold text-[#072516]">
                    {pickLang(lang, faq.questionEn, faq.questionBn)}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-[#9A6F22] transition-transform ${open ? 'rotate-180' : ''}`}
                  />
                </button>
                {open && (
                  <div className="px-6 pb-5 text-sm text-[#3E5647] leading-relaxed">
                    {pickLang(lang, faq.answerEn, faq.answerBn)}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>
    );
  }

  const contentMap: Record<Exclude<InfoPageType, 'contact' | 'faq'>, { title: string; body: string }> = {
    about: {
      title: pickLang(lang, settings?.aboutUs.titleEn, settings?.aboutUs.titleBn),
      body: `${pickLang(lang, settings?.aboutUs.bodyEn, settings?.aboutUs.bodyBn)}\n\n${pickLang(
        lang,
        settings?.brandStory.bodyEn,
        settings?.brandStory.bodyBn
      )}`,
    },
    shipping: {
      title: lang === 'bn' ? 'ডেলিভারি নীতিমালা' : 'Shipping & Delivery Policy',
      body: pickLang(lang, settings?.policies.shippingEn, settings?.policies.shippingBn),
    },
    returns: {
      title: lang === 'bn' ? 'রিটার্ন ও রিফান্ড নীতিমালা' : 'Return & Refund Policy',
      body: pickLang(lang, settings?.policies.returnsEn, settings?.policies.returnsBn),
    },
    privacy: {
      title: lang === 'bn' ? 'গোপনীয়তা নীতিমালা' : 'Privacy Policy',
      body: pickLang(lang, settings?.policies.privacyEn, settings?.policies.privacyBn),
    },
    terms: {
      title: lang === 'bn' ? 'শর্তাবলী' : 'Terms & Conditions',
      body: pickLang(lang, settings?.policies.termsEn, settings?.policies.termsBn),
    },
  };

  const doc = contentMap[type];

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
      <article className="bg-white border border-[#0F4228]/10 rounded-3xl p-8 sm:p-10 space-y-5 shadow-[0_6px_22px_rgba(7,37,22,0.04)]">
        <h1 className="font-serif-display text-3xl sm:text-4xl font-bold text-[#072516]">
          {doc.title}
        </h1>
        <p className="text-sm sm:text-base text-[#3E5647] leading-relaxed whitespace-pre-line">
          {doc.body}
        </p>
      </article>
    </main>
  );
};
