import LZString from 'lz-string';
import { GuestInviteItem, WeddingData } from '../types/wedding';

export interface CustomerSubmissionPayload {
  version: 1;
  submittedAt: string;
  general: {
    coverDateDisplay: string;
    defaultGuestPrefix?: string;
    defaultGuestName?: string;
    musicUrl: string;
    footerMessage: string;
  };
  couple: WeddingData['couple'];
  families: Pick<
    WeddingData['families'],
    | 'groomParents'
    | 'brideParents'
    | 'formalCeremonyPlace'
    | 'formalCeremonyTime'
    | 'formalCeremonyWeekday'
    | 'formalCeremonyDay'
    | 'formalCeremonyMonth'
    | 'formalCeremonyYear'
    | 'formalCeremonyLunar'
  >;
  events: WeddingData['events'];
  locations: WeddingData['locations'];
  album: {
    photos: WeddingData['album']['photos'];
  };
  dressCode: {
    colors: string[];
  };
  schedule: {
    milestones: WeddingData['schedule']['milestones'];
  };
  gifts: {
    groom: WeddingData['gifts']['groom'];
    bride: WeddingData['gifts']['bride'];
  };
  guests?: GuestInviteItem[];
}

export function sanitizeUrl(url: string | undefined, fallback = ''): string {
  if (!url || typeof url !== 'string') return fallback;
  const trimmed = url.trim();
  if (!trimmed) return fallback;
  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('http://') ||
    lower.startsWith('https://') ||
    lower.startsWith('/') ||
    lower.startsWith('data:image/')
  ) {
    return trimmed;
  }
  return fallback;
}

function sanitizeText(val: unknown, fallback: string, maxLen = 500): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen) || fallback;
}

export function extractCustomerPayload(data: WeddingData): CustomerSubmissionPayload {
  return {
    version: 1,
    submittedAt: new Date().toISOString(),
    general: {
      coverDateDisplay: data.general.coverDateDisplay,
      defaultGuestPrefix: data.general.defaultGuestPrefix,
      defaultGuestName: data.general.defaultGuestName,
      musicUrl: data.general.musicUrl,
      footerMessage: data.general.footerMessage,
    },
    couple: { ...data.couple },
    families: {
      groomParents: { ...data.families.groomParents },
      brideParents: { ...data.families.brideParents },
      formalCeremonyPlace: data.families.formalCeremonyPlace,
      formalCeremonyTime: data.families.formalCeremonyTime,
      formalCeremonyWeekday: data.families.formalCeremonyWeekday,
      formalCeremonyDay: data.families.formalCeremonyDay,
      formalCeremonyMonth: data.families.formalCeremonyMonth,
      formalCeremonyYear: data.families.formalCeremonyYear,
      formalCeremonyLunar: data.families.formalCeremonyLunar,
    },
    events: {
      groomParty: { ...data.events.groomParty },
      brideParty: { ...data.events.brideParty },
      eveningGroomParty: { ...data.events.eveningGroomParty },
      eveningBrideParty: { ...data.events.eveningBrideParty },
    },
    locations: {
      sectionTitle: data.locations.sectionTitle,
      groom: { ...data.locations.groom },
      bride: { ...data.locations.bride },
    },
    album: {
      photos: data.album.photos.map((p) => ({ ...p })),
    },
    dressCode: {
      colors: [...data.dressCode.colors],
    },
    schedule: {
      milestones: data.schedule.milestones.map((m) => ({ ...m })),
    },
    gifts: {
      groom: { ...data.gifts.groom },
      bride: { ...data.gifts.bride },
    },
    guests: (data.guests || []).map((g) => ({ ...g })),
  };
}

