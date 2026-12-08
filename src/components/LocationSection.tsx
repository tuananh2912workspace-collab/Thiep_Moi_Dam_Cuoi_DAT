import React from 'react';
import { ExternalLink, MapPin, X } from 'lucide-react';
import { LocationItem, WeddingData } from '../types/wedding';

interface LocationSectionProps {
  data: WeddingData;
  onSelectLocation: (loc: LocationItem) => void;
}

export const LocationSection: React.FC<LocationSectionProps> = ({ data, onSelectLocation }) => {
  const { locations, couple } = data;

  const renderLocationRow = (loc: LocationItem) => (
    <div className="py-5 text-left">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#7c6a60]/10 text-[#7c6a60]">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-eb text-xl md:text-2xl font-semibold text-[#7c6a60]">
              {loc.label}
            </h3>
            {loc.venueSubtitle && (
              <p className="font-baskerville text-[11px] uppercase tracking-wider text-[#918077]">
                {loc.venueSubtitle}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onSelectLocation(loc)}
          className="rounded-full border border-[#7c6a60] bg-[#fff7f3]/80 px-4 py-1.5 font-baskerville text-xs font-semibold text-[#7c6a60] transition hover:bg-[#7c6a60] hover:text-[#fff7f3]"
        >
          Xem chỉ đường Google Maps
        </button>
      </div>

      <p className="mt-3 pl-11 font-baskerville text-sm leading-relaxed text-[#918077]">
        {loc.address}
      </p>
    </div>
  );

  return (
    <section
      id="dia-diem"
      className="relative z-10 px-4 py-12 md:py-16 overflow-hidden"
    >
      {/* Subtle watercolor house background */}
      <img
        src="/assets/theme/house-background.webp"
        alt=""
        className="pointer-events-none absolute left-1/2 top-[-8%] w-[135%] max-w-none -translate-x-1/2 opacity-[0.08] mix-blend-multiply select-none"
      />

      {/* Arched Container matching Image 2 aesthetic in minimalism-brown palette */}
      <div
        className="relative z-10 mx-auto w-full max-w-[400px] md:max-w-[500px] overflow-hidden rounded-t-[999px] rounded-b-[14px] border border-dashed border-[#7c6a60]/65 px-6 sm:px-9 pt-14 pb-9 text-center shadow-[4px_4px_12px_rgba(124,106,96,0.14)]"
        style={{ backgroundColor: '#f6eadd' }}
      >
        <div
          className="pointer-events-none absolute inset-0 bg-repeat opacity-45 mix-blend-multiply"
          style={{ backgroundImage: 'url(/assets/theme/paper.webp)' }}
        />

        <div className="relative z-10">
          {/* Twin overlapping hearts at arch apex */}
          <div className="flex items-center justify-center mb-3">
            <div className="relative flex items-center justify-center w-12 h-8">
              <svg
                viewBox="0 0 24 24"
                className="h-7 w-7 text-[#7c6a60] -rotate-12"
                fill="currentColor"
              >
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5 text-[#b89b8e] -ml-2 mt-2 rotate-12"
                fill="currentColor"
              >
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </div>
          </div>

          <h2 className="font-nautigal text-[38px] md:text-[44px] leading-tight text-[#7c6a60]">
            {locations.sectionTitle}
          </h2>

          {/* Groom & Bride Location Rows */}
          <div className="mt-3 divide-y divide-[#7c6a60]/35">
            {renderLocationRow(locations.groom)}
            {renderLocationRow(locations.bride)}
          </div>

          {/* Couple Signature at Bottom */}
          <div className="mt-5 pt-4 border-t border-[#7c6a60]/20 flex items-center justify-center gap-3 text-[#7c6a60]">
            <span className="font-nautigal text-[28px] md:text-[32px] leading-none">
              {couple.groomShortName}
            </span>
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#7c6a60]" fill="currentColor">
              <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
            </svg>
            <span className="font-nautigal text-[28px] md:text-[32px] leading-none">
              {couple.brideShortName}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
};

interface LocationMapModalProps {
  location: LocationItem | null;
  onClose: () => void;
}

export const LocationMapModal: React.FC<LocationMapModalProps> = ({ location, onClose }) => {
  if (!location) return null;

  const query = encodeURIComponent(location.googleMapsQuery || location.address);
  const embedSrc = `https://maps.google.com/maps?q=${query}&t=&z=16&ie=UTF8&iwloc=&output=embed`;
  const directUrl =
    location.googleMapsDirectUrl?.trim() ||
    `https://www.google.com/maps/dir/?api=1&destination=${query}`;

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-modal-in relative w-full max-w-xl overflow-hidden rounded-2xl bg-[#fff7f3] shadow-2xl border border-[#7c6a60]/25"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between bg-[#7c6a60] px-5 py-3.5 text-[#fff7f3]">
          <div className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            <h3 className="font-eb text-lg md:text-xl font-semibold">
              Bản đồ - {location.label}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bản đồ"
            className="rounded-full p-1 hover:bg-white/15 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5">
          <p className="font-baskerville text-sm font-medium text-[#7c6a60]">
            {location.venueSubtitle}
          </p>
          <p className="mt-1 font-baskerville text-xs md:text-sm text-[#918077]">
            {location.address}
          </p>

          {/* Embedded Google Maps Iframe */}
          <div className="mt-4 overflow-hidden rounded-xl border border-[#7c6a60]/30 bg-[#f6eadd]">
            <iframe
              title={`Bản đồ ${location.label}`}
              src={embedSrc}
              className="h-[300px] md:h-[360px] w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>

          {/* Open directly in Google Maps App / Tab */}
          <div className="mt-5 flex justify-center">
            <a
              href={directUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#7c6a60] px-6 py-2.5 font-baskerville text-sm text-[#fff7f3] shadow-md transition hover:scale-[1.02] hover:bg-[#695950]"
            >
              <ExternalLink className="h-4 w-4" />
              Mở chỉ đường trực tiếp trên Google Maps
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
