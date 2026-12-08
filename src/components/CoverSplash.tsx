import React, { useMemo, useState } from 'react';
import { GuestInviteItem, WeddingData } from '../types/wedding';

interface CoverSplashProps {
  data: WeddingData;
  guest?: GuestInviteItem | null;
  onOpen: () => void;
}

const AMBIENT_LEAVES = [
  { left: '8%', size: 15, color: '#918077', sway: '22px', duration: '21s', delay: '-4s' },
  { left: '18%', size: 19, color: '#c9a97e', sway: '-20px', duration: '24s', delay: '-11s' },
  { left: '29%', size: 14, color: '#b89b78', sway: '18px', duration: '20.5s', delay: '-7s' },
  { left: '41%', size: 22, color: '#e6d6c4', sway: '-16px', duration: '23s', delay: '-15s' },
  { left: '53%', size: 16, color: '#918077', sway: '24px', duration: '22s', delay: '-2s' },
  { left: '63%', size: 18, color: '#c9a97e', sway: '-18px', duration: '24.5s', delay: '-9s' },
  { left: '74%', size: 14, color: '#b89b78', sway: '15px', duration: '21.5s', delay: '-13s' },
  { left: '83%', size: 19, color: '#c9a97e', sway: '8px', duration: '24.6s', delay: '-19.9s' },
  { left: '91%', size: 16, color: '#918077', sway: '-23px', duration: '22.8s', delay: '-6s' },
  { left: '47%', size: 17, color: '#b89b78', sway: '12px', duration: '19.5s', delay: '-10s' },
];

const BURST_COLORS = ['#918077', '#c9a97e', '#b89b78', '#e6d6c4'];

