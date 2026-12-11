import { dataUrlToBlob } from './imageUtils';
import {
  CustomerSubmissionPayload,
  decodeSubmissionFromUrlToken,
  encodeSubmissionToUrlToken,
  stripLocalDataUrlsForUrlEncoding,
} from './importExportCodec';
import { GuestbookWish, RsvpRecord, WeddingData } from '../types/wedding';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/$/, '') || '';
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || '';

export const LOCAL_DRAFT_PREFIX = 'thiep_cuoi_draft_submission_';
const MAX_SAFE_URL_TOKEN_LENGTH = 6500;

export function isCloudStorageConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

function generateId(len = 8): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const arr = new Uint8Array(len);
  crypto.getRandomValues(arr);
  return Array.from(arr, (n) => chars[n % chars.length]).join('');
}

function buildSupabaseHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const headers: Record<string, string> = {
    apikey: SUPABASE_ANON_KEY,
    ...extra,
  };
  // Legacy JWT anon keys (eyJ...) also use Authorization: Bearer;
  // new sb_publishable_... keys are not JWTs and must not be sent as Bearer tokens.
  if (SUPABASE_ANON_KEY.startsWith('eyJ')) {
    headers.Authorization = `Bearer ${SUPABASE_ANON_KEY}`;
  }
  return headers;
}

