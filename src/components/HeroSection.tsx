import React from 'react';
import { GuestInviteItem, WeddingData } from '../types/wedding';

interface HeroSectionProps {
  data: WeddingData;
  guest?: GuestInviteItem | null;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ data, guest }) => {
  const prefixBase = data.general.defaultGuestPrefix || 'Trân trọng kính mời';
  const greetingEyebrow = guest
    ? `${prefixBase}${guest.salutation ? ` ${guest.salutation}` : ''}`
    : prefixBase;
  const greetingName = guest
    ? guest.name
    : data.general.defaultGuestName || 'Bạn & Gia đình';

  return (
    <header className="relative z-10 flex flex-col items-center px-4 pt-12 pb-20 text-center md:pb-32 overflow-hidden">
      {/* Background leaf & house watercolor overlays */}
      <img
        src="/assets/theme/leaf-background.webp"
        alt=""
        className="pointer-events-none absolute left-[-24%] top-[2%] w-[52%] opacity-[0.12] select-none"
      />
      <img
        src="/assets/theme/house-background.webp"
        alt=""
        className="pointer-events-none absolute left-1/2 top-[30%] w-[130%] max-w-none -translate-x-1/2 opacity-[0.08] mix-blend-multiply select-none"
      />

      {/* Top Personalized Guest Invitation (Image 2 placement) */}
      <p
        className="relative z-10 font-cormorant text-[13px] md:text-[16px] font-semibold uppercase tracking-[0.16em]"
        style={{ color: '#827771' }}
      >
        {greetingEyebrow}
      </p>

      <div className="relative z-10 mt-2.5 mb-7 md:mb-10 flex flex-col items-center">
        <h1
          className="font-['Times_New_Roman',serif] italic font-normal leading-snug px-2"
          style={{
            fontSize: 'clamp(28px, 7.6vw, 44px)',
            color: '#7c6a60',
          }}
        >
          {greetingName}
        </h1>
        {guest?.companion && (
          <p className="mt-1 font-eb text-lg md:text-2xl italic text-[#918077]">
            {guest.companion}
          </p>
        )}
        <div className="mt-2 h-[1px] w-24 bg-gradient-to-r from-transparent via-[#7c6a60]/45 to-transparent" />
      </div>

      {/* Polaroid Frame with Couple Names tucked inside the bottom Polaroid margin (Image 1 placement) */}
      <div className="relative z-10 aspect-[1094/1554] w-[88%] max-w-[400px] md:max-w-[520px]">
        {/* Rotated Photo Inside Frame */}
        <div
          className="absolute left-[11.5%] top-[8%] h-[77%] w-[72%] overflow-hidden bg-white"
          style={{ transform: 'rotate(-4.78deg)' }}
        >
          <img
            src={data.couple.heroPhotoUrl}
            alt={`${data.couple.groomShortName} & ${data.couple.brideShortName}`}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Polaroid Frame Overlay */}
        <img
          src="/assets/theme/frame-avatar.webp"
          alt="Polaroid frame"
          className="pointer-events-none relative z-20 h-full w-full object-contain drop-shadow-[4px_4px_4px_rgba(0,0,0,0.2)] select-none"
        />

        {/* Couple Names printed on bottom white Polaroid strip */}
        <div
          className="pointer-events-none absolute left-[19%] top-[83.8%] z-[25] flex h-[10.5%] w-[58%] flex-col items-center justify-center text-center select-none"
          style={{ transform: 'rotate(-4.78deg)' }}
        >
          <p className="font-cormorant text-[7.5px] sm:text-[9px] md:text-[11px] font-semibold uppercase tracking-[0.2em] text-[#827771] leading-none">
            {data.general.coverEyebrow}
          </p>
          <p className="mt-0.5 flex items-center justify-center gap-1.5 font-['Times_New_Roman',serif] italic text-[15px] sm:text-[19px] md:text-[25px] text-[#7c6a60] leading-none whitespace-nowrap">
            <span>{data.couple.groomShortName}</span>
            <span className="font-nautigal text-[19px] sm:text-[24px] md:text-[30px] text-[#918077]">
              &amp;
            </span>
            <span>{data.couple.brideShortName}</span>
          </p>
        </div>

        {/* Floating Dried Flower Decoration */}
        <img
          src="/assets/theme/flower2-decoration.webp"
          alt=""
          className="animate-mb-float pointer-events-none absolute bottom-[-6%] left-[-5%] z-30 w-[34%] select-none"
          style={{ '--float-duration': '5s' } as React.CSSProperties}
        />
      </div>
    </header>
  );
};
