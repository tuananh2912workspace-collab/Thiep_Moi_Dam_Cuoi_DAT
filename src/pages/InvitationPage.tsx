import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlbumCarouselSection } from '../components/AlbumCarouselSection';
import { CoverSplash } from '../components/CoverSplash';
import { FamiliesCeremonySection } from '../components/FamiliesCeremonySection';
import { GiftEnvelopeSection } from '../components/GiftEnvelopeSection';
import { GuestbookSection } from '../components/GuestbookSection';
import { HeroSection } from '../components/HeroSection';
import { LocationMapModal, LocationSection } from '../components/LocationSection';
import { MusicPlayerButton } from '../components/MusicPlayerButton';
import { PartyEventsSection } from '../components/PartyEventsSection';
import { RsvpModal } from '../components/RsvpModal';
import { useWeddingData } from '../context/WeddingDataContext';
import { loadDraftLocally } from '../lib/cloudSubmissionService';
import { mergeCustomerPayloadIntoWeddingData } from '../lib/importExportCodec';
import { LocationItem } from '../types/wedding';

export const InvitationPage: React.FC = () => {
  const { data: liveData, wishes, cloudLoaded, addWish } = useWeddingData();
  const [searchParams] = useSearchParams();
  const previewDraftId = searchParams.get('previewDraft');
  const guestCodeParam = searchParams.get('k')?.trim().toLowerCase() || '';

  const data = useMemo(() => {
    if (!previewDraftId) return liveData;
    const draftPayload = loadDraftLocally(previewDraftId);
    if (!draftPayload) return liveData;
    const merged = mergeCustomerPayloadIntoWeddingData(liveData, draftPayload);
    return merged.ok ? merged.data : liveData;
  }, [liveData, previewDraftId]);

  const activeGuest = useMemo(() => {
    if (!guestCodeParam || !Array.isArray(data.guests)) return null;
    return data.guests.find((g) => g.code.toLowerCase() === guestCodeParam) || null;
  }, [data.guests, guestCodeParam]);

  // Determine Morning vs Evening edition based on guest's invited session (or ?session= override)
  const sessionOverride = searchParams.get('session');
  const activeSession: 'morning' | 'evening' =
    sessionOverride === 'evening' || activeGuest?.session === 'evening' ? 'evening' : 'morning';

  const displayedGroomParty =
    activeSession === 'evening' ? data.events.eveningGroomParty : data.events.groomParty;
  const displayedBrideParty =
    activeSession === 'evening' ? data.events.eveningBrideParty : data.events.brideParty;

  const [isOpened, setIsOpened] = useState(
    () => searchParams.get('open') === '1' || Boolean(previewDraftId)
  );
  const [isPlaying, setIsPlaying] = useState(false);
  const [rsvpOpen, setRsvpOpen] = useState(false);
  const [rsvpSide, setRsvpSide] = useState<'groom' | 'bride'>('groom');
  const [activeLocation, setActiveLocation] = useState<LocationItem | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.load();
  }, [data.general.musicUrl]);

  const handleOpenInvitation = () => {
    setIsOpened(true);
    const audio = audioRef.current;
    if (audio) {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const toggleMusic = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  };

  const handleOpenRsvp = (side: 'groom' | 'bride') => {
    setRsvpSide(side);
    setRsvpOpen(true);
  };

  if (!cloudLoaded && !previewDraftId) {
    return (
      <div
        className="fixed inset-0 z-50 flex flex-col items-center justify-center"
        style={{ background: 'linear-gradient(to bottom right, #f3e6da, #e8d5c4, #dcc6b2)' }}
      >
        <div
          className="animate-pulse flex h-14 w-14 items-center justify-center rounded-full shadow-lg"
          style={{ background: 'radial-gradient(circle at 30% 30%, #7c6a60, rgb(94, 76, 66))' }}
        >
          <svg viewBox="0 0 24 24" className="h-7 w-7 text-white" fill="currentColor">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full justify-center overflow-x-clip bg-white">
      {previewDraftId && (
        <div className="fixed top-0 inset-x-0 z-[120] flex flex-wrap items-center justify-center gap-3 bg-emerald-800 px-4 py-2 text-xs text-white shadow-md">
          <span>Đang xem <strong>Bản Nháp Thiệp</strong> (dữ liệu chưa áp dụng chính thức)</span>
          <Link
            to={`/nhap-thong-tin?draftId=${previewDraftId}`}
            className="rounded-full bg-white px-3 py-1 font-semibold text-emerald-900 hover:bg-emerald-50"
          >
            Quay lại chỉnh sửa
          </Link>
        </div>
      )}
      <audio ref={audioRef} src={data.general.musicUrl} loop preload="none" />

      {!isOpened && <CoverSplash data={data} guest={activeGuest} onOpen={handleOpenInvitation} />}

      {/* Main Invitation Canvas */}
      <main
        className="relative w-full max-w-[480px] md:max-w-[900px] md:mx-auto overflow-hidden md:border md:border-[#7c6a6022] isolate"
        style={{ backgroundColor: '#fff7f3', color: '#7c6a60' }}
      >
        {/* Global Paper Grain Overlay */}
        <div
          className="pointer-events-none absolute inset-0 bg-repeat opacity-40 mix-blend-multiply"
          style={{ backgroundImage: 'url(/assets/theme/paper.webp)' }}
        />

        {/* 1. Hero Banner */}
        <HeroSection data={data} guest={activeGuest} />

        {/* 2. Thông tin lễ cưới chung (Hai bên gia đình) */}
        <FamiliesCeremonySection data={data} />

        {/* 3. Album Ảnh 3D Coverflow */}
        <AlbumCarouselSection title={data.album.sectionTitle} photos={data.album.photos} />

        {/* 4. Hai Block Thông Tin Tiệc Cưới Độc Lập (Buổi Sáng hoặc Buổi Tối theo khách) */}
        <PartyEventsSection
          groomParty={displayedGroomParty}
          brideParty={displayedBrideParty}
          layoutMode={data.general.ceremonyLayoutMode}
          onOpenRsvp={handleOpenRsvp}
        />

        {/* 5. Địa điểm tổ chức mới (Bố cục vòm Ảnh 2 + Modal Google Maps) */}
        <LocationSection data={data} onSelectLocation={setActiveLocation} />

        {/* 6. Sổ lưu bút */}
        <GuestbookSection
          title={data.guestbook.sectionTitle}
          wishes={wishes}
          onAddWish={addWish}
        />

        {/* 9. Hộp quà mừng */}
        <GiftEnvelopeSection
          gifts={data.gifts}
          groomName={data.couple.groomFullName}
          brideName={data.couple.brideFullName}
        />

        {/* 10. Footer */}
        <footer className="relative z-10 px-6 pt-6 pb-12 text-center">
          <p className="font-['Times_New_Roman',serif] text-[12px] md:text-[13px] text-[#7c6a60]">
            {data.general.footerMessage}
          </p>
          <div className="mt-4 flex items-center justify-center gap-4 text-xs text-[#7c6a60]/50">
            <span>
              ♡ {data.couple.groomShortName} &amp; {data.couple.brideShortName}
            </span>
            <span>•</span>
            <Link to="/dia-diem" className="underline underline-offset-2 hover:text-[#7c6a60]">
              Trang địa điểm
            </Link>
          </div>
        </footer>
      </main>

      {/* Floating Music Player */}
      {isOpened && <MusicPlayerButton isPlaying={isPlaying} onToggle={toggleMusic} />}

      {/* Modals */}
      <RsvpModal
        open={rsvpOpen}
        defaultSide={
          activeGuest && activeGuest.side !== 'both' ? activeGuest.side : rsvpSide
        }
        guestCode={activeGuest?.code}
        defaultGuestName={
          activeGuest
            ? `${activeGuest.salutation ? `${activeGuest.salutation} ` : ''}${activeGuest.name}`
            : ''
        }
        onClose={() => setRsvpOpen(false)}
      />
      <LocationMapModal location={activeLocation} onClose={() => setActiveLocation(null)} />
    </div>
  );
};
