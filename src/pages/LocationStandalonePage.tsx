import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LocationMapModal, LocationSection } from '../components/LocationSection';
import { useWeddingData } from '../context/WeddingDataContext';
import { LocationItem } from '../types/wedding';

export const LocationStandalonePage: React.FC = () => {
  const { data } = useWeddingData();
  const [activeLocation, setActiveLocation] = useState<LocationItem | null>(null);

  return (
    <div className="flex min-h-screen w-full justify-center overflow-x-clip bg-white">
      <main
        className="relative flex min-h-screen w-full max-w-[480px] md:max-w-[900px] flex-col justify-between overflow-hidden md:border md:border-[#7c6a6022] isolate"
        style={{ backgroundColor: '#fff7f3', color: '#7c6a60' }}
      >
        <div
          className="pointer-events-none absolute inset-0 bg-repeat opacity-40 mix-blend-multiply"
          style={{ backgroundImage: 'url(/assets/theme/paper.webp)' }}
        />

        <div className="relative z-10 px-5 pt-6">
          <Link
            to="/?open=1"
            className="inline-flex items-center gap-2 rounded-full border border-[#7c6a60]/35 bg-[#f6eadd]/85 px-4 py-1.5 font-baskerville text-xs font-medium text-[#7c6a60] shadow-sm transition hover:bg-[#7c6a60] hover:text-[#fff7f3]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại Thiệp Cưới
          </Link>
        </div>

        <LocationSection data={data} onSelectLocation={setActiveLocation} />

        <footer className="relative z-10 px-6 pb-8 text-center">
          <p className="font-['Times_New_Roman',serif] text-xs text-[#7c6a60]/70">
            {data.couple.groomShortName} ♡ {data.couple.brideShortName} — {data.general.coverDateDisplay}
          </p>
        </footer>
      </main>

      <LocationMapModal location={activeLocation} onClose={() => setActiveLocation(null)} />
    </div>
  );
};