export function mergeCustomerPayloadIntoWeddingData(
  base: WeddingData,
  rawPayload: unknown
): { ok: true; data: WeddingData; summary: string } | { ok: false; error: string } {
  if (!rawPayload || typeof rawPayload !== 'object') {
    return { ok: false, error: 'Dữ liệu hồ sơ không hợp lệ hoặc bị hỏng.' };
  }

  const p = rawPayload as Partial<CustomerSubmissionPayload>;
  if (!p.couple || !p.events || !p.locations) {
    return {
      ok: false,
      error: 'Link import thiếu thông tin bắt buộc (Cô dâu/Chú rể, Sự kiện hoặc Địa điểm).',
    };
  }

  const groomShort = sanitizeText(p.couple.groomShortName, base.couple.groomShortName, 80);
  const brideShort = sanitizeText(p.couple.brideShortName, base.couple.brideShortName, 80);

  const sanitizedPhotos = Array.isArray(p.album?.photos)
    ? p.album!.photos
        .slice(0, 100)
        .map((item, idx) => ({
          id: sanitizeText(item.id, `p_${idx + 1}`, 40),
          url: sanitizeUrl(item.url, base.album.photos[0]?.url || '/assets/photos/photo-1.webp'),
          caption: sanitizeText(item.caption, `Ảnh cưới ${idx + 1}`, 120),
          aspectRatio: typeof item.aspectRatio === 'number' && item.aspectRatio > 0.3 && item.aspectRatio < 3 ? item.aspectRatio : 0.707031,
        }))
    : base.album.photos;

  const nextData: WeddingData = {
    ...base,
    general: {
      // Security: NEVER overwrite adminPin or layout settings from customer payload
      ...base.general,
      siteTitle: `Thiệp Cưới ${groomShort} & ${brideShort}`,
      ogTitle: `Thiệp Cưới ${groomShort} & ${brideShort}`,
      coverDateDisplay: sanitizeText(p.general?.coverDateDisplay, base.general.coverDateDisplay, 80),
      musicUrl: sanitizeUrl(p.general?.musicUrl, base.general.musicUrl),
      footerMessage: sanitizeText(p.general?.footerMessage, base.general.footerMessage, 250),
    },
    couple: {
      groomShortName: groomShort,
      groomFullName: sanitizeText(p.couple.groomFullName, base.couple.groomFullName, 100),
      groomRole: sanitizeText(p.couple.groomRole, base.couple.groomRole, 40),
      brideShortName: brideShort,
      brideFullName: sanitizeText(p.couple.brideFullName, base.couple.brideFullName, 100),
      brideRole: sanitizeText(p.couple.brideRole, base.couple.brideRole, 40),
      heroPhotoUrl: sanitizeUrl(p.couple.heroPhotoUrl, base.couple.heroPhotoUrl),
    },
    families: {
      ...base.families,
      groomParents: {
        title: sanitizeText(p.families?.groomParents?.title, base.families.groomParents.title, 40),
        father: sanitizeText(p.families?.groomParents?.father, base.families.groomParents.father, 80),
        mother: sanitizeText(p.families?.groomParents?.mother, base.families.groomParents.mother, 80),
        address: sanitizeText(p.families?.groomParents?.address, base.families.groomParents.address, 150),
      },
      brideParents: {
        title: sanitizeText(p.families?.brideParents?.title, base.families.brideParents.title, 40),
        father: sanitizeText(p.families?.brideParents?.father, base.families.brideParents.father, 80),
        mother: sanitizeText(p.families?.brideParents?.mother, base.families.brideParents.mother, 80),
        address: sanitizeText(p.families?.brideParents?.address, base.families.brideParents.address, 150),
      },
      formalCeremonyPlace: sanitizeText(p.families?.formalCeremonyPlace, base.families.formalCeremonyPlace, 80),
      formalCeremonyTime: sanitizeText(p.families?.formalCeremonyTime, base.families.formalCeremonyTime, 20),
      formalCeremonyWeekday: sanitizeText(p.families?.formalCeremonyWeekday, base.families.formalCeremonyWeekday, 30),
      formalCeremonyDay: sanitizeText(p.families?.formalCeremonyDay, base.families.formalCeremonyDay, 10),
      formalCeremonyMonth: sanitizeText(p.families?.formalCeremonyMonth, base.families.formalCeremonyMonth, 30),
      formalCeremonyYear: sanitizeText(p.families?.formalCeremonyYear, base.families.formalCeremonyYear, 10),
      formalCeremonyLunar: sanitizeText(p.families?.formalCeremonyLunar, base.families.formalCeremonyLunar, 100),
    },
    events: {
      groomParty: {
        ...base.events.groomParty,
        ...p.events.groomParty,
        id: 'groom',
        badgeTitle: sanitizeText(p.events.groomParty?.badgeTitle, base.events.groomParty.badgeTitle, 140),
        address: sanitizeText(p.events.groomParty?.address, base.events.groomParty.address, 250),
      },
      brideParty: {
        ...base.events.brideParty,
        ...p.events.brideParty,
        id: 'bride',
        badgeTitle: sanitizeText(p.events.brideParty?.badgeTitle, base.events.brideParty.badgeTitle, 140),
        address: sanitizeText(p.events.brideParty?.address, base.events.brideParty.address, 250),
      },
      eveningGroomParty: {
        ...base.events.eveningGroomParty,
        ...(p.events.eveningGroomParty || {}),
        id: 'groom',
        badgeTitle: sanitizeText(
          p.events.eveningGroomParty?.badgeTitle,
          base.events.eveningGroomParty.badgeTitle,
          140
        ),
        address: sanitizeText(
          p.events.eveningGroomParty?.address || p.events.groomParty?.address,
          base.events.eveningGroomParty.address,
          250
        ),
      },
      eveningBrideParty: {
        ...base.events.eveningBrideParty,
        ...(p.events.eveningBrideParty || {}),
        id: 'bride',
        badgeTitle: sanitizeText(
          p.events.eveningBrideParty?.badgeTitle,
          base.events.eveningBrideParty.badgeTitle,
          140
        ),
        address: sanitizeText(
          p.events.eveningBrideParty?.address || p.events.brideParty?.address,
          base.events.eveningBrideParty.address,
          250
        ),
      },
    },
    locations: {
      sectionTitle: sanitizeText(p.locations.sectionTitle, base.locations.sectionTitle, 80),
      groom: {
        label: sanitizeText(p.locations.groom?.label, base.locations.groom.label, 60),
        venueSubtitle: sanitizeText(p.locations.groom?.venueSubtitle, base.locations.groom.venueSubtitle, 120),
        address: sanitizeText(p.locations.groom?.address, base.locations.groom.address, 250),
        googleMapsQuery: sanitizeText(p.locations.groom?.googleMapsQuery, base.locations.groom.googleMapsQuery, 250),
        googleMapsDirectUrl: sanitizeUrl(p.locations.groom?.googleMapsDirectUrl, base.locations.groom.googleMapsDirectUrl),
      },
      bride: {
        label: sanitizeText(p.locations.bride?.label, base.locations.bride.label, 60),
        venueSubtitle: sanitizeText(p.locations.bride?.venueSubtitle, base.locations.bride.venueSubtitle, 120),
        address: sanitizeText(p.locations.bride?.address, base.locations.bride.address, 250),
        googleMapsQuery: sanitizeText(p.locations.bride?.googleMapsQuery, base.locations.bride.googleMapsQuery, 250),
        googleMapsDirectUrl: sanitizeUrl(p.locations.bride?.googleMapsDirectUrl, base.locations.bride.googleMapsDirectUrl),
      },
    },
    album: {
      ...base.album,
      photos: sanitizedPhotos.length > 0 ? sanitizedPhotos : base.album.photos,
    },
    dressCode: {
      ...base.dressCode,
      colors:
        Array.isArray(p.dressCode?.colors) && p.dressCode!.colors.length > 0
          ? p.dressCode!.colors.slice(0, 6)
          : base.dressCode.colors,
    },
    schedule: {
      ...base.schedule,
      milestones:
        Array.isArray(p.schedule?.milestones) && p.schedule!.milestones.length > 0
          ? p.schedule!.milestones.slice(0, 12)
          : base.schedule.milestones,
    },
    gifts: {
      ...base.gifts,
      groom: {
        ...base.gifts.groom,
        ...(p.gifts?.groom || {}),
        customQrUrl: sanitizeUrl(p.gifts?.groom?.customQrUrl, ''),
      },
      bride: {
        ...base.gifts.bride,
        ...(p.gifts?.bride || {}),
        customQrUrl: sanitizeUrl(p.gifts?.bride?.customQrUrl, ''),
      },
    },
    guests: Array.isArray(p.guests)
      ? p.guests
          .slice(0, 600)
          .filter((g) => g && typeof g.name === 'string' && g.name.trim())
          .map((g, idx) => ({
            code: sanitizeText(g.code, `g${idx + 1}`, 24).replace(/[^a-zA-Z0-9_-]/g, ''),
            salutation: typeof g.salutation === 'string' ? g.salutation.trim().slice(0, 30) : '',
            name: sanitizeText(g.name, 'Quý Khách', 100),
            companion: typeof g.companion === 'string' ? g.companion.trim().slice(0, 60) : '',
            side: g.side === 'groom' || g.side === 'bride' || g.side === 'both' ? g.side : 'both',
            session: g.session === 'evening' ? 'evening' : 'morning',
          }))
      : base.guests,
  };

  return {
    ok: true,
    data: nextData,
    summary: `${groomShort} & ${brideShort} (${nextData.album.photos.length} ảnh, ${nextData.guests.length} khách mời)`,
  };
}

