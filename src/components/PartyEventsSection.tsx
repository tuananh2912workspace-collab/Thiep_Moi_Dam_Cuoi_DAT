import React from 'react';
import { CeremonyLayoutMode, PartyCardData } from '../types/wedding';

interface PartyEventsSectionProps {
  groomParty: PartyCardData;
  brideParty: PartyCardData;
  layoutMode: CeremonyLayoutMode;
  onOpenRsvp: (side: 'groom' | 'bride') => void;
}

function buildCalendarGrid(year: number, month: number): (number | null)[] {
  const firstDay = new Date(year, month - 1, 1).getDay(); // 0=Sun..6=Sat
  const mondayBasedOffset = (firstDay + 6) % 7; // Mon=0..Sun=6
  const daysInMonth = new Date(year, month, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < mondayBasedOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  return cells;
}

function buildGoogleCalendarUrl(party: PartyCardData): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const [hh, mm] = party.mainTime.split(':').map((x) => parseInt(x, 10) || 0);
  const startDate = `${party.year}${pad(party.month)}${pad(party.day)}T${pad(hh)}${pad(mm)}00`;
  const endHour = (hh + 3) % 24;
  const endDate = `${party.year}${pad(party.month)}${pad(party.day)}T${pad(endHour)}${pad(mm)}00`;

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: party.calendarEventTitle,
    dates: `${startDate}/${endDate}`,
    details: `${party.badgeTitle} - ${party.address}`,
    location: party.address,
  });
  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

