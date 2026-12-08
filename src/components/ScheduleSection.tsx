import React from 'react';
import { ScheduleMilestone } from '../types/wedding';

interface ScheduleSectionProps {
  title: string;
  milestones: ScheduleMilestone[];
}

export const ScheduleSection: React.FC<ScheduleSectionProps> = ({ title, milestones }) => {
  return (
    <section className="relative z-10 mx-auto w-[88%] max-w-[420px] md:max-w-[560px] my-10 md:my-14">
      {/* Top-right floating floral decoration */}
      <img
        src="/assets/theme/flower2-decoration.webp"
        alt=""
        className="animate-mb-float pointer-events-none absolute right-[-14%] top-[-10%] z-20 w-[27%] -scale-x-100 rotate-[-6.94deg] select-none"
        style={{ '--float-duration': '5s', animationDelay: '0.7s' } as React.CSSProperties}
      />

      <div
        className="relative z-10 overflow-hidden rounded-[10px] px-6 py-9 shadow-[4px_4px_8px_rgba(0,0,0,0.18)]"
        style={{ backgroundColor: '#f6eadd' }}
      >
        <div
          className="pointer-events-none absolute inset-0 bg-repeat opacity-50 mix-blend-multiply"
          style={{ backgroundImage: 'url(/assets/theme/paper.webp)' }}
        />

        <div className="relative z-10">
          <h2 className="text-center font-['Times_New_Roman',serif] text-[20px] font-bold uppercase tracking-[0.03em] text-[#7c6a60] mb-8">
            {title}
          </h2>

          <ol className="relative mx-auto max-w-[460px] space-y-8 md:space-y-10">
            {/* Vertical center hairline */}
            <div
              className="pointer-events-none absolute left-1/2 top-2 bottom-2 w-[1px] -translate-x-1/2"
              style={{ backgroundColor: 'rgba(124, 106, 96, 0.4)' }}
            />

            {milestones.map((item) => (
              <li
                key={item.id}
                className="relative grid grid-cols-[minmax(0,1fr)_16px_minmax(0,1fr)] items-center gap-x-5 md:gap-x-8"
              >
                {/* Left: optional icon + time */}
                <div className="flex items-center justify-end gap-2.5">
                  {item.iconUrl && (
                    <img
                      src={item.iconUrl}
                      alt=""
                      className="h-8 w-8 md:h-9 md:w-9 object-contain shrink-0"
                    />
                  )}
                  <span className="font-baskerville text-base md:text-lg font-medium text-[#7c6a60]">
                    {item.time}
                  </span>
                </div>

                {/* Center dot */}
                <div className="relative z-10 flex items-center justify-center">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#7c6a60] ring-2 ring-[#f6eadd]" />
                </div>

                {/* Right: event label */}
                <div className="text-left">
                  <span className="font-baskerville text-sm md:text-base text-[#918077]">
                    {item.title}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
};