async function uploadDataUrlToSupabaseStorage(
  submissionId: string,
  fileName: string,
  dataUrl: string
): Promise<string> {
  const blob = dataUrlToBlob(dataUrl);
  const path = `${submissionId}/${fileName}`;
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/wedding-photos/${path}`, {
    method: 'POST',
    headers: buildSupabaseHeaders({
      'Content-Type': blob.type || 'image/webp',
      'cache-control': 'max-age=31536000',
      'x-upsert': 'true',
    }),
    body: blob,
  });

  if (!res.ok) {
    throw new Error(`Upload ảnh lên Cloud thất bại (${res.status})`);
  }

  return `${SUPABASE_URL}/storage/v1/object/public/wedding-photos/${path}`;
}

export interface SubmitResult {
  mode: 'cloud' | 'url' | 'local-draft';
  importUrl: string;
  draftPreviewUrl: string;
  draftId: string;
  fallbackTextOnlyUrl?: string;
  cloudError?: string;
  strippedLocalImagesCount?: number;
}

export function saveDraftLocally(payload: CustomerSubmissionPayload, existingId?: string): string {
  const draftId = existingId || generateId(8);
  try {
    localStorage.setItem(`${LOCAL_DRAFT_PREFIX}${draftId}`, JSON.stringify(payload));
  } catch {
    // Ignore QuotaExceededError when uploaded photos exceed browser 5MB localStorage limit
  }
  return draftId;
}

export function loadDraftLocally(draftId: string): CustomerSubmissionPayload | null {
  try {
    const raw = localStorage.getItem(`${LOCAL_DRAFT_PREFIX}${draftId}`);
    if (!raw) return null;
    return JSON.parse(raw) as CustomerSubmissionPayload;
  } catch {
    return null;
  }
}

export async function submitCustomerSubmission(
  payload: CustomerSubmissionPayload,
  fallbackBase: WeddingData,
  existingDraftId?: string
): Promise<SubmitResult> {
  const origin = window.location.origin;
  const draftId = saveDraftLocally(payload, existingDraftId);
  const draftPreviewUrl = `${origin}/?previewDraft=${draftId}`;

  // 1. Try Cloud Mode (Supabase) if configured
  if (isCloudStorageConfigured()) {
    try {
      const submissionId = generateId(10);
      const secretToken = generateId(16);
      const cloudPayload: CustomerSubmissionPayload = JSON.parse(JSON.stringify(payload));

      if (cloudPayload.couple.heroPhotoUrl.startsWith('data:')) {
        cloudPayload.couple.heroPhotoUrl = await uploadDataUrlToSupabaseStorage(
          submissionId,
          'hero.webp',
          cloudPayload.couple.heroPhotoUrl
        );
      }

      for (let i = 0; i < cloudPayload.album.photos.length; i++) {
        const photo = cloudPayload.album.photos[i];
        if (photo.url.startsWith('data:')) {
          photo.url = await uploadDataUrlToSupabaseStorage(
            submissionId,
            `album-${i + 1}.webp`,
            photo.url
          );
        }
      }

      if (cloudPayload.gifts.groom.customQrUrl?.startsWith('data:')) {
        cloudPayload.gifts.groom.customQrUrl = await uploadDataUrlToSupabaseStorage(
          submissionId,
          'qr-groom.webp',
          cloudPayload.gifts.groom.customQrUrl
        );
      }

      if (cloudPayload.gifts.bride.customQrUrl?.startsWith('data:')) {
        cloudPayload.gifts.bride.customQrUrl = await uploadDataUrlToSupabaseStorage(
          submissionId,
          'qr-bride.webp',
          cloudPayload.gifts.bride.customQrUrl
        );
      }

      const res = await fetch(`${SUPABASE_URL}/rest/v1/wedding_submissions`, {
        method: 'POST',
        headers: buildSupabaseHeaders({
          'Content-Type': 'application/json',
          Prefer: 'return=minimal',
        }),
        body: JSON.stringify({
          id: submissionId,
          secret_token: secretToken,
          payload: cloudPayload,
        }),
      });

      if (!res.ok) {
        throw new Error(`Lưu hồ sơ lên Cloud thất bại (${res.status})`);
      }

      return {
        mode: 'cloud',
        importUrl: `${origin}/admin?importId=${submissionId}&token=${secretToken}`,
        draftPreviewUrl,
        draftId,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi kết nối Cloud';
      // Fall through to hybrid URL/local fallback while reporting cloudError
      const { cleaned, strippedCount } = stripLocalDataUrlsForUrlEncoding(payload, fallbackBase);
      const token = encodeSubmissionToUrlToken(cleaned);
      return {
        mode: 'local-draft',
        importUrl: `${origin}/admin?draftId=${draftId}`,
        fallbackTextOnlyUrl: `${origin}/admin?import=${token}`,
        draftPreviewUrl,
        draftId,
        cloudError: msg,
        strippedLocalImagesCount: strippedCount,
      };
    }
  }

  // 2. Hybrid Offline / Static Mode (No Supabase configured yet)
  const fullToken = encodeSubmissionToUrlToken(payload);
  if (fullToken.length <= MAX_SAFE_URL_TOKEN_LENGTH) {
    return {
      mode: 'url',
      importUrl: `${origin}/admin?import=${fullToken}`,
      draftPreviewUrl,
      draftId,
    };
  }

  // Local uploaded photos make URL too long -> use draftId (same-origin) + text-only URL fallback
  const { cleaned, strippedCount } = stripLocalDataUrlsForUrlEncoding(payload, fallbackBase);
  const textOnlyToken = encodeSubmissionToUrlToken(cleaned);

  return {
    mode: 'local-draft',
    importUrl: `${origin}/admin?draftId=${draftId}`,
    fallbackTextOnlyUrl: `${origin}/admin?import=${textOnlyToken}`,
    draftPreviewUrl,
    draftId,
    strippedLocalImagesCount: strippedCount,
  };
}

export async function resolveAdminImportPayload(params: {
  importId?: string | null;
  token?: string | null;
  draftId?: string | null;
  importToken?: string | null;
}): Promise<{ ok: true; payload: CustomerSubmissionPayload; sourceLabel: string } | { ok: false; error: string }> {
  // 1. Cloud Submission (?importId=...&token=...)
  if (params.importId) {
    if (!isCloudStorageConfigured()) {
      return {
        ok: false,
        error: 'Link yêu cầu kết nối Supabase Cloud nhưng môi trường hiện tại chưa cấu hình VITE_SUPABASE_URL.',
      };
    }
    if (!params.token) {
      return { ok: false, error: 'Link thiếu mã bảo mật (token) để truy xuất hồ sơ.' };
    }
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_wedding_submission`, {
        method: 'POST',
        headers: buildSupabaseHeaders({
          'Content-Type': 'application/json',
        }),
        body: JSON.stringify({
          p_id: params.importId,
          p_token: params.token,
        }),
      });

      if (!res.ok) {
        return { ok: false, error: `Không thể tải hồ sơ từ Cloud (HTTP ${res.status}).` };
      }
      const data = await res.json();
      if (!data) {
        return { ok: false, error: 'Hồ sơ không tồn tại hoặc mã token không hợp lệ.' };
      }
      return { ok: true, payload: data as CustomerSubmissionPayload, sourceLabel: 'Cloud Supabase' };
    } catch {
      return { ok: false, error: 'Lỗi mạng khi tải dữ liệu từ Supabase Cloud.' };
    }
  }

  // 2. Local Draft (?draftId=...)
  if (params.draftId) {
    const local = loadDraftLocally(params.draftId);
    if (!local) {
      return {
        ok: false,
        error: 'Không tìm thấy bản nháp trên trình duyệt này (hoặc bản nháp đã hết hạn/ở thiết bị khác).',
      };
    }
    return { ok: true, payload: local, sourceLabel: 'Bản nháp trình duyệt' };
  }

  // 3. Compressed URL Token (?import=...)
  if (params.importToken) {
    const decoded = decodeSubmissionFromUrlToken(params.importToken);
    if (!decoded.ok) return decoded;
    return { ok: true, payload: decoded.payload, sourceLabel: 'Link dữ liệu nén' };
  }

  return { ok: false, error: 'Không có tham số import hợp lệ.' };
}

