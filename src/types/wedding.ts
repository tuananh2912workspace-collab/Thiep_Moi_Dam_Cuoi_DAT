export type CeremonyLayoutMode = 'parallel' | 'stacked';

export interface FamilySideInfo {
  title: string;
  father: string;
  mother: string;
  address: string;
}

export interface PartyCardData {
  id: 'groom' | 'bride';
  badgeTitle: string;
  sectionHeading: string;
  subHeading: string;
  mainTime: string;
  weekday: string;
  day: number;
  month: number;
  year: number;
  lunarDate: string;
  welcomeTime: string;
  partyTime: string;
  venueName: string;
  address: string;
  calendarEventTitle: string;
}

export interface LocationItem {
  label: string;
  venueSubtitle: string;
  address: string;
  googleMapsQuery: string;
  googleMapsDirectUrl: string;
}

export interface AlbumPhoto {
  id: string;
  url: string;
  caption: string;
  aspectRatio: number;
}

export interface ScheduleMilestone {
  id: string;
  time: string;
  title: string;
  iconUrl?: string;
}

export interface GuestbookWish {
  id: string;
  name: string;
  message: string;
  timestamp: string;
}

export interface BankGiftInfo {
  roleLabel: string;
  bankId: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  customQrUrl?: string;
}

export interface RsvpRecord {
  id: string;
  guestKey: string;
  guestCode?: string;
  name: string;
  attending: boolean;
  guestCount: number;
  side: 'groom' | 'bride' | 'both';
  note: string;
  createdAt: string;
}

export type PartySession = 'morning' | 'evening';

export interface GuestInviteItem {
  code: string;
  salutation: string;
  name: string;
  companion?: string;
  side: 'groom' | 'bride' | 'both';
  session?: PartySession;
}

export interface WeddingData {
  general: {
    siteTitle: string;
    ogTitle: string;
    ogDescription: string;
    ogImage: string;
    coverEyebrow: string;
    coverDateDisplay: string;
    coverInvitationLabel: string;
    coverButtonText: string;
    defaultGuestPrefix: string;
    defaultGuestName: string;
    musicUrl: string;
    musicTitle: string;
    ceremonyLayoutMode: CeremonyLayoutMode;
    footerMessage: string;
    adminPin: string;
  };
  couple: {
    groomShortName: string;
    groomFullName: string;
    groomRole: string;
    brideShortName: string;
    brideFullName: string;
    brideRole: string;
    heroPhotoUrl: string;
  };
  families: {
    sectionTitle: string;
    groomParents: FamilySideInfo;
    brideParents: FamilySideInfo;
    formalAnnouncementTop: string;
    formalAnnouncementSub: string;
    formalCeremonyHeading: string;
    formalCeremonyPlace: string;
    formalCeremonyTime: string;
    formalCeremonyWeekday: string;
    formalCeremonyDay: string;
    formalCeremonyMonth: string;
    formalCeremonyYear: string;
    formalCeremonyLunar: string;
  };
  events: {
    groomParty: PartyCardData;
    brideParty: PartyCardData;
    eveningGroomParty: PartyCardData;
    eveningBrideParty: PartyCardData;
  };
  locations: {
    sectionTitle: string;
    groom: LocationItem;
    bride: LocationItem;
  };
  album: {
    sectionTitle: string;
    photos: AlbumPhoto[];
  };
  dressCode: {
    title: string;
    subtitle: string;
    colors: string[];
  };
  schedule: {
    sectionTitle: string;
    milestones: ScheduleMilestone[];
  };
  guestbook: {
    sectionTitle: string;
    initialWishes: GuestbookWish[];
  };
  gifts: {
    sectionTitle: string;
    hintText: string;
    groom: BankGiftInfo;
    bride: BankGiftInfo;
  };
  guests: GuestInviteItem[];
}