const SinglePartyCard: React.FC<{
  party: PartyCardData;
  decorSide: 'left' | 'right';
  onOpenRsvp: (side: 'groom' | 'bride') => void;
}> = ({ party, decorSide, onOpenRsvp }) => {
  const cells = buildCalendarGrid(party.year, party.month);
  const pad = (n: number) => String(n).padStart(2, '0');
  const isLeftDecor = decorSide === 'left';

  return (
    <div className="relative mx-auto w-full max-w-[420px]">
      {/* Symmetrical outer leaf & floral decorations (never colliding in center gap) */}
      <img
        src="/assets/theme/leaf-background.webp"
        alt=""
        className={`animate-mb-float pointer-events-none absolute top-[18%] z-20 w-[30%] opacity-85 select-none ${
          isLeftDecor
            ? 'left-[-11%] -scale-x-100 -scale-y-100 rotate-[-169.43deg]'
            : 'right-[-11%] -scale-y-100 rotate-[169.43deg]'
        }`}
        style={{ '--float-duration': '5.5s', animationDelay: isLeftDecor ? '0.4s' : '0.9s' } as React.CSSProperties}
      />
      <img
        src="/assets/theme/flower2-decoration.webp"
        alt=""
        className={`animate-mb-float pointer-events-none absolute bottom-[-4%] z-20 w-[32%] select-none ${
          isLeftDecor ? 'left-[-10%]' : 'right-[-10%] -scale-x-100'
        }`}
        style={{ '--float-duration': '6s', animationDelay: isLeftDecor ? '0.2s' : '0.7s' } as React.CSSProperties}
      />

      {/* Card Matching Image 1 */}
      <div
        className="relative z-10 overflow-hidden rounded-[10px] px-5 py-9 text-center shadow-[4px_4px_8px_rgba(0,0,0,0.18)]"
        style={{ backgroundColor: '#f6eadd' }}
      >
        <div
          className="pointer-events-none absolute inset-0 bg-repeat opacity-50 mix-blend-multiply"
          style={{ backgroundImage: 'url(/assets/theme/paper.webp)' }}
        />

        <div className="relative z-10 flex flex-col items-center">
          {/* Explicit Side Badge (Lễ Thành Hôn / Lễ Vu Quy) */}
          <span className="mb-3 inline-block rounded-full border border-[#7c6a60]/40 bg-[#fff7f3]/80 px-4 py-1 font-baskerville text-[11px] md:text-xs font-semibold tracking-wide text-[#7c6a60]">
            {party.badgeTitle}
          </span>

          <h3 className="font-['Times_New_Roman',serif] text-[18px] md:text-[20px] font-bold uppercase tracking-[0.03em] text-[#7c6a60]">
            {party.sectionHeading}
          </h3>

          <p className="mt-2 font-baskerville text-xs md:text-sm uppercase tracking-[0.12em] text-[#7c6a60]">
            {party.subHeading}
          </p>

          <p className="mt-4 font-baskerville text-[24px] md:text-[28px] tracking-wider text-[#7c6a60]">
            {party.mainTime}
          </p>

          {/* Weekday | Day | Month */}
          <div className="mt-3 flex items-center justify-center gap-3.5 text-[#7c6a60]">
            <span className="font-baskerville text-xs uppercase tracking-[0.15em] text-[#918077]">
              {party.weekday}
            </span>
            <span className="h-5 w-[1.5px] bg-[#7c6a60]" />
            <span className="font-baskerville text-[32px] md:text-[38px] leading-none">
              {pad(party.day)}
            </span>
            <span className="h-5 w-[1.5px] bg-[#7c6a60]" />
            <span className="font-baskerville text-xs uppercase tracking-[0.15em] text-[#918077]">
              THÁNG {pad(party.month)}
            </span>
          </div>

          <p className="mt-3 font-baskerville text-base md:text-lg tracking-[0.18em] text-[#7c6a60]">
            {party.year}
          </p>

          <p className="mt-1.5 font-baskerville text-[11px] md:text-xs tracking-[0.18em] text-[#918077]">
            {party.lunarDate}
          </p>

          {/* Welcome & Party Time */}
          <div className="mt-5 flex items-center justify-center gap-8 text-[#7c6a60]">
            <div>
              <p className="font-baskerville text-[10px] uppercase tracking-[0.15em] text-[#918077]">
                ĐÓN KHÁCH
              </p>
              <p className="font-baskerville text-base md:text-lg mt-0.5">{party.welcomeTime}</p>
            </div>
            <div>
              <p className="font-baskerville text-[10px] uppercase tracking-[0.15em] text-[#918077]">
                KHAI TIỆC
              </p>
              <p className="font-baskerville text-base md:text-lg mt-0.5">{party.partyTime}</p>
            </div>
          </div>

          {/* Venue & Address */}
          <div className="mt-4 max-w-[300px] text-center">
            <p className="font-baskerville text-xs font-semibold uppercase tracking-[0.1em] text-[#7c6a60]">
              {party.venueName}
            </p>
            <p className="mt-1 font-baskerville text-xs leading-relaxed text-[#918077]">
              {party.address}
            </p>
          </div>

          {/* Calendar Box (#7c6a60) */}
          <div
            className="mt-6 w-[265px] sm:w-[280px] rounded-[10px] px-4 py-4 shadow-inner"
            style={{ backgroundColor: '#7c6a60', color: '#ded9d7' }}
          >
            <p className="font-nautigal text-[24px] leading-none mb-3 text-[#ded9d7]">
              Tháng {pad(party.month)} / {party.year}
            </p>

            <div className="grid grid-cols-7 border-b border-[#ded9d7]/80 pb-1.5 text-[10px] font-baskerville tracking-wider">
              {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
                <span key={d}>{d}</span>
              ))}
            </div>

            <div className="mt-2 grid grid-cols-7 gap-y-1 text-xs font-baskerville">
              {cells.map((dayNum, idx) => {
                if (dayNum === null) return <div key={idx} className="h-[28px]" />;
                const isSelected = dayNum === party.day;
                return (
                  <div
                    key={idx}
                    className="relative flex h-[28px] items-center justify-center"
                  >
                    {isSelected ? (
                      <div className="relative flex items-center justify-center">
                        <svg
                          viewBox="0 0 24 24"
                          className="h-6 w-6 text-[#ded9d7]"
                          fill="currentColor"
                        >
                          <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                        </svg>
                        <span className="absolute text-[11px] font-bold text-[#333333]">
                          {dayNum}
                        </span>
                      </div>
                    ) : (
                      <span>{dayNum}</span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add to Google Calendar */}
          <a
            href={buildGoogleCalendarUrl(party)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 font-baskerville text-xs underline underline-offset-4 text-[#7c6a60] hover:opacity-75"
          >
            Thêm vào lịch
          </a>

          {/* RSVP Button */}
          <button
            type="button"
            onClick={() => onOpenRsvp(party.id)}
            className="mt-4 rounded-full bg-[#7c6a60] px-6 py-2 font-baskerville text-xs uppercase tracking-[0.12em] text-[#ded9d7] shadow transition-transform hover:scale-[1.03] active:scale-[0.98]"
          >
            XÁC NHẬN THAM DỰ
          </button>
        </div>
      </div>
    </div>
  );
};

export const PartyEventsSection: React.FC<PartyEventsSectionProps> = ({
  groomParty,
  brideParty,
  layoutMode,
  onOpenRsvp,
}) => {
  const isParallel = layoutMode === 'parallel';

  return (
    <section
      className={`relative z-10 mx-auto px-4 my-10 md:my-14 ${
        isParallel ? 'w-[94%] max-w-[840px]' : 'w-[88%] max-w-[420px] md:max-w-[560px]'
      }`}
    >
      <div
        className={`grid gap-10 ${
          isParallel ? 'grid-cols-1 md:grid-cols-2 md:gap-6 items-start' : 'grid-cols-1'
        }`}
      >
        <SinglePartyCard party={groomParty} decorSide="left" onOpenRsvp={onOpenRsvp} />
        <SinglePartyCard party={brideParty} decorSide="right" onOpenRsvp={onOpenRsvp} />
      </div>
    </section>
  );
};