export const CoverSplash: React.FC<CoverSplashProps> = ({ data, guest, onOpen }) => {
  // idle -> seal-breaking -> flying-away
  const [stage, setStage] = useState<'idle' | 'seal-breaking' | 'flying-away'>('idle');

  const guestFullDisplay = guest
    ? `${guest.salutation ? `${guest.salutation} ` : ''}${guest.name}`
    : data.general.defaultGuestName || 'Bạn & Gia đình';

  // Deterministic 30-leaf radial burst configuration matching original page
  const burstParticles = useMemo(() => {
    return Array.from({ length: 30 }, (_, i) => {
      const angle = (i / 30) * Math.PI * 2 + (i % 3) * 0.14;
      const distance = 130 + ((i * 37) % 190);
      const dx = Math.cos(angle) * distance;
      const dy = Math.sin(angle) * distance;
      const rotStart = ((i * 29) % 50) - 25;
      const rotEnd = ((i % 2 === 0 ? 1 : -1) * (90 + ((i * 41) % 160)));
      const size = 14 + (i % 5) * 3;
      const delay = (i % 6) * 0.035;
      return {
        dx: `${dx.toFixed(1)}px`,
        dy: `${dy.toFixed(1)}px`,
        rotStart: `${rotStart}deg`,
        rotEnd: `${rotEnd}deg`,
        size,
        color: BURST_COLORS[i % BURST_COLORS.length],
        delay: `${delay}s`,
      };
    });
  }, []);

  const handleOpenClick = () => {
    if (stage !== 'idle') return;
    setStage('seal-breaking');

    // Seal break + ring + 30-leaf burst (~500ms) -> envelope glides away smoothly (~650ms)
    setTimeout(() => {
      setStage('flying-away');
    }, 500);

    setTimeout(() => {
      onOpen();
    }, 1250);
  };

  const isOpening = stage !== 'idle';
  const isFlyingAway = stage === 'flying-away';

  return (
    <div
      className={`fixed inset-0 z-50 flex justify-center overflow-x-hidden transition-opacity duration-700 ${
        isOpening ? 'overflow-hidden' : 'overflow-y-auto'
      } ${isFlyingAway ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
      style={{
        background: 'linear-gradient(to bottom right, #f3e6da, #e8d5c4, #dcc6b2)',
      }}
    >
      {/* Ambient falling leaves */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" style={{ zIndex: 1 }}>
        {AMBIENT_LEAVES.map((leaf, idx) => (
          <div
            key={idx}
            className="animate-ambient-fall absolute"
            style={
              {
                left: leaf.left,
                top: '-30px',
                color: leaf.color,
                fontSize: `${leaf.size}px`,
                '--sway': leaf.sway,
                '--duration': leaf.duration,
                animationDelay: leaf.delay,
              } as React.CSSProperties
            }
          >
            <svg viewBox="0 0 24 24" fill="currentColor" width="1em" height="1em">
              <path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8z" />
            </svg>
          </div>
        ))}
      </div>

      {/* 30-Leaf Particle Burst on Opening */}
      {isOpening && (
        <div className="pointer-events-none fixed inset-0" style={{ zIndex: 100 }}>
          {burstParticles.map((p, idx) => (
            <div
              key={idx}
              className="animate-particle-burst absolute left-1/2 top-1/2"
              style={
                {
                  color: p.color,
                  fontSize: `${p.size}px`,
                  textShadow: `0 0 10px ${p.color}`,
                  '--dx': p.dx,
                  '--dy': p.dy,
                  '--rot-start': p.rotStart,
                  '--rot-end': p.rotEnd,
                  '--burst-delay': p.delay,
                } as React.CSSProperties
              }
            >
              <svg viewBox="0 0 24 24" fill="currentColor" width="1em" height="1em">
                <path d="M17 8C8 10 5.9 16.17 3.82 21.34l1.89.66.95-2.3c.48.17.98.3 1.34.3C19 20 22 3 22 3c-1 2-8 2.25-13 3.25S2 11.5 2 13.5s1.75 3.75 1.75 3.75C7 8 17 8 17 8z" />
              </svg>
            </div>
          ))}
        </div>
      )}

      {/* Main Envelope Card Wrapper */}
      <div
        className={`relative my-auto px-4 py-8 ${isFlyingAway ? 'animate-envelope-away' : ''}`}
        style={{ zIndex: 10 }}
      >
        <div className="relative w-[310px] sm:w-[340px] md:w-[520px] lg:w-[600px]">
          {/* Wax Seal (pulse -> break) */}
          {!isFlyingAway && (
            <div
              className={`absolute left-1/2 flex h-14 w-14 items-center justify-center rounded-full ${
                isOpening ? 'animate-seal-break' : 'animate-seal-pulse'
              }`}
              style={
                {
                  top: '50px',
                  background: 'radial-gradient(circle at 30% 30%, #7c6a60, rgb(94, 76, 66))',
                  '--shadow-color': 'rgba(124, 106, 96, 0.5)',
                  boxShadow:
                    '0 4px 20px rgba(124, 106, 96, 0.5), inset 0 2px 4px rgba(255,255,255,0.3)',
                  zIndex: 30,
                } as React.CSSProperties
              }
            >
              <svg viewBox="0 0 24 24" className="h-7 w-7 text-white" fill="currentColor">
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </div>
          )}

          {/* Expanding Seal Ring */}
          {isOpening && (
            <div
              className="animate-seal-ring pointer-events-none absolute left-1/2 rounded-full"
              style={{
                top: '50px',
                width: '56px',
                height: '56px',
                border: '3px solid rgb(124, 106, 96)',
                zIndex: 29,
              }}
            />
          )}

          {/* Card Body */}
          <div
            className="relative rounded-lg"
            style={{
              boxShadow:
                '0 25px 60px -12px rgba(0, 0, 0, 0.45), 0 8px 24px rgba(0, 0, 0, 0.2), 0 0 40px rgba(124, 106, 96, 0.15)',
            }}
          >
            {/* Card Surface & Static Corner Florals */}
            <div
              className="absolute inset-0 rounded-lg overflow-hidden"
              style={{
                background: 'rgba(255, 250, 245, 0.96)',
                border: '1px solid rgba(124, 106, 96, 0.15)',
                clipPath: 'inset(0 round 8px)',
              }}
            >
              <img
                src="/assets/theme/flower2-decoration.webp"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute h-36 md:h-80 w-auto max-w-none top-[-3%] md:top-[-7%] left-[-20px] md:left-[-40px] -translate-x-[6%] md:-translate-x-[11%] opacity-70 rotate-[25deg] select-none"
              />
              <img
                src="/assets/theme/flower2-decoration.webp"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute h-36 md:h-80 w-auto max-w-none bottom-[-3%] md:bottom-[30%] right-[-20px] md:right-[-40px] translate-x-[6%] md:translate-x-[11%] -scale-x-100 opacity-70 -rotate-[25deg] select-none"
              />

              {/* Radial Glow on Opening */}
              {isOpening && (
                <div
                  className="pointer-events-none absolute inset-0 transition-opacity duration-300"
                  style={{
                    background:
                      'radial-gradient(at center top, rgba(124, 106, 96, 0.2) 0%, transparent 70%)',
                  }}
                />
              )}
            </div>

            {/* Content */}
            <div className="relative z-10 text-center px-6 pt-28 pb-14 md:pt-24 md:pb-8">
              <p className="font-cormorant text-xs md:text-sm uppercase tracking-[0.2em] text-[#918077] mb-2">
                {data.general.coverEyebrow}
              </p>
              <h1 className="font-eb mb-2 flex flex-col items-center leading-tight text-3xl sm:text-4xl text-[#7c6a60]">
                <span className="block w-full text-center">{data.couple.groomShortName}</span>
                <span className="font-baskerville block w-full text-center text-lg leading-none sm:text-xl text-[#918077]">
                  &amp;
                </span>
                <span className="block w-full text-center">{data.couple.brideShortName}</span>
              </h1>

              {/* Divider */}
              <div className="my-3 flex items-center justify-center gap-3">
                <div
                  className="w-10 h-px"
                  style={{ background: 'linear-gradient(to right, transparent, #7c6a60)' }}
                />
                <span className="text-sm text-[#7c6a60] opacity-70">❦</span>
                <div
                  className="w-10 h-px"
                  style={{ background: 'linear-gradient(to left, transparent, #7c6a60)' }}
                />
              </div>

              <p className="font-lora text-[18px] text-[#7c6a60]/75 mb-4">
                {data.general.coverDateDisplay}
              </p>

              <div className="mb-6 max-w-[300px] md:max-w-[440px] mx-auto">
                <p className="font-lora text-base font-light text-[#7c6a60]/75">
                  {data.general.coverInvitationLabel}:
                </p>
                <p className="font-eb text-xl md:text-2xl font-semibold text-[#7c6a60] mt-0.5">
                  {guestFullDisplay}
                </p>
                {guest?.companion && (
                  <p className="font-eb text-base md:text-lg italic text-[#918077]">
                    {guest.companion}
                  </p>
                )}
              </div>

              <button
                type="button"
                aria-busy={isOpening}
                onClick={handleOpenClick}
                className="relative px-8 py-2.5 text-lg font-lora font-semibold sm:font-medium rounded-full shadow-lg cursor-pointer flex w-fit items-center justify-center mx-auto overflow-hidden text-white transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
                style={{
                  backgroundColor: '#7c6a60',
                  boxShadow: '0 4px 14px rgba(124, 106, 96, 0.35)',
                }}
              >
                <span className="relative z-10">{data.general.coverButtonText}</span>
                <div
                  className="animate-shine pointer-events-none absolute top-0 h-full w-8"
                  style={{
                    background:
                      'linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent)',
                  }}
                />
              </button>
            </div>
          </div>

          {/* Fly-Forward Floral Overlays on Opening */}
          {isOpening && (
            <>
              <div className="pointer-events-none absolute h-36 md:h-80 w-auto max-w-none top-[-3%] md:top-[-7%] left-[-20px] md:left-[-40px] -translate-x-[6%] md:-translate-x-[11%] opacity-70 rotate-[25deg]">
                <img
                  src="/assets/theme/flower2-decoration.webp"
                  alt=""
                  aria-hidden="true"
                  className="animate-fly-forward pointer-events-none block h-auto max-h-full w-full object-contain"
                  style={{ '--fly-scale-x': 1 } as React.CSSProperties}
                />
              </div>
              <div className="pointer-events-none absolute h-36 md:h-80 w-auto max-w-none bottom-[-3%] md:bottom-[30%] right-[-20px] md:right-[-40px] translate-x-[6%] md:translate-x-[11%] opacity-70 -rotate-[25deg]">
                <img
                  src="/assets/theme/flower2-decoration.webp"
                  alt=""
                  aria-hidden="true"
                  className="animate-fly-forward pointer-events-none block h-auto max-h-full w-full object-contain"
                  style={{ '--fly-scale-x': -1 } as React.CSSProperties}
                />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