// ============================================================
// CLOUD SYNC FOR LIVE MASTER DATA, RSVP & WISHES
// ============================================================

export async function fetchActiveConfigFromCloud(): Promise<{
  exists: boolean;
  payload?: Partial<WeddingData>;
  error?: string;
}> {
  if (!isCloudStorageConfigured()) return { exists: false };
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/wedding_config?id=eq.active&select=payload,updated_at`,
      {
        headers: buildSupabaseHeaders({ Accept: 'application/json' }),
        cache: 'no-store',
      }
    );
    if (!res.ok) return { exists: false, error: `HTTP ${res.status}` };
    const rows = (await res.json()) as { payload?: Partial<WeddingData> }[];
    if (!Array.isArray(rows) || rows.length === 0 || !rows[0]?.payload) {
      return { exists: false };
    }
    return { exists: true, payload: rows[0].payload };
  } catch {
    return { exists: false, error: 'Network error' };
  }
}

export async function saveActiveConfigToCloud(
  pin: string,
  weddingData: WeddingData
): Promise<{ ok: boolean; error?: string; syncedData?: WeddingData }> {
  if (!isCloudStorageConfigured()) {
    return { ok: false, error: 'Chưa cấu hình Supabase Cloud.' };
  }

  try {
    const cleanData: WeddingData = JSON.parse(JSON.stringify(weddingData));
    const folder = `active-${Date.now()}`;

    // Upload any remaining base64 images to Storage so wedding_config JSON stays lightweight
    if (cleanData.couple.heroPhotoUrl.startsWith('data:')) {
      cleanData.couple.heroPhotoUrl = await uploadDataUrlToSupabaseStorage(
        folder,
        'hero.webp',
        cleanData.couple.heroPhotoUrl
      );
    }
    for (let i = 0; i < cleanData.album.photos.length; i++) {
      const p = cleanData.album.photos[i];
      if (p.url.startsWith('data:')) {
        p.url = await uploadDataUrlToSupabaseStorage(folder, `album-${i + 1}.webp`, p.url);
      }
    }
    if (cleanData.gifts.groom.customQrUrl?.startsWith('data:')) {
      cleanData.gifts.groom.customQrUrl = await uploadDataUrlToSupabaseStorage(
        folder,
        'qr-groom.webp',
        cleanData.gifts.groom.customQrUrl
      );
    }
    if (cleanData.gifts.bride.customQrUrl?.startsWith('data:')) {
      cleanData.gifts.bride.customQrUrl = await uploadDataUrlToSupabaseStorage(
        folder,
        'qr-bride.webp',
        cleanData.gifts.bride.customQrUrl
      );
    }

    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/save_wedding_config`, {
      method: 'POST',
      headers: buildSupabaseHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ p_pin: pin, p_payload: cleanData }),
    });

    if (!res.ok) {
      return { ok: false, error: `Lưu lên Cloud thất bại (HTTP ${res.status}).` };
    }

    const result = (await res.json()) as { ok?: boolean; error?: string };
    if (!result?.ok) {
      return { ok: false, error: result?.error || 'Không thể lưu cấu hình lên Cloud.' };
    }

    return { ok: true, syncedData: cleanData };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Lỗi kết nối khi lưu lên Cloud.',
    };
  }
}

