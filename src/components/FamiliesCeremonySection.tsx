import React from 'react';
import { WeddingData } from '../types/wedding';

interface FamiliesCeremonySectionProps {
  data: WeddingData;
}

export const FamiliesCeremonySection: React.FC<FamiliesCeremonySectionProps> = ({ data }) => {
  const { families, couple } = data;

  return (
    <section className="relative z-10 mx-auto w-[88%] max-w-[420px] md:max-w-[560px] mb-14 md:mb-20">
      {/* Floating outer decorations */}
      <img
        src="/assets/theme/leaf-background.webp"
        alt=""
        className="animate-mb-float pointer-events-none absolute left-[-18%] top-[24%] z-0 w-[38%] rotate-[10.57deg] opacity-60 select-none"
        style={{ '--float-duration': '6s', animationDelay: '0.3s' } as React.CSSProperties}
      />
      <img
        src="/assets/theme/flower2-decoration.webp"
        alt=""
        className="animate-mb-float pointer-events-none absolute right-[-12%] bottom-[-8%] z-20 w-[32%] -scale-x-100 select-none"
        style={{ '--float-duration': '5.5s', animationDelay: '0.6s' } as React.CSSProperties}
      />

      {/* Paper Card */}
      <div
        className="relative z-10 overflow-hidden rounded-[13px] px-5 pb-10 pt-9 text-center shadow-[4px_4px_8px_rgba(0,0,0,0.18)]"
        style={{ backgroundColor: '#f6eadd' }}
      >
        <div
          className="pointer-events-none absolute inset-0 bg-repeat opacity-50 mix-blend-multiply"
          style={{ backgroundImage: 'url(/assets/theme/paper.webp)' }}
        />

        <div className="relative z-10">
          <h2 className="font-['Times_New_Roman',serif] text-[18px] md:text-[20px] font-bold uppercase tracking-[0.03em] text-[#7c6a60]">
            {families.sectionTitle}
          </h2>

          {/* 2-column Parents Grid */}
          <div className="mt-7 grid grid-cols-[1fr_auto_1fr] items-center gap-3 md:gap-6 text-[#918077]">
            <div className="space-y-1 text-center">
              <p className="font-baskerville text-xs uppercase tracking-widest">
                {families.groomParents.title}
              </p>
              <p className="font-baskerville text-sm md:text-base font-medium text-[#7c6a60]">
                {families.groomParents.father}
              </p>
              <p className="font-baskerville text-sm md:text-base font-medium text-[#7c6a60]">
                {families.groomParents.mother}
              </p>
              <p className="font-baskerville text-[11px] md:text-xs pt-1">
                {families.groomParents.address}
              </p>
            </div>

            <div className="h-[50px] w-[1px] bg-[#7c6a60]/30" />

            <div className="space-y-1 text-center">
              <p className="font-baskerville text-xs uppercase tracking-widest">
                {families.brideParents.title}
              </p>
              <p className="font-baskerville text-sm md:text-base font-medium text-[#7c6a60]">
                {families.brideParents.father}
              </p>
              <p className="font-baskerville text-sm md:text-base font-medium text-[#7c6a60]">
                {families.brideParents.mother}
              </p>
              <p className="font-baskerville text-[11px] md:text-xs pt-1">
                {families.brideParents.address}
              </p>
            </div>
          </div>

          {/* Announcement */}
          <div className="mt-8 space-y-1">
            <p className="font-baskerville text-xs md:text-sm tracking-[0.18em] uppercase text-[#918077]">
              {families.formalAnnouncementTop}
            </p>
            <p className="font-baskerville text-xs md:text-sm tracking-[0.14em] uppercase text-[#918077]">
              {families.formalAnnouncementSub}
            </p>
          </div>

          {/* Couple Full Names */}
          <div className="mt-7 space-y-1">
            <p className="font-eb text-[36px] md:text-[46px] leading-[46px] md:leading-[56px] text-[#7c6a60]">
              {couple.groomFullName}
            </p>
            <p className="font-cormorant text-[10px] uppercase tracking-[0.14em] text-[#918077]">
              {couple.groomRole}
            </p>
            <p className="font-madi text-[34px] leading-none text-[#7c6a60] my-1">&amp;</p>
            <p className="font-eb text-[36px] md:text-[46px] leading-[46px] md:leading-[56px] text-[#7c6a60]">
              {couple.brideFullName}
            </p>
            <p className="font-cormorant text-[10px] uppercase tracking-[0.14em] text-[#918077]">
              {couple.brideRole}
            </p>
          </div>

          {/* Ceremony Time & Date */}
          <div className="mt-8 space-y-2 text-[#7c6a60]">
            <p className="font-baskerville text-xs tracking-[0.16em] uppercase text-[#918077]">
              {families.formalCeremonyHeading}
            </p>
            <p className="font-baskerville text-base md:text-lg font-semibold tracking-[0.14em] uppercase">
              {families.formalCeremonyPlace}
            </p>
            <p className="font-baskerville text-xs uppercase tracking-[0.16em] text-[#918077] pt-1">
              VÀO LÚC
            </p>
            <p className="font-baskerville text-[22px] md:text-[30px] tracking-wider">
              {families.formalCeremonyTime}
            </p>

            <div className="flex items-center justify-center gap-4 pt-1">
              <span className="font-baskerville text-xs md:text-sm tracking-[0.15em] uppercase text-[#918077]">
                {families.formalCeremonyWeekday}
              </span>
              <span className="h-6 w-[2px] bg-[#7c6a60]" />
              <span className="font-baskerville text-[30px] md:text-[40px] leading-none">
                {families.formalCeremonyDay}
              </span>
              <span className="h-6 w-[2px] bg-[#7c6a60]" />
              <span className="font-baskerville text-xs md:text-sm tracking-[0.15em] uppercase text-[#918077]">
                {families.formalCeremonyMonth}
              </span>
            </div>

            <p className="font-baskerville text-base md:text-xl tracking-[0.2em]">
              {families.formalCeremonyYear}
            </p>
            <p className="font-baskerville text-xs md:text-sm tracking-[0.15em] text-[#918077]">
              {families.formalCeremonyLunar}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
