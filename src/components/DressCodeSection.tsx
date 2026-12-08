import React from 'react';
import { WeddingData } from '../types/wedding';

interface DressCodeSectionProps {
  dressCode: WeddingData['dressCode'];
}

export const DressCodeSection: React.FC<DressCodeSectionProps> = ({ dressCode }) => {
  return (
    <section className="relative z-10 px-6 md:px-10 py-10 md:py-12 text-center">
      <div className="flex flex-col items-center gap-5">
        <div>
          <h2 className="font-['Times_New_Roman',serif] text-[20px] font-bold uppercase tracking-[0.03em] text-[#7c6a60]">
            {dressCode.title}
          </h2>
          <p className="mt-1.5 font-baskerville text-sm md:text-base text-[#918077]">
            {dressCode.subtitle}
          </p>
        </div>

        <div className="flex items-center justify-center gap-4 md:gap-6">
          {dressCode.colors.map((color, idx) => (
            <div
              key={`${color}-${idx}`}
              title={color}
              className="h-10 w-10 md:h-12 md:w-12 rounded-full shadow-md transition-transform hover:scale-110"
              style={{
                backgroundColor: color,
                border: '1.5px solid rgba(124, 106, 96, 0.22)',
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
};