interface RawCloudRsvpRow {
  id: string;
  guest_key: string;
  guest_code?: string;
  name: string;
  attending: boolean;
  guest_count: number;
  side: 'groom' | 'bride' | 'both';
  note?: string;
  updated_at: string;
}

function mapCloudRsvpRow(r: RawCloudRsvpRow): RsvpRecord {
  return {
    id: r.id,
    guestKey: r.guest_key,
    guestCode: r.guest_code || undefined,
    name: r.name,
    attending: r.attending,
    guestCount: r.guest_count,
    side: r.side,
    note: r.note || '',
    createdAt: new Date(r.updated_at).toLocaleString('vi-VN'),
  };
}

export async function fetchRsvpListFromCloud(): Promise<RsvpRecord[]> {
  if (!isCloudStorageConfigured()) return [];
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/rsvp_responses?select=id,guest_key,guest_code,name,attending,guest_count,side,note,updated_at&order=updated_at.desc`,
      {
        headers: buildSupabaseHeaders({ Accept: 'application/json' }),
        cache: 'no-store',
      }
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as RawCloudRsvpRow[];
    return Array.isArray(rows) ? rows.map(mapCloudRsvpRow) : [];
  } catch {
    return [];
  }
}

export async function fetchAdminRsvpListFromCloud(pin: string): Promise<RsvpRecord[]> {
  if (!isCloudStorageConfigured() || !pin.trim()) return [];
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_rsvp_responses_admin`, {
      method: 'POST',
      headers: buildSupabaseHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ p_pin: pin }),
    });

    if (res.status === 404) {
      // Backwards compatibility before supabase_setup.sql migration is run
      return await fetchRsvpListFromCloud();
    }
    if (!res.ok) return [];

    const data = (await res.json()) as { ok?: boolean; rows?: RawCloudRsvpRow[] };
    if (!data?.ok || !Array.isArray(data.rows)) return [];
    return data.rows.map(mapCloudRsvpRow);
  } catch {
    return [];
  }
}

