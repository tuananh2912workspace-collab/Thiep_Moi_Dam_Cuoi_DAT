import { dataUrlToBlob } from './imageUtils';
import {
  CustomerSubmissionPayload,
  decodeSubmissionFromUrlToken,
  encodeSubmissionToUrlToken,
  stripLocalDataUrlsForUrlEncoding,
} from './importExportCodec';
import { WeddingData } from '../types/wedding';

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