export function stripLocalDataUrlsForUrlEncoding(
  payload: CustomerSubmissionPayload,
  fallbackBase: WeddingData
): { cleaned: CustomerSubmissionPayload; strippedCount: number } {
  let strippedCount = 0;
  const cleaned: CustomerSubmissionPayload = JSON.parse(JSON.stringify(payload));

  if (cleaned.couple.heroPhotoUrl.startsWith('data:')) {
    cleaned.couple.heroPhotoUrl = fallbackBase.couple.heroPhotoUrl;
    strippedCount++;
  }

  cleaned.album.photos = cleaned.album.photos.map((photo, idx) => {
    if (photo.url.startsWith('data:')) {
      strippedCount++;
      return {
        ...photo,
        url: fallbackBase.album.photos[idx % fallbackBase.album.photos.length]?.url || '/assets/photos/photo-1.webp',
      };
    }
    return photo;
  });

  if (cleaned.gifts.groom.customQrUrl?.startsWith('data:')) {
    cleaned.gifts.groom.customQrUrl = '';
    strippedCount++;
  }
  if (cleaned.gifts.bride.customQrUrl?.startsWith('data:')) {
    cleaned.gifts.bride.customQrUrl = '';
    strippedCount++;
  }

  return { cleaned, strippedCount };
}

export function encodeSubmissionToUrlToken(payload: CustomerSubmissionPayload): string {
  return LZString.compressToEncodedURIComponent(JSON.stringify(payload));
}

export function decodeSubmissionFromUrlToken(
  token: string
): { ok: true; payload: CustomerSubmissionPayload } | { ok: false; error: string } {
  try {
    if (!token || token.length < 20) {
      return { ok: false, error: 'Mã link import không hợp lệ hoặc bị thiếu ký tự.' };
    }
    const jsonStr = LZString.decompressFromEncodedURIComponent(token);
    if (!jsonStr) {
      return { ok: false, error: 'Không thể giải mã link import (link bị cắt cụt hoặc sai định dạng).' };
    }
    const parsed = JSON.parse(jsonStr);
    if (!parsed || typeof parsed !== 'object' || !parsed.couple) {
      return { ok: false, error: 'Nội dung dữ liệu trong link không đúng cấu trúc thiệp cưới.' };
    }
    return { ok: true, payload: parsed as CustomerSubmissionPayload };
  } catch {
    return { ok: false, error: 'Link import bị lỗi định dạng hoặc không đầy đủ.' };
  }
}
