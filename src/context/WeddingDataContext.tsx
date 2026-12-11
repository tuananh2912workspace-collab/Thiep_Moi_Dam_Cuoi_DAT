import React, { createContext, useContext, useEffect, useState } from 'react';
import defaultDataJson from '../data/wedding-data.json';
import {
  deleteRsvpFromCloud,
  deleteWishFromCloud,
  fetchActiveConfigFromCloud,
  fetchAdminRsvpListFromCloud,
  fetchWishesFromCloud,
  insertWishToCloud,
  isCloudStorageConfigured,
  lookupMyRsvpFromCloud,
  saveActiveConfigToCloud,
  upsertRsvpToCloud,
} from '../lib/cloudSubmissionService';
import { mergeCustomerPayloadIntoWeddingData } from '../lib/importExportCodec';
import { GuestbookWish, RsvpRecord, WeddingData } from '../types/wedding';

const STORAGE_KEY_DATA = 'thiep_cuoi_master_data_v1';
const STORAGE_KEY_WISHES = 'thiep_cuoi_guestbook_wishes_v1';
const STORAGE_KEY_MY_RSVP = 'thiep_cuoi_my_rsvp_records_v1';
const LEGACY_STORAGE_KEY_RSVP = 'thiep_cuoi_rsvp_records_v1';

declare global {
  interface Window {
    __INITIAL_WEDDING_DATA__?: Partial<WeddingData>;
  }
}

export const defaultWeddingData = defaultDataJson as WeddingData;

export function buildRsvpGuestKey(name: string, guestCode?: string): string {
  if (guestCode && guestCode.trim()) {
    return `code:${guestCode.trim().toLowerCase()}`;
  }
  const normalized = name.trim().toLowerCase().replace(/\s+/g, ' ');
  return `name:${normalized}`;
}

interface WeddingDataContextValue {
  data: WeddingData;
  wishes: GuestbookWish[];
  rsvpList: RsvpRecord[];
  cloudLoaded: boolean;
  cloudConfigExists: boolean;
  cloudSyncMessage: string | null;
  updateData: (nextData: WeddingData, pinForCloud?: string) => Promise<{ ok: boolean; error?: string }>;
  syncLocalToCloud: (pinForCloud: string) => Promise<{ ok: boolean; error?: string }>;
  resetData: (pinForCloud?: string) => Promise<void>;
  importDataFromJson: (jsonText: string, pinForCloud?: string) => Promise<{ ok: boolean; error?: string }>;
  importCustomerPayload: (
    payload: unknown,
    pinForCloud?: string
  ) => Promise<{ ok: boolean; error?: string; summary?: string }>;
  exportDataAsJson: () => void;
  exportDataAsCsv: () => void;
  addWish: (name: string, message: string) => void;
  deleteWish: (id: string, pinForCloud?: string) => void;
  clearAllWishes: (pinForCloud?: string) => Promise<void>;
  findExistingRsvp: (name: string, guestCode?: string) => RsvpRecord | undefined;
  syncGuestRsvpFromCloud: (name: string, guestCode?: string) => Promise<RsvpRecord | undefined>;
  addRsvp: (record: {
    name: string;
    guestCode?: string;
    attending: boolean;
    guestCount: number;
    side: 'groom' | 'bride' | 'both';
    note: string;
  }) => Promise<{ updatedExisting: boolean }>;
  deleteRsvp: (id: string, pinForCloud?: string) => void;
  refreshRsvpAndWishes: (pinForAdmin?: string) => Promise<void>;
}

const WeddingDataContext = createContext<WeddingDataContextValue | null>(null);

