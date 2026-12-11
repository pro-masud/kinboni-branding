import React from 'react';
import { CheckCircle2, Truck } from 'lucide-react';
import { formatBdt } from '../lib/commerce.ts';
import { calculateFreeDeliveryProgress } from '../lib/storefrontHelpers.ts';
import type { Lang } from '../types/ecommerce.ts';

interface FreeDeliveryBarProps {
  netSubtotalBdt: number;
  freeShippingMinBdt: number | null | undefined;
  zoneLabel?: string;
  lang: Lang;
  compact?: boolean;
}

export const FreeDeliveryBar: React.FC<FreeDeliveryBarProps> = ({
  netSubtotalBdt,
  freeShippingMinBdt,
  zoneLabel,
  lang,
  compact = false,
}) => {
  const status = calculateFreeDeliveryProgress(netSubtotalBdt, freeShippingMinBdt);
  if (!status) return null;

  const progressScale = Math.max(0.02, status.progressPercent / 100);

  return (
    <div
      data-testid="free-delivery-bar"
      data-eligible={status.eligible ? 'true' : 'false'}
      className={`rounded-2xl border transition-colors ${
        compact ? 'px-3.5 py-2.5' : 'px-4 py-3.5'
      } ${
        status.eligible
          ? 'bg-gradient-to-r from-[#EBF6E0] via-[#F5F9EC] to-[#FBF4DF] border-[#C9A14A]/45'
          : 'bg-[#F8FBF3] border-[#0B3520]/10'
      }`}
    >
      <div className="flex items-start justify-between gap-2.5 text-xs">
        <div className="flex items-start gap-2 min-w-0">
          {status.eligible ? (
            <CheckCircle2 className="w-4 h-4 text-[#165233] shrink-0 mt-0.5" aria-hidden="true" />
          ) : (
            <Truck className="w-4 h-4 text-[#765A17] shrink-0 mt-0.5" aria-hidden="true" />
          )}
          <p className="leading-snug text-[#072516]">
            {status.eligible ? (
              <span className="font-semibold text-[#165233]">
                {lang === 'bn'
                  ? `অভিনন্দন! ${zoneLabel ? `${zoneLabel}-এ ` : ''}ফ্রি ডেলিভারি আনলক হয়েছে`
                  : `Free delivery unlocked${zoneLabel ? ` (${zoneLabel})` : ''}!`}
              </span>
            ) : (
              <>
                {lang === 'bn' ? (
                  <>
                    আর মাত্র{' '}
                    <strong className="font-bold text-[#765A17] tabular-nums">
                      {formatBdt(status.remainingBdt, lang)}
                    </strong>{' '}
                    যোগ করলেই {zoneLabel ? `${zoneLabel}-এ ` : ''}ফ্রি ডেলিভারি!
                  </>
                ) : (
                  <>
                    Add{' '}
                    <strong className="font-bold text-[#765A17] tabular-nums">
                      {formatBdt(status.remainingBdt, lang)}
                    </strong>{' '}
                    more for <strong className="font-semibold text-[#165233]">FREE delivery</strong>
                    {zoneLabel ? ` (${zoneLabel})` : ''}
                  </>
                )}
              </>
            )}
          </p>
        </div>
        <span className="font-mono text-[11px] font-semibold text-[#765A17] tabular-nums shrink-0">
          {status.progressPercent}%
        </span>
      </div>

      {/* Compositor-only scaleX animated progress bar */}
      <div
        role="progressbar"
        aria-valuenow={status.progressPercent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={lang === 'bn' ? 'ফ্রি ডেলিভারি অগ্রগতি' : 'Free delivery progress'}
        className="mt-2 h-2 w-full rounded-full bg-[#DCE9CE] overflow-hidden"
      >
        <div
          style={{
            transform: `scaleX(${status.progressPercent === 0 ? 0 : progressScale})`,
          }}
          className={`h-full w-full origin-left rounded-full transition-transform duration-300 ease-out ${
            status.eligible
              ? 'bg-gradient-to-r from-[#2D7A4F] via-[#5DA16B] to-[#C9A14A]'
              : 'bg-gradient-to-r from-[#C9A14A] to-[#E5C675]'
          }`}
        />
      </div>
    </div>
  );
};
