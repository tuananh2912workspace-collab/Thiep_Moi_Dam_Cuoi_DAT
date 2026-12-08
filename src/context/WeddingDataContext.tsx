import React, { createContext, useContext, useEffect, useState } from 'react';
import defaultDataJson from '../data/wedding-data.json';
import { mergeCustomerPayloadIntoWeddingData } from '../lib/importExportCodec';
import { GuestbookWish, RsvpRecord, WeddingData } from '../types/wedding';

const STORAGE_KEY_DATA = 'thiep_cuoi_master_data_v1';
const STORAGE_KEY_WISHES = 'thiep_cuoi_guestbook_wishes_v1';
const STORAGE_KEY_RSVP = 'thiep_cuoi_rsvp_records_v1';

export const defaultWeddingData = defaultDataJson as WeddingData;

interface WeddingDataContextValue {
  data: WeddingData;
  wishes: GuestbookWish[];
  rsvpList: RsvpRecord[];
  updateData: (nextData: WeddingData) => void;
  resetData: () => void;
  importDataFromJson: (jsonText: string) => { ok: boolean; error?: string };
  importCustomerPayload: (payload: unknown) => { ok: boolean; error?: string; summary?: string };
  exportDataAsJson: () => void;
  exportDataAsCsv: () => void;
  addWish: (name: string, message: string) => void;
  deleteWish: (id: string) => void;
  addRsvp: (record: Omit<RsvpRecord, 'id' | 'createdAt'>) => void;
  deleteRsvp: (id: string) => void;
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
  const [data, setData] = useState<WeddingData>(() => {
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
      const saved = localStorage.getItem(STORAGE_KEY_RSVP);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return [];
  });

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
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const updateData = (nextData: WeddingData) => {
    setData(nextData);
    localStorage.setItem(STORAGE_KEY_DATA, JSON.stringify(nextData));
  };

  const resetData = () => {
    setData(defaultWeddingData);
    localStorage.removeItem(STORAGE_KEY_DATA);
    setWishes(defaultWeddingData.guestbook.initialWishes);
    localStorage.removeItem(STORAGE_KEY_WISHES);
  };

  const importDataFromJson = (jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, error: 'File JSON không hợp lệ.' };
      }
      const merged = deepMergeWeddingData(defaultWeddingData, parsed as Partial<WeddingData>);
      updateData(merged);
      if (Array.isArray(merged.guestbook?.initialWishes)) {
        setWishes(merged.guestbook.initialWishes);
        localStorage.setItem(STORAGE_KEY_WISHES, JSON.stringify(merged.guestbook.initialWishes));
      }
      return { ok: true };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Không thể đọc file JSON.' };
    }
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
    const next: GuestbookWish[] = [
      { id: `w_${Date.now()}`, name: name.trim(), message: message.trim(), timestamp },
      ...wishes,
    ];
    setWishes(next);
    localStorage.setItem(STORAGE_KEY_WISHES, JSON.stringify(next));
  };

  const deleteWish = (id: string) => {
    const next = wishes.filter((w) => w.id !== id);
    setWishes(next);
    localStorage.setItem(STORAGE_KEY_WISHES, JSON.stringify(next));
  };

  const addRsvp = (record: Omit<RsvpRecord, 'id' | 'createdAt'>) => {
    const next: RsvpRecord[] = [
      {
        ...record,
        id: `rsvp_${Date.now()}`,
        createdAt: new Date().toLocaleString('vi-VN'),
      },
      ...rsvpList,
    ];
    setRsvpList(next);
    localStorage.setItem(STORAGE_KEY_RSVP, JSON.stringify(next));
  };

  const deleteRsvp = (id: string) => {
    const next = rsvpList.filter((r) => r.id !== id);
    setRsvpList(next);
    localStorage.setItem(STORAGE_KEY_RSVP, JSON.stringify(next));
  };

  const importCustomerPayload = (
    payload: unknown
  ): { ok: boolean; error?: string; summary?: string } => {
    const res = mergeCustomerPayloadIntoWeddingData(data, payload);
    if (!res.ok) return { ok: false, error: res.error };
    updateData(res.data);
    return { ok: true, summary: res.summary };
  };

  return (
    <WeddingDataContext.Provider
      value={{
        data,
        wishes,
        rsvpList,
        updateData,
        resetData,
        importDataFromJson,
        importCustomerPayload,
        exportDataAsJson,
        exportDataAsCsv,
        addWish,
        deleteWish,
        addRsvp,
        deleteRsvp,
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
