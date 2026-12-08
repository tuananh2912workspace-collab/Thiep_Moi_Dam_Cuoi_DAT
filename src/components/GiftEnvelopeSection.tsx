import React, { useState } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import { BankGiftInfo, WeddingData } from '../types/wedding';

interface GiftEnvelopeSectionProps {
  gifts: WeddingData['gifts'];
  groomName: string;
  brideName: string;
}

function getQrImageUrl(info: BankGiftInfo): string {
  if (info.customQrUrl && info.customQrUrl.trim()) {
    return info.customQrUrl.trim();
  }
  const bankId = encodeURIComponent(info.bankId || 'VCB');
  const accountNo = encodeURIComponent(info.accountNumber || '');
  const accountName = encodeURIComponent(info.accountHolder || '');
  return `https://img.vietqr.io/image/${bankId}-${accountNo}-compact2.png?accountName=${accountName}`;
}

export const GiftEnvelopeSection: React.FC<GiftEnvelopeSectionProps> = ({
  gifts,
  groomName,
  brideName,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const renderGiftCard = (info: BankGiftInfo, displayName: string, sideKey: string) => {
    const qrSrc = getQrImageUrl(info);
    return (
      <div className="flex-1 rounded-2xl border border-[#7c6a60]/25 bg-white/80 p-5 text-center shadow-sm">
        <p className="font-eb text-lg font-semibold text-[#7c6a60]">
          {info.roleLabel} - {displayName}
        </p>

        <div className="mx-auto my-4 h-48 w-48 overflow-hidden rounded-xl border border-[#7c6a60]/20 bg-white p-2 flex items-center justify-center">
          <img
            src={qrSrc}
            alt={`QR Mừng cưới ${info.roleLabel}`}
            className="h-full w-full object-contain"
          />
        </div>

        <div className="space-y-1 font-baskerville text-sm text-[#7c6a60]">
          <p className="font-semibold">{info.bankName}</p>
          <p className="tracking-wider">{info.accountNumber}</p>
          <p className="text-xs uppercase tracking-wider text-[#918077]">{info.accountHolder}</p>
        </div>

        <div className="mt-4 flex items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => handleCopy(info.accountNumber, sideKey)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#7c6a60]/40 px-3.5 py-1.5 text-xs font-medium text-[#7c6a60] hover:bg-[#7c6a60]/10"
          >
            {copiedId === sideKey ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedId === sideKey ? 'Đã chép' : 'Sao chép STK'}
          </button>
          <a
            href={qrSrc}
            download={`QR-${sideKey}.png`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full bg-[#7c6a60] px-3.5 py-1.5 text-xs font-medium text-[#fff7f3] hover:bg-[#695950]"
          >
            <Download className="h-3.5 w-3.5" />
            Lưu QR
          </a>
        </div>
      </div>
    );
  };

  return (
    <section className="relative z-10 px-4 py-12 md:py-16 text-center overflow-hidden">
      <img
        src="/assets/theme/house-background.webp"
        alt=""
        className="pointer-events-none absolute left-1/2 top-[8%] w-[140%] max-w-none -translate-x-1/2 opacity-[0.08] mix-blend-multiply select-none"
      />

      <h2 className="relative z-10 font-['Times_New_Roman',serif] text-[20px] font-bold uppercase tracking-[0.03em] text-[#7c6a60] mb-6">
        {gifts.sectionTitle}
      </h2>

      {/* Interactive Envelope Trigger (100% matched to chungdoi.com) */}
      <div className="relative z-10 flex flex-col items-center">
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          aria-label="Mở hộp mừng cưới"
          className="ienv-trigger group relative cursor-pointer outline-none border-none bg-transparent"
          style={{ width: '214px', height: '305px' }}
        >
          <div className="relative w-full h-full flex items-end justify-center pb-[48px]">
            {/* 4 Staggered Sparkles */}
            <span
              className="ienv-sparkle absolute pointer-events-none z-20"
              style={{ top: '6%', left: '12%', color: 'rgb(145, 128, 119)', fontSize: '16.94px' }}
            >
              ✦
            </span>
            <span
              className="ienv-sparkle-2 absolute pointer-events-none z-20"
              style={{ top: '14%', right: '8%', color: 'rgb(145, 128, 119)', fontSize: '12.32px' }}
            >
              ✦
            </span>
            <span
              className="ienv-sparkle-3 absolute pointer-events-none z-20"
              style={{ top: '34%', left: '3%', color: 'rgb(145, 128, 119)', fontSize: '10.78px' }}
            >
              ✦
            </span>
            <span
              className="ienv-sparkle-4 absolute pointer-events-none z-20"
              style={{ top: '24%', right: '3%', color: 'rgb(145, 128, 119)', fontSize: '10.78px' }}
            >
              ✦
            </span>

            <div className="relative" style={{ width: '154px', height: '223px' }}>
              {/* Shadow Oval */}
              <div
                className="ienv-shadow absolute pointer-events-none"
                style={{
                  left: '50%',
                  bottom: '-6px',
                  width: '101.64px',
                  height: '11px',
                  marginLeft: '-50.82px',
                  borderRadius: '50%',
                  backgroundColor: 'rgba(0, 0, 0, 0.45)',
                  filter: 'blur(4px)',
                  zIndex: 0,
                  willChange: 'transform, opacity',
                }}
              />

              {/* Back Envelope (mirrored & fanned to the right) */}
              <img
                src="/assets/theme/minimalism_brown.webp"
                alt=""
                className="ienv-back absolute inset-0 pointer-events-none select-none"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  objectPosition: 'center bottom',
                  transformOrigin: '50% 100%',
                  transform: 'translateX(20%) translateY(-10%) scale(-0.8, 0.8) rotate(-15deg)',
                  zIndex: 1,
                  filter: 'drop-shadow(rgba(0, 0, 0, 0.18) 0px 8px 14px)',
                  willChange: 'transform',
                }}
              />

              {/* Front Main Envelope (tilted left) */}
              <img
                src="/assets/theme/minimalism_brown.webp"
                alt="Hộp quà mừng cưới"
                className="ienv-card absolute inset-0 pointer-events-none select-none"
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                  objectPosition: 'center bottom',
                  rotate: '-10deg',
                  zIndex: 2,
                  filter: 'drop-shadow(rgba(0, 0, 0, 0.22) 0px 10px 18px)',
                  willChange: 'transform',
                }}
              />
            </div>
          </div>

          <p
            className="ienv-hint absolute bottom-0 left-1/2 -translate-x-1/2 text-xs whitespace-nowrap font-medium"
            style={{ color: 'rgb(124, 106, 96)' }}
          >
            {gifts.hintText}
          </p>
        </button>
      </div>

      {/* Gift QR Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="animate-modal-in w-full max-w-2xl overflow-hidden rounded-2xl bg-[#fff7f3] shadow-2xl border border-[#7c6a60]/25"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between bg-[#7c6a60] px-5 py-3.5 text-white">
              <h3 className="font-['Times_New_Roman',serif] text-base md:text-lg font-bold uppercase tracking-wider">
                HỘP QUÀ MỪNG
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Đóng hộp quà mừng"
                className="rounded-full p-1 hover:bg-white/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 flex flex-col sm:flex-row gap-5">
              {renderGiftCard(gifts.groom, groomName, 'groom')}
              {renderGiftCard(gifts.bride, brideName, 'bride')}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