function deepMergeWeddingData(base: WeddingData, partial: Partial<WeddingData>): WeddingData {
  return {
    general: { ...base.general, ...(partial.general || {}) },
    couple: { ...base.couple, ...(partial.couple || {}) },
    families: {
      ...base.families,
      ...(partial.families || {}),
      groomParents: { ...base.families.groomParents, ...(partial.families?.groomParents || {}) },
      brideParents: { ...base.families.brideParents, ...(partial.families?.brideParents || {}) },
    },
    events: {
      groomParty: { ...base.events.groomParty, ...(partial.events?.groomParty || {}) },
      brideParty: { ...base.events.brideParty, ...(partial.events?.brideParty || {}) },
      eveningGroomParty: {
        ...base.events.eveningGroomParty,
        ...(partial.events?.eveningGroomParty || {}),
      },
      eveningBrideParty: {
        ...base.events.eveningBrideParty,
        ...(partial.events?.eveningBrideParty || {}),
      },
    },
    locations: {
      sectionTitle: partial.locations?.sectionTitle ?? base.locations.sectionTitle,
      groom: { ...base.locations.groom, ...(partial.locations?.groom || {}) },
      bride: { ...base.locations.bride, ...(partial.locations?.bride || {}) },
    },
    album: {
      sectionTitle: partial.album?.sectionTitle ?? base.album.sectionTitle,
      photos: Array.isArray(partial.album?.photos) ? partial.album.photos : base.album.photos,
    },
    dressCode: {
      title: partial.dressCode?.title ?? base.dressCode.title,
      subtitle: partial.dressCode?.subtitle ?? base.dressCode.subtitle,
      colors: Array.isArray(partial.dressCode?.colors) ? partial.dressCode.colors : base.dressCode.colors,
    },
    schedule: {
      sectionTitle: partial.schedule?.sectionTitle ?? base.schedule.sectionTitle,
      milestones: Array.isArray(partial.schedule?.milestones)
        ? partial.schedule.milestones
        : base.schedule.milestones,
    },
    guestbook: {
      sectionTitle: partial.guestbook?.sectionTitle ?? base.guestbook.sectionTitle,
      initialWishes: Array.isArray(partial.guestbook?.initialWishes)
        ? partial.guestbook.initialWishes
        : base.guestbook.initialWishes,
    },
    gifts: {
      sectionTitle: partial.gifts?.sectionTitle ?? base.gifts.sectionTitle,
      hintText: partial.gifts?.hintText ?? base.gifts.hintText,
      groom: { ...base.gifts.groom, ...(partial.gifts?.groom || {}) },
      bride: { ...base.gifts.bride, ...(partial.gifts?.bride || {}) },
    },
    guests: Array.isArray(partial.guests) ? partial.guests : base.guests,
  };
}