export async function lookupMyRsvpFromCloud(
  guestKey: string,
  guestCode?: string
): Promise<RsvpRecord | null> {
  if (!isCloudStorageConfigured()) return null;
  const normalizedKey = guestKey.trim().toLowerCase();
  const normalizedCode = (guestCode || '').trim().toLowerCase();
  if (!normalizedKey && !normalizedCode) return null;

  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/lookup_my_rsvp`, {
      method: 'POST',
      headers: buildSupabaseHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        p_guest_key: normalizedKey,
        p_guest_code: normalizedCode,
      }),
    });

    if (res.status === 404) {
      // Fallback before SQL migration: strictly scoped single-row query
      const orParts: string[] = [];
      if (normalizedKey) orParts.push(`guest_key.eq.${normalizedKey}`);
      if (normalizedCode) orParts.push(`guest_code.eq.${normalizedCode}`);
      if (orParts.length === 0) return null;
      const legacyRes = await fetch(
        `${SUPABASE_URL}/rest/v1/rsvp_responses?or=(${encodeURIComponent(
          orParts.join(',')
        )})&order=updated_at.desc&limit=1`,
        {
          headers: buildSupabaseHeaders({ Accept: 'application/json' }),
          cache: 'no-store',
        }
      );
      if (!legacyRes.ok) return null;
      const rows = (await legacyRes.json()) as RawCloudRsvpRow[];
      return rows[0] ? mapCloudRsvpRow(rows[0]) : null;
    }

    if (!res.ok) return null;
    const data = (await res.json()) as RawCloudRsvpRow[] | RawCloudRsvpRow | null;
    if (Array.isArray(data)) {
      return data[0] ? mapCloudRsvpRow(data[0]) : null;
    }
    return data && data.id ? mapCloudRsvpRow(data) : null;
  } catch {
    return null;
  }
}

export async function upsertRsvpToCloud(
  record: Omit<RsvpRecord, 'id' | 'createdAt'>
): Promise<RsvpRecord | null> {
  if (!isCloudStorageConfigured()) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/upsert_rsvp_response`, {
      method: 'POST',
      headers: buildSupabaseHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        p_guest_key: record.guestKey,
        p_guest_code: record.guestCode || '',
        p_name: record.name,
        p_attending: record.attending,
        p_guest_count: record.guestCount,
        p_side: record.side,
        p_note: record.note || '',
      }),
    });
    if (!res.ok) return null;
    const r = (await res.json()) as {
      id: string;
      guest_key: string;
      guest_code?: string;
      name: string;
      attending: boolean;
      guest_count: number;
      side: 'groom' | 'bride' | 'both';
      note?: string;
      updated_at: string;
    };
    return {
      id: r.id,
      guestKey: r.guest_key,
      guestCode: r.guest_code || undefined,
      name: r.name,
      attending: r.attending,
      guestCount: r.guest_count,
      side: r.side,
      note: r.note || '',
      createdAt: new Date(r.updated_at).toLocaleString('vi-VN'),
    };
  } catch {
    return null;
  }
}

export async function deleteRsvpFromCloud(pin: string, id: string): Promise<boolean> {
  if (!isCloudStorageConfigured()) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/delete_rsvp_response`, {
      method: 'POST',
      headers: buildSupabaseHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ p_pin: pin, p_id: id }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function fetchWishesFromCloud(limit = 50): Promise<GuestbookWish[]> {
  if (!isCloudStorageConfigured()) return [];
  try {
    const res = await fetch(
      `${SUPABASE_URL}/rest/v1/guestbook_wishes?select=id,name,message,timestamp_label&order=created_at.desc&limit=${limit}`,
      {
        headers: buildSupabaseHeaders({ Accept: 'application/json' }),
        cache: 'no-store',
      }
    );
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{
      id: string;
      name: string;
      message: string;
      timestamp_label: string;
    }>;
    return rows.map((w) => ({
      id: w.id,
      name: w.name,
      message: w.message,
      timestamp: w.timestamp_label,
    }));
  } catch {
    return [];
  }
}

export async function insertWishToCloud(
  name: string,
  message: string,
  timestampLabel: string
): Promise<GuestbookWish | null> {
  if (!isCloudStorageConfigured()) return null;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/guestbook_wishes`, {
      method: 'POST',
      headers: buildSupabaseHeaders({
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      }),
      body: JSON.stringify({ name, message, timestamp_label: timestampLabel }),
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as Array<{
      id: string;
      name: string;
      message: string;
      timestamp_label: string;
    }>;
    if (!rows[0]) return null;
    return {
      id: rows[0].id,
      name: rows[0].name,
      message: rows[0].message,
      timestamp: rows[0].timestamp_label,
    };
  } catch {
    return null;
  }
}

export async function deleteWishFromCloud(pin: string, id: string): Promise<boolean> {
  if (!isCloudStorageConfigured()) return false;
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/delete_guestbook_wish`, {
      method: 'POST',
      headers: buildSupabaseHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({ p_pin: pin, p_id: id }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