export const WeddingDataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const prehydrated = typeof window !== 'undefined' ? window.__INITIAL_WEDDING_DATA__ : undefined;

  const [data, setData] = useState<WeddingData>(() => {
    if (prehydrated) {
      return deepMergeWeddingData(defaultWeddingData, prehydrated);
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY_DATA);
      if (saved) {
        return deepMergeWeddingData(defaultWeddingData, JSON.parse(saved));
      }
    } catch {
      // ignore corrupted storage
    }
    return defaultWeddingData;
  });

  const [wishes, setWishes] = useState<GuestbookWish[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_WISHES);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return defaultWeddingData.guestbook.initialWishes;
  });

  const [rsvpList, setRsvpList] = useState<RsvpRecord[]>(() => {
    try {
      // Remove legacy shared RSVP cache from browser storage so non-admin guests never retain full lists
      localStorage.removeItem(LEGACY_STORAGE_KEY_RSVP);
      const saved = localStorage.getItem(STORAGE_KEY_MY_RSVP);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

  const [cloudLoaded, setCloudLoaded] = useState(
    !isCloudStorageConfigured() || Boolean(prehydrated)
  );
  const [cloudConfigExists, setCloudConfigExists] = useState(Boolean(prehydrated));
  const [cloudSyncMessage, setCloudSyncMessage] = useState<string | null>(null);

  const refreshRsvpAndWishes = async (pinForAdmin?: string) => {
    if (!isCloudStorageConfigured()) return;
    if (pinForAdmin) {
      const [cloudRsvps, cloudWishes] = await Promise.all([
        fetchAdminRsvpListFromCloud(pinForAdmin),
        fetchWishesFromCloud(100),
      ]);
      setRsvpList(cloudRsvps);
      setWishes(cloudWishes);
      try {
        localStorage.setItem(STORAGE_KEY_WISHES, JSON.stringify(cloudWishes));
      } catch {
        // ignore
      }
      return;
    }

    const cloudWishes = await fetchWishesFromCloud(50);
    setWishes(cloudWishes);
    try {
      localStorage.setItem(STORAGE_KEY_WISHES, JSON.stringify(cloudWishes));
    } catch {
      // ignore
    }
  };

  // Load Cloud data on mount while eliminating duplicate config fetches and keeping RSVPs private
  useEffect(() => {
    if (!isCloudStorageConfigured()) {
      setCloudLoaded(true);
      return;
    }

    const pathname = typeof window !== 'undefined' ? window.location.pathname.toLowerCase() : '/';
    const isPrivilegedRoute =
      pathname.startsWith('/admin') ||
      pathname.startsWith('/master-data') ||
      pathname.startsWith('/thong-ke') ||
      pathname.startsWith('/rsvp') ||
      pathname.startsWith('/nhap-thong-tin');
    const isFreshRequest =
      typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('fresh');
    const shouldFetchConfig = !prehydrated || isPrivilegedRoute || isFreshRequest;

    let cancelled = false;
    (async () => {
      try {
        const [configRes, cloudWishes] = await Promise.all([
          shouldFetchConfig
            ? fetchActiveConfigFromCloud()
            : Promise.resolve({ exists: true, payload: prehydrated }),
          fetchWishesFromCloud(50),
        ]);
        if (cancelled) return;

        if (shouldFetchConfig && configRes.exists && configRes.payload) {
          const merged = deepMergeWeddingData(defaultWeddingData, configRes.payload);
          setData(merged);
          setCloudConfigExists(true);
          try {
            localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(merged));
          } catch {
            // ignore
          }
        } else if (!prehydrated && !configRes.exists) {
          setCloudConfigExists(false);
        }

        // Always reflect exact Cloud wishes list (even when 0 rows) so deleted wishes never resurrect
        setWishes(cloudWishes);
        try {
          localStorage.setItem(STORAGE_KEY_WISHES, JSON.stringify(cloudWishes));
        } catch {
          // ignore
        }
      } finally {
        if (!cancelled) setCloudLoaded(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    document.title = data.general.siteTitle;
  }, [data.general.siteTitle]);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY_DATA && e.newValue) {
        try {
          setData(deepMergeWeddingData(defaultWeddingData, JSON.parse(e.newValue)));
        } catch {
          // ignore
        }
      }
      if (e.key === STORAGE_KEY_WISHES && e.newValue) {
        try {
          setWishes(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
      if (e.key === STORAGE_KEY_MY_RSVP && e.newValue) {
        try {
          setRsvpList(JSON.parse(e.newValue));
        } catch {
          // ignore
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const persistLocalData = (nextData: WeddingData) => {
    setData(nextData);
    try {
      localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(nextData));
    } catch {
      // ignore quota error
    }
  };

  const syncLocalToCloud = async (
    pinForCloud: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!isCloudStorageConfigured()) {
      return { ok: false, error: 'Chưa cấu hình Supabase Cloud.' };
    }
    setCloudSyncMessage('Đang đồng bộ dữ liệu lên Cloud...');
    const res = await saveActiveConfigToCloud(pinForCloud, data);
    if (res.ok && res.syncedData) {
      persistLocalData(res.syncedData);
      setCloudConfigExists(true);
      setCloudSyncMessage('Đã đồng bộ lên Cloud thành công!');
      setTimeout(() => setCloudSyncMessage(null), 4000);
      return { ok: true };
    }
    setCloudSyncMessage(null);
    return { ok: false, error: res.error };
  };

  const updateData = async (
    nextData: WeddingData,
    pinForCloud?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    persistLocalData(nextData);
    if (isCloudStorageConfigured() && pinForCloud) {
      setCloudSyncMessage('Đang lưu lên Supabase Cloud...');
      const res = await saveActiveConfigToCloud(pinForCloud, nextData);
      if (res.ok && res.syncedData) {
        persistLocalData(res.syncedData);
        setCloudConfigExists(true);
        setCloudSyncMessage('Đã đồng bộ lên Cloud!');
        setTimeout(() => setCloudSyncMessage(null), 3500);
        return { ok: true };
      }
      setCloudSyncMessage(null);
      return { ok: false, error: res.error };
    }
    return { ok: true };
  };

  const resetData = async (pinForCloud?: string) => {
    persistLocalData(defaultWeddingData);
    setWishes(defaultWeddingData.guestbook.initialWishes);
    localStorage.removeItem(STORAGE_KEY_DATA);
    localStorage.removeItem(STORAGE_KEY_WISHES);
    if (isCloudStorageConfigured() && pinForCloud) {
      await saveActiveConfigToCloud(pinForCloud, defaultWeddingData);
    }
  };

  const importDataFromJson = async (
    jsonText: string,
    pinForCloud?: string
  ): Promise<{ ok: boolean; error?: string }> => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, error: 'File JSON không hợp lệ.' };
      }
      if ('submittedAt' in parsed && !('guestbook' in parsed)) {
        const custRes = await importCustomerPayload(parsed, pinForCloud);
        return { ok: custRes.ok, error: custRes.error };
      }
      const merged = deepMergeWeddingData(defaultWeddingData, parsed as Partial<WeddingData>);
      const cloudRes = await updateData(merged, pinForCloud);
      if (Array.isArray(merged.guestbook?.initialWishes)) {
        setWishes(merged.guestbook.initialWishes);
        try {
          localStorage.setItem(STORAGE_KEY_WISHES, JSON.stringify(merged.guestbook.initialWishes));
        } catch {
          // ignore
        }
      }
      if (!cloudRes.ok) {
        return { ok: false, error: cloudRes.error };
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Không thể đọc file JSON.' };
    }
  };

  const importCustomerPayload = async (
    payload: unknown,
    pinForCloud?: string
  ): Promise<{ ok: boolean; error?: string; summary?: string }> => {
    const res = mergeCustomerPayloadIntoWeddingData(data, payload);
    if (!res.ok) return { ok: false, error: res.error };
    const cloudRes = await updateData(res.data, pinForCloud);
    if (!cloudRes.ok && isCloudStorageConfigured() && pinForCloud) {
      return {
        ok: true,
        summary: `${res.summary} (Lưu ý đồng bộ Cloud: ${cloudRes.error})`,
      };
    }
    return { ok: true, summary: res.summary };
  };

  const exportDataAsJson = () => {
    const payload = {
      ...data,
      guestbook: {
        ...data.guestbook,
        initialWishes: wishes,
      },
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wedding-data.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const exportDataAsCsv = () => {
    const rows: [string, string][] = [];
    const flatten = (obj: unknown, prefix = '') => {
      if (Array.isArray(obj)) {
        rows.push([prefix, JSON.stringify(obj)]);
      } else if (obj && typeof obj === 'object') {
        Object.entries(obj as Record<string, unknown>).forEach(([k, v]) => {
          flatten(v, prefix ? `${prefix}.${k}` : k);
        });
      } else {
        rows.push([prefix, String(obj ?? '')]);
      }
    };
    flatten(data);
    const csvContent =
      '\uFEFFKey,Value\n' +
      rows.map(([k, v]) => `"${k.replace(/"/g, '""')}","${v.replace(/"/g, '""')}"`).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'wedding-data.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const addWish = (name: string, message: string) => {
    const now = new Date();
    const pad = (n: number) => String(n).padStart(2, '0');
    const timestamp = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} ${now.getDate()}/${now.getMonth() + 1}/${now.getFullYear()}`;
    const localWish: GuestbookWish = {
      id: `w_${Date.now()}`,
      name: name.trim(),
      message: message.trim(),
      timestamp,
    };
    const next = [localWish, ...wishes];
    setWishes(next);
    try {
      localStorage.setItem(STORAGE_KEY_WISHES, JSON.stringify(next));
    } catch {
      // ignore
    }

    if (isCloudStorageConfigured()) {
      insertWishToCloud(name.trim(), message.trim(), timestamp).then((saved) => {
        if (saved) {
          setWishes((curr) => [saved, ...curr.filter((w) => w.id !== localWish.id)]);
        }
      });
    }
  };

  const deleteWish = (id: string, pinForCloud?: string) => {
    const next = wishes.filter((w) => w.id !== id);
    setWishes(next);
    try {
      localStorage.setItem(STORAGE_KEY_WISHES, JSON.stringify(next));
    } catch {
      // ignore
    }
    if (isCloudStorageConfigured() && pinForCloud) {
      deleteWishFromCloud(pinForCloud, id);
    }
  };

  const clearAllWishes = async (pinForCloud?: string) => {
    const prevWishes = [...wishes];
    setWishes([]);
    try {
      localStorage.setItem(STORAGE_KEY_WISHES, JSON.stringify([]));
    } catch {
      // ignore
    }
    if (isCloudStorageConfigured() && pinForCloud) {
      await Promise.all(prevWishes.map((w) => deleteWishFromCloud(pinForCloud, w.id)));
    }
  };

  const findExistingRsvp = (name: string, guestCode?: string): RsvpRecord | undefined => {
    const key = buildRsvpGuestKey(name, guestCode);
    const byKey = rsvpList.find((r) => r.guestKey === key);
    if (byKey) return byKey;
    if (guestCode) {
      const codeKey = `code:${guestCode.trim().toLowerCase()}`;
      const byCode = rsvpList.find((r) => r.guestKey === codeKey);
      if (byCode) return byCode;
    }
    const nameKey = buildRsvpGuestKey(name);
    return rsvpList.find((r) => buildRsvpGuestKey(r.name) === nameKey);
  };

  const syncGuestRsvpFromCloud = async (
    name: string,
    guestCode?: string
  ): Promise<RsvpRecord | undefined> => {
    const existingLocal = findExistingRsvp(name, guestCode);
    if (!isCloudStorageConfigured()) return existingLocal;
    if (!name.trim() && !guestCode?.trim()) return existingLocal;

    const guestKey = buildRsvpGuestKey(name, guestCode);
    const cloudRow = await lookupMyRsvpFromCloud(guestKey, guestCode);
    if (!cloudRow) return existingLocal;

    setRsvpList((prev) => {
      const filtered = prev.filter((r) => r.guestKey !== cloudRow.guestKey && r.id !== cloudRow.id);
      const next = [cloudRow, ...filtered];
      try {
        localStorage.setItem(STORAGE_KEY_MY_RSVP, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    return cloudRow;
  };

  const addRsvp = async (record: {
    name: string;
    guestCode?: string;
    attending: boolean;
    guestCount: number;
    side: 'groom' | 'bride' | 'both';
    note: string;
  }): Promise<{ updatedExisting: boolean }> => {
    const guestKey = buildRsvpGuestKey(record.name, record.guestCode);
    const existing = findExistingRsvp(record.name, record.guestCode);
    const targetKey = existing?.guestKey || guestKey;

    const optimisticRecord: RsvpRecord = {
      id: existing?.id || `rsvp_${Date.now()}`,
      guestKey: targetKey,
      guestCode: record.guestCode,
      name: record.name.trim(),
      attending: record.attending,
      guestCount: record.attending ? record.guestCount : 0,
      side: record.side,
      note: record.note.trim(),
      createdAt: new Date().toLocaleString('vi-VN'),
    };

    setRsvpList((prev) => {
      const filtered = prev.filter((r) => r.guestKey !== targetKey && r.id !== optimisticRecord.id);
      const next = [optimisticRecord, ...filtered];
      try {
        localStorage.setItem(STORAGE_KEY_MY_RSVP, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });

    if (isCloudStorageConfigured()) {
      const cloudRow = await upsertRsvpToCloud({
        guestKey: targetKey,
        guestCode: record.guestCode,
        name: record.name.trim(),
        attending: record.attending,
        guestCount: record.attending ? record.guestCount : 0,
        side: record.side,
        note: record.note.trim(),
      });
      if (cloudRow) {
        setRsvpList((prev) => {
          const filtered = prev.filter((r) => r.guestKey !== cloudRow.guestKey);
          const next = [cloudRow, ...filtered];
          try {
            localStorage.setItem(STORAGE_KEY_MY_RSVP, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
      }
    }

    return { updatedExisting: Boolean(existing) };
  };

  const deleteRsvp = (id: string, pinForCloud?: string) => {
    const next = rsvpList.filter((r) => r.id !== id);
    setRsvpList(next);
    try {
      const savedMy = localStorage.getItem(STORAGE_KEY_MY_RSVP);
      if (savedMy) {
        const parsedMy = JSON.parse(savedMy) as RsvpRecord[];
        localStorage.setItem(
          STORAGE_KEY_MY_RSVP,
          JSON.stringify(parsedMy.filter((r) => r.id !== id))
        );
      }
    } catch {
      // ignore
    }
    if (isCloudStorageConfigured() && pinForCloud) {
      deleteRsvpFromCloud(pinForCloud, id);
    }
  };

  return (
    <WeddingDataContext.Provider
      value={{
        data,
        wishes,
        rsvpList,
        cloudLoaded,
        cloudConfigExists,
        cloudSyncMessage,
        updateData,
        syncLocalToCloud,
        resetData,
        importDataFromJson,
        importCustomerPayload,
        exportDataAsJson,
        exportDataAsCsv,
        addWish,
        deleteWish,
        clearAllWishes,
        findExistingRsvp,
        syncGuestRsvpFromCloud,
        addRsvp,
        deleteRsvp,
        refreshRsvpAndWishes,
      }}
    >
      {children}
    </WeddingDataContext.Provider>
  );
};

export function useWeddingData(): WeddingDataContextValue {
  const ctx = useContext(WeddingDataContext);
  if (!ctx) throw new Error('useWeddingData must be used inside WeddingDataProvider');
  return ctx;
}
