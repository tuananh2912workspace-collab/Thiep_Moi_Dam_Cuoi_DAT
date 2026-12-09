import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  Heart,
  ImagePlus,
  Link2,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { useWeddingData } from '../context/WeddingDataContext';
import {
  isCloudStorageConfigured,
  loadDraftLocally,
  saveDraftLocally,
  submitCustomerSubmission,
  SubmitResult,
} from '../lib/cloudSubmissionService';
import { compressImageToWebpDataUrl } from '../lib/imageUtils';
import { GuestListManager } from '../components/GuestListManager';
import {
  CustomerSubmissionPayload,
  extractCustomerPayload,
} from '../lib/importExportCodec';
import { AlbumPhoto } from '../types/wedding';

const POPULAR_BANKS = [
  { id: 'VCB', name: 'Vietcombank' },
  { id: 'TCB', name: 'Techcombank' },
  { id: 'MB', name: 'MB Bank' },
  { id: 'BIDV', name: 'BIDV' },
  { id: 'ICB', name: 'VietinBank' },
  { id: 'ACB', name: 'ACB' },
  { id: 'TPB', name: 'TPBank' },
  { id: 'VPB', name: 'VPBank' },
  { id: 'STB', name: 'Sacombank' },
];

const STEPS = [
  { id: 1, title: 'Cặp đôi & Gia đình' },
  { id: 2, title: 'Thời gian & Địa điểm' },
  { id: 3, title: 'Ảnh cưới & Nhạc' },
  { id: 4, title: 'Danh sách Khách mời' },
  { id: 5, title: 'Mừng cưới & Gửi link' },
] as const;

const inputClass =
  'w-full rounded-xl border border-[#7c6a60]/30 bg-white px-3.5 py-2.5 text-sm text-[#4a3d36] placeholder-[#918077]/60 focus:border-[#7c6a60] focus:outline-none focus:ring-2 focus:ring-[#7c6a60]/15';

const Label: React.FC<{ children: React.ReactNode; required?: boolean }> = ({
  children,
  required,
}) => (
  <label className="block text-xs font-semibold uppercase tracking-wider text-[#7c6a60] mb-1.5">
    {children} {required && <span className="text-rose-600">*</span>}
  </label>
);

export const CustomerIntakePage: React.FC = () => {
  const { data, cloudLoaded } = useWeddingData();
  const [searchParams] = useSearchParams();
  const initialDraftId = searchParams.get('draftId') || undefined;

  const [step, setStep] = useState<number>(1);
  const [draftId, setDraftId] = useState<string | undefined>(initialDraftId);
  const [hasUserEdited, setHasUserEdited] = useState(false);
  const [form, setRawForm] = useState<CustomerSubmissionPayload>(() => {
    if (initialDraftId) {
      const existing = loadDraftLocally(initialDraftId);
      if (existing) return existing;
    }
    return extractCustomerPayload(data);
  });

  const setForm: React.Dispatch<React.SetStateAction<CustomerSubmissionPayload>> = (updater) => {
    setHasUserEdited(true);
    setRawForm(updater);
  };

  useEffect(() => {
    if (cloudLoaded && !initialDraftId && !hasUserEdited) {
      setRawForm(extractCustomerPayload(data));
    }
  }, [cloudLoaded, data, initialDraftId, hasUserEdited]);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<SubmitResult | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  useEffect(() => {
    document.title = 'Phiếu Nhập Thông Tin Thiệp Cưới';
  }, []);

  const validateAll = (): { valid: boolean; firstErrorStep: number; errs: Record<string, string> } => {
    const errs: Record<string, string> = {};
    let firstStep = 1;

    if (!form.couple.groomShortName.trim()) {
      errs.groomShortName = 'Vui lòng nhập tên gọi ngắn Chú Rể.';
      firstStep = 1;
    }
    if (!form.couple.brideShortName.trim()) {
      errs.brideShortName = 'Vui lòng nhập tên gọi ngắn Cô Dâu.';
      firstStep = 1;
    }
    if (!form.couple.groomFullName.trim()) {
      errs.groomFullName = 'Vui lòng nhập họ tên đầy đủ Chú Rể.';
      firstStep = 1;
    }
    if (!form.couple.brideFullName.trim()) {
      errs.brideFullName = 'Vui lòng nhập họ tên đầy đủ Cô Dâu.';
      firstStep = 1;
    }

    if (!form.events.groomParty.address.trim() || !form.locations.groom.address.trim()) {
      errs.groomAddress = 'Vui lòng nhập địa chỉ tổ chức Nhà Trai.';
      if (Object.keys(errs).length === 1) firstStep = 2;
    }
    if (!form.events.brideParty.address.trim() || !form.locations.bride.address.trim()) {
      errs.brideAddress = 'Vui lòng nhập địa chỉ tổ chức Nhà Gái.';
      if (Object.keys(errs).length === 1) firstStep = 2;
    }

    return { valid: Object.keys(errs).length === 0, firstErrorStep: firstStep, errs };
  };

  const handlePreviewDraft = () => {
    const savedId = saveDraftLocally(form, draftId);
    setDraftId(savedId);
    window.open(`/?previewDraft=${savedId}`, '_blank', 'noopener,noreferrer');
  };

  const handleSubmit = async () => {
    const check = validateAll();
    if (!check.valid) {
      setErrors(check.errs);
      setStep(check.firstErrorStep);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      const result = await submitCustomerSubmission(form, data, draftId);
      setDraftId(result.draftId);
      setSubmitResult(result);
    } catch (err) {
      setErrors({
        submit:
          err instanceof Error
            ? `Có lỗi khi tạo link: ${err.message}`
            : 'Có lỗi xảy ra khi tạo link, vui lòng thử lại.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const downloadBackupJson = () => {
    const blob = new Blob([JSON.stringify(form, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ho-so-thiep-${form.couple.groomShortName}-${form.couple.brideShortName}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const cloudActive = isCloudStorageConfigured();

  return (
    <div
      className="min-h-screen py-8 px-4 text-[#4a3d36]"
      style={{ background: 'linear-gradient(to bottom right, #fff7f3, #f6eadd)' }}
    >
      <div className="mx-auto max-w-3xl">
        {/* Header */}
        <header className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#7c6a60] text-white shadow">
            <Heart className="h-5 w-5" />
          </div>
          <h1 className="font-eb text-3xl md:text-4xl font-bold text-[#7c6a60]">
            Thông Tin Làm Thiệp Cưới
          </h1>
          <p className="mt-1.5 text-sm text-[#918077]">
            Điền thông tin cặp đôi, địa điểm và hình ảnh — xem trước bản nháp ngay và gửi link cho Admin.
          </p>
        </header>

        {/* Result Screen after Submission */}
        {submitResult ? (
          <div className="rounded-2xl border border-[#7c6a60]/25 bg-white p-6 md:p-8 shadow-xl space-y-5">
            <div className="flex items-center gap-3 text-emerald-700">
              <CheckCircle2 className="h-8 w-8 shrink-0" />
              <div>
                <h2 className="font-eb text-2xl font-bold">Đã tạo Link Hồ Sơ thành công!</h2>
                <p className="text-xs text-[#918077]">
                  Hãy sao chép đường link dưới đây và gửi qua Zalo cho người thiết kế thiệp để tự động nạp vào hệ thống.
                </p>
              </div>
            </div>

            {submitResult.mode === 'cloud' && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-800 flex items-start gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Toàn bộ chữ và ảnh đã được nén &amp; lưu bảo mật trên Cloud kèm mã token riêng. Bạn chỉ cần gửi link ngắn bên dưới.
                </span>
              </div>
            )}

            {submitResult.mode === 'url' && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-800 flex items-start gap-2">
                <Link2 className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Toàn bộ thông tin đã được đóng gói gọn trong đường link. Bạn có thể gửi trực tiếp link này qua Zalo!
                </span>
              </div>
            )}

            {submitResult.mode === 'local-draft' && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 space-y-2">
                <div className="flex items-start gap-2 font-semibold">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    Lưu ý (Chế độ Offline chưa kết nối Cloud): Bạn có {submitResult.strippedLocalImagesCount || 1} ảnh tải từ máy tính/điện thoại.
                  </span>
                </div>
                <p className="leading-relaxed">
                  {submitResult.cloudError
                    ? `Lỗi kết nối Cloud: ${submitResult.cloudError}. `
                    : ''}
                  Vì chưa cấu hình Supabase Cloud nên ảnh tải từ thiết bị không thể nhét trực tiếp vào URL gửi qua Zalo.
                  Link hồ sơ <code>?draftId=...</code> hoạt động đầy đủ ảnh trên cùng trình duyệt này; nếu gửi qua máy khác bạn có thể dùng <strong>Link chỉ chứa chữ</strong> bên dưới (và gửi ảnh qua Zalo) hoặc tải file sao lưu JSON.
                </p>
              </div>
            )}

            {/* Primary Import Link Box */}
            <div className="space-y-2">
              <Label>Link gửi lại cho Admin (Import tự động)</Label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  readOnly
                  value={submitResult.importUrl}
                  className={`${inputClass} font-mono text-xs bg-[#fff7f3]`}
                  onClick={(e) => (e.target as HTMLInputElement).select()}
                />
                <button
                  type="button"
                  onClick={() => copyText(submitResult.importUrl, 'main')}
                  className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#7c6a60] px-5 py-2.5 text-sm font-semibold text-white shadow hover:bg-[#695950]"
                >
                  {copiedKey === 'main' ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                  {copiedKey === 'main' ? 'Đã sao chép!' : 'Copy Link'}
                </button>
              </div>
            </div>

            {submitResult.fallbackTextOnlyUrl && (
              <div className="space-y-2 pt-2 border-t border-stone-100">
                <Label>Link dự phòng chỉ chứa thông tin chữ (gửi được qua mọi máy)</Label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    readOnly
                    value={submitResult.fallbackTextOnlyUrl}
                    className={`${inputClass} font-mono text-xs bg-stone-50`}
                    onClick={(e) => (e.target as HTMLInputElement).select()}
                  />
                  <button
                    type="button"
                    onClick={() => copyText(submitResult.fallbackTextOnlyUrl!, 'fallback')}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#7c6a60]/35 px-4 py-2 text-xs font-medium text-[#7c6a60] hover:bg-[#f6eadd]"
                  >
                    {copiedKey === 'fallback' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    {copiedKey === 'fallback' ? 'Đã chép' : 'Copy Link chữ'}
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-stone-200">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSubmitResult(null)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#7c6a60]/35 px-4 py-2 text-xs font-medium text-[#7c6a60] hover:bg-[#f6eadd]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Chỉnh sửa lại
                </button>
                <button
                  type="button"
                  onClick={downloadBackupJson}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#7c6a60]/35 px-4 py-2 text-xs font-medium text-[#7c6a60] hover:bg-[#f6eadd]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Tải gói sao lưu (.json)
                </button>
              </div>

              <a
                href={submitResult.draftPreviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-5 py-2.5 text-xs font-semibold text-white shadow hover:bg-emerald-800"
              >
                <Eye className="h-4 w-4" />
                Xem bản nháp thiệp
              </a>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#7c6a60]/20 bg-white/95 p-5 md:p-7 shadow-xl">
            {/* Step Progress Tabs */}
            <div className="mb-6 grid grid-cols-2 sm:grid-cols-5 gap-2">
              {STEPS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setStep(s.id)}
                  className={`rounded-xl px-3 py-2.5 text-left transition border ${
                    step === s.id
                      ? 'border-[#7c6a60] bg-[#7c6a60] text-white shadow-sm'
                      : 'border-[#7c6a60]/20 bg-[#fff7f3] text-[#7c6a60] hover:bg-[#f6eadd]'
                  }`}
                >
                  <span className="block text-[10px] uppercase tracking-wider opacity-75">
                    Bước {s.id}/5
                  </span>
                  <span className="block text-xs font-semibold truncate">{s.title}</span>
                </button>
              ))}
            </div>

            {Object.keys(errors).length > 0 && (
              <div className="mb-5 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-700 space-y-1">
                {Object.values(errors).map((err, i) => (
                  <p key={i}>• {err}</p>
                ))}
              </div>
            )}

            {/* STEP 1: Couple & Parents */}
            {step === 1 && (
              <div className="space-y-5">
                <div className="rounded-xl bg-[#fff7f3] p-4 border border-[#7c6a60]/15">
                  <h2 className="font-eb text-xl font-bold text-[#7c6a60] mb-3">
                    1. Thông tin Cô Dâu &amp; Chú Rể
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label required>Tên gọi ngắn Chú Rể</Label>
                      <input
                        className={inputClass}
                        value={form.couple.groomShortName}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            couple: { ...p.couple, groomShortName: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div>
                      <Label required>Tên gọi ngắn Cô Dâu</Label>
                      <input
                        className={inputClass}
                        value={form.couple.brideShortName}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            couple: { ...p.couple, brideShortName: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div>
                      <Label required>Họ tên đầy đủ Chú Rể</Label>
                      <input
                        className={inputClass}
                        value={form.couple.groomFullName}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            couple: { ...p.couple, groomFullName: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div>
                      <Label required>Họ tên đầy đủ Cô Dâu</Label>
                      <input
                        className={inputClass}
                        value={form.couple.brideFullName}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            couple: { ...p.couple, brideFullName: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div>
                      <Label>Thứ bậc Chú Rể (VD: TRƯỞNG NAM)</Label>
                      <input
                        className={inputClass}
                        value={form.couple.groomRole}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            couple: { ...p.couple, groomRole: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div>
                      <Label>Thứ bậc Cô Dâu (VD: ÚT NỮ)</Label>
                      <input
                        className={inputClass}
                        value={form.couple.brideRole}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            couple: { ...p.couple, brideRole: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <Label>Ngày hiển thị ngoài bìa thiệp</Label>
                      <input
                        className={inputClass}
                        value={form.general.coverDateDisplay}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            general: { ...p.general, coverDateDisplay: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="rounded-xl bg-[#fff7f3] p-4 border border-[#7c6a60]/15 space-y-3">
                    <h3 className="font-eb text-lg font-bold text-[#7c6a60]">Bố Mẹ Nhà Trai</h3>
                    <div>
                      <Label>Họ tên Bố</Label>
                      <input
                        className={inputClass}
                        value={form.families.groomParents.father}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            families: {
                              ...p.families,
                              groomParents: { ...p.families.groomParents, father: e.target.value },
                            },
                          }))
                        }
                      />
                    </div>
                    <div>
                      <Label>Họ tên Mẹ</Label>
                      <input
                        className={inputClass}
                        value={form.families.groomParents.mother}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            families: {
                              ...p.families,
                              groomParents: { ...p.families.groomParents, mother: e.target.value },
                            },
                          }))
                        }
                      />
                    </div>
                    <div>
                      <Label>Quê quán / Khu vực</Label>
                      <input
                        className={inputClass}
                        value={form.families.groomParents.address}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            families: {
                              ...p.families,
                              groomParents: { ...p.families.groomParents, address: e.target.value },
                            },
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#fff7f3] p-4 border border-[#7c6a60]/15 space-y-3">
                    <h3 className="font-eb text-lg font-bold text-[#7c6a60]">Bố Mẹ Nhà Gái</h3>
                    <div>
                      <Label>Họ tên Bố</Label>
                      <input
                        className={inputClass}
                        value={form.families.brideParents.father}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            families: {
                              ...p.families,
                              brideParents: { ...p.families.brideParents, father: e.target.value },
                            },
                          }))
                        }
                      />
                    </div>
                    <div>
                      <Label>Họ tên Mẹ</Label>
                      <input
                        className={inputClass}
                        value={form.families.brideParents.mother}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            families: {
                              ...p.families,
                              brideParents: { ...p.families.brideParents, mother: e.target.value },
                            },
                          }))
                        }
                      />
                    </div>
                    <div>
                      <Label>Quê quán / Khu vực</Label>
                      <input
                        className={inputClass}
                        value={form.families.brideParents.address}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            families: {
                              ...p.families,
                              brideParents: { ...p.families.brideParents, address: e.target.value },
                            },
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* Formal Ceremony Time & Date (Thiệp báo tin đầu trang) */}
                <div className="rounded-xl bg-[#fff7f3] p-4 border border-[#7c6a60]/15 space-y-3">
                  <h3 className="font-eb text-lg font-bold text-[#7c6a60]">
                    Thời gian &amp; Ngày Nghi thức Lễ Thành Hôn (Phần báo tin đầu thiệp)
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div>
                      <Label>Địa điểm cử hành (VD: TƯ GIA)</Label>
                      <input
                        className={inputClass}
                        value={form.families.formalCeremonyPlace || 'TƯ GIA'}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            families: { ...p.families, formalCeremonyPlace: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div>
                      <Label>Giờ cử hành lễ</Label>
                      <input
                        className={inputClass}
                        value={form.families.formalCeremonyTime}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            families: { ...p.families, formalCeremonyTime: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div>
                      <Label>Thứ</Label>
                      <input
                        className={inputClass}
                        value={form.families.formalCeremonyWeekday}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            families: { ...p.families, formalCeremonyWeekday: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div>
                      <Label>Ngày (VD: 03)</Label>
                      <input
                        className={inputClass}
                        value={form.families.formalCeremonyDay}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            families: { ...p.families, formalCeremonyDay: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div>
                      <Label>Tháng (VD: THÁNG 01)</Label>
                      <input
                        className={inputClass}
                        value={form.families.formalCeremonyMonth}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            families: { ...p.families, formalCeremonyMonth: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div>
                      <Label>Năm</Label>
                      <input
                        className={inputClass}
                        value={form.families.formalCeremonyYear}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            families: { ...p.families, formalCeremonyYear: e.target.value },
                          }))
                        }
                      />
                    </div>
                    <div className="col-span-2 sm:col-span-3">
                      <Label>Ngày Âm lịch</Label>
                      <input
                        className={inputClass}
                        value={form.families.formalCeremonyLunar}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            families: { ...p.families, formalCeremonyLunar: e.target.value },
                          }))
                        }
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Events & Locations */}
            {step === 2 && (
              <div className="space-y-6">
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900">
                  Mỗi nhà có <strong>2 phiên tiệc: Buổi Sáng &amp; Buổi Tối</strong>. Ở bước Danh sách Khách mời, bạn sẽ chọn khách nào thuộc <strong>Mời Sáng</strong> hoặc <strong>Mời Tối</strong> — thiệp mở ra sẽ chỉ hiển thị đúng thông tin giờ/ngày của phiên đó.
                </div>

                {(['groom', 'bride'] as const).map((side) => {
                  const isGroom = side === 'groom';
                  const morningKey = isGroom ? 'groomParty' : 'brideParty';
                  const eveningKey = isGroom ? 'eveningGroomParty' : 'eveningBrideParty';
                  const morningParty = form.events[morningKey];
                  const eveningParty = form.events[eveningKey] || morningParty;
                  const loc = form.locations[side];

                  const updatePartyField = (
                    key: 'groomParty' | 'brideParty' | 'eveningGroomParty' | 'eveningBrideParty',
                    patch: Partial<typeof morningParty>
                  ) => {
                    setForm((p) => {
                      const baseFallback =
                        key === 'eveningGroomParty'
                          ? p.events.groomParty
                          : key === 'eveningBrideParty'
                          ? p.events.brideParty
                          : p.events[key];
                      const current = p.events[key] || baseFallback;
                      return {
                        ...p,
                        events: {
                          ...p.events,
                          [key]: { ...current, ...patch },
                        },
                      };
                    });
                  };

                  return (
                    <div
                      key={side}
                      className="rounded-xl bg-[#fff7f3] p-4 border border-[#7c6a60]/15 space-y-4"
                    >
                      <h2 className="font-eb text-xl font-bold text-[#7c6a60]">
                        {isGroom ? 'Lễ Thành Hôn (Nhà Trai)' : 'Lễ Vu Quy (Nhà Gái)'}
                      </h2>

                      {/* Buổi Sáng */}
                      <div className="rounded-xl bg-white/80 p-3.5 border border-[#7c6a60]/15 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-0.5 text-xs font-semibold text-amber-900">
                            Phiên 1: Tiệc Buổi Sáng (Mặc định)
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div>
                            <Label>Giờ tiệc</Label>
                            <input
                              className={inputClass}
                              value={morningParty.mainTime}
                              onChange={(e) => updatePartyField(morningKey, { mainTime: e.target.value })}
                            />
                          </div>
                          <div>
                            <Label>Đón khách</Label>
                            <input
                              className={inputClass}
                              value={morningParty.welcomeTime}
                              onChange={(e) => updatePartyField(morningKey, { welcomeTime: e.target.value })}
                            />
                          </div>
                          <div>
                            <Label>Khai tiệc</Label>
                            <input
                              className={inputClass}
                              value={morningParty.partyTime}
                              onChange={(e) => updatePartyField(morningKey, { partyTime: e.target.value })}
                            />
                          </div>
                          <div>
                            <Label>Thứ</Label>
                            <input
                              className={inputClass}
                              value={morningParty.weekday}
                              onChange={(e) => updatePartyField(morningKey, { weekday: e.target.value })}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                          <div>
                            <Label>Ngày</Label>
                            <input
                              type="number"
                              min={1}
                              max={31}
                              className={inputClass}
                              value={morningParty.day}
                              onChange={(e) =>
                                updatePartyField(morningKey, { day: Number(e.target.value) || 1 })
                              }
                            />
                          </div>
                          <div>
                            <Label>Tháng</Label>
                            <input
                              type="number"
                              min={1}
                              max={12}
                              className={inputClass}
                              value={morningParty.month}
                              onChange={(e) =>
                                updatePartyField(morningKey, { month: Number(e.target.value) || 1 })
                              }
                            />
                          </div>
                          <div>
                            <Label>Năm</Label>
                            <input
                              type="number"
                              min={2024}
                              max={2035}
                              className={inputClass}
                              value={morningParty.year}
                              onChange={(e) =>
                                updatePartyField(morningKey, { year: Number(e.target.value) || 2026 })
                              }
                            />
                          </div>
                          <div className="col-span-3 sm:col-span-1">
                            <Label>Âm lịch</Label>
                            <input
                              className={inputClass}
                              value={morningParty.lunarDate}
                              onChange={(e) => updatePartyField(morningKey, { lunarDate: e.target.value })}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Buổi Tối */}
                      <div className="rounded-xl bg-white/80 p-3.5 border border-[#7c6a60]/15 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7c6a60] px-3 py-0.5 text-xs font-semibold text-white">
                            Phiên 2: Tiệc Buổi Tối
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              updatePartyField(eveningKey, {
                                weekday: morningParty.weekday,
                                day: morningParty.day,
                                month: morningParty.month,
                                year: morningParty.year,
                                lunarDate: morningParty.lunarDate,
                                address: morningParty.address,
                              })
                            }
                            className="text-xs font-medium text-[#7c6a60] underline hover:text-[#4a3d36]"
                          >
                            Copy ngày &amp; địa chỉ từ Buổi Sáng
                          </button>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                          <div>
                            <Label>Giờ tiệc</Label>
                            <input
                              className={inputClass}
                              value={eveningParty.mainTime}
                              onChange={(e) => updatePartyField(eveningKey, { mainTime: e.target.value })}
                            />
                          </div>
                          <div>
                            <Label>Đón khách</Label>
                            <input
                              className={inputClass}
                              value={eveningParty.welcomeTime}
                              onChange={(e) => updatePartyField(eveningKey, { welcomeTime: e.target.value })}
                            />
                          </div>
                          <div>
                            <Label>Khai tiệc</Label>
                            <input
                              className={inputClass}
                              value={eveningParty.partyTime}
                              onChange={(e) => updatePartyField(eveningKey, { partyTime: e.target.value })}
                            />
                          </div>
                          <div>
                            <Label>Thứ</Label>
                            <input
                              className={inputClass}
                              value={eveningParty.weekday}
                              onChange={(e) => updatePartyField(eveningKey, { weekday: e.target.value })}
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
                          <div>
                            <Label>Ngày</Label>
                            <input
                              type="number"
                              min={1}
                              max={31}
                              className={inputClass}
                              value={eveningParty.day}
                              onChange={(e) =>
                                updatePartyField(eveningKey, { day: Number(e.target.value) || 1 })
                              }
                            />
                          </div>
                          <div>
                            <Label>Tháng</Label>
                            <input
                              type="number"
                              min={1}
                              max={12}
                              className={inputClass}
                              value={eveningParty.month}
                              onChange={(e) =>
                                updatePartyField(eveningKey, { month: Number(e.target.value) || 1 })
                              }
                            />
                          </div>
                          <div>
                            <Label>Năm</Label>
                            <input
                              type="number"
                              min={2024}
                              max={2035}
                              className={inputClass}
                              value={eveningParty.year}
                              onChange={(e) =>
                                updatePartyField(eveningKey, { year: Number(e.target.value) || 2026 })
                              }
                            />
                          </div>
                          <div className="col-span-3 sm:col-span-1">
                            <Label>Âm lịch</Label>
                            <input
                              className={inputClass}
                              value={eveningParty.lunarDate}
                              onChange={(e) => updatePartyField(eveningKey, { lunarDate: e.target.value })}
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <Label required>Địa chỉ tổ chức {isGroom ? 'Nhà Trai' : 'Nhà Gái'}</Label>
                        <input
                          className={inputClass}
                          value={loc.address}
                          onChange={(e) => {
                            const val = e.target.value;
                            setForm((p) => ({
                              ...p,
                              events: {
                                ...p.events,
                                [morningKey]: { ...p.events[morningKey], address: val },
                                [eveningKey]: {
                                  ...(p.events[eveningKey] || p.events[morningKey]),
                                  address: val,
                                },
                              },
                              locations: {
                                ...p.locations,
                                [side]: {
                                  ...p.locations[side],
                                  address: val,
                                  googleMapsQuery: val,
                                },
                              },
                            }));
                          }}
                        />
                      </div>

                      <div>
                        <Label>Link Google Maps chỉ đường (dán từ Google Maps nếu có)</Label>
                        <input
                          className={inputClass}
                          value={loc.googleMapsDirectUrl}
                          onChange={(e) =>
                            setForm((p) => ({
                              ...p,
                              locations: {
                                ...p.locations,
                                [side]: { ...p.locations[side], googleMapsDirectUrl: e.target.value },
                              },
                            }))
                          }
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* STEP 3: Photos & Music */}
            {step === 3 && (
              <div className="space-y-5">
                {!cloudActive && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs text-amber-900">
                    Mẹo: Nếu gửi qua Zalo trên máy khác mà chưa cấu hình Cloud Storage, bạn có thể dán link ảnh (Google Drive công khai / Imgur / CDN) hoặc tải ảnh trực tiếp để xem bản nháp ngay trên trình duyệt này.
                  </div>
                )}

                {/* Hero Polaroid */}
                <div className="rounded-xl bg-[#fff7f3] p-4 border border-[#7c6a60]/15">
                  <h2 className="font-eb text-xl font-bold text-[#7c6a60] mb-3">
                    Ảnh chính đầu thiệp (Khung Polaroid)
                  </h2>
                  <div className="flex flex-col sm:flex-row gap-4 items-center">
                    <img
                      src={form.couple.heroPhotoUrl}
                      alt="Hero"
                      className="h-32 w-24 rounded-xl object-cover border border-[#7c6a60]/25"
                    />
                    <div className="flex-1 w-full space-y-2.5">
                      <input
                        className={inputClass}
                        placeholder="Dán link ảnh hoặc chọn ảnh bên dưới"
                        value={form.couple.heroPhotoUrl}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            couple: { ...p.couple, heroPhotoUrl: e.target.value },
                          }))
                        }
                      />
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#7c6a60]/35 bg-white px-4 py-2 text-xs font-medium text-[#7c6a60] hover:bg-[#f6eadd]">
                        <ImagePlus className="h-4 w-4" />
                        Chọn ảnh từ thiết bị (tự nén WebP)
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            setUploadingPhoto(true);
                            try {
                              const webp = await compressImageToWebpDataUrl(file, 1000, 0.78);
                              setForm((p) => ({
                                ...p,
                                couple: { ...p.couple, heroPhotoUrl: webp },
                              }));
                            } finally {
                              setUploadingPhoto(false);
                            }
                          }}
                        />
                      </label>
                    </div>
                  </div>
                </div>

                {/* Album Photos */}
                <div className="rounded-xl bg-[#fff7f3] p-4 border border-[#7c6a60]/15">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <h2 className="font-eb text-xl font-bold text-[#7c6a60]">
                      Album ảnh cưới ({form.album.photos.length} ảnh)
                    </h2>
                    <div className="flex gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#7c6a60] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#695950]">
                        <ImagePlus className="h-4 w-4" />
                        {uploadingPhoto ? 'Đang nén ảnh...' : 'Chọn nhiều ảnh từ máy'}
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          className="hidden"
                          onChange={async (e) => {
                            const files = Array.from(e.target.files || []);
                            if (files.length === 0) return;
                            setUploadingPhoto(true);
                            try {
                              const added: AlbumPhoto[] = [];
                              for (const file of files) {
                                const webp = await compressImageToWebpDataUrl(file, 1000, 0.76);
                                added.push({
                                  id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                                  url: webp,
                                  caption: file.name,
                                  aspectRatio: 0.707031,
                                });
                              }
                              setForm((p) => ({
                                ...p,
                                album: { photos: [...p.album.photos, ...added] },
                              }));
                            } finally {
                              setUploadingPhoto(false);
                              e.target.value = '';
                            }
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            album: {
                              photos: [
                                ...p.album.photos,
                                {
                                  id: `p_${Date.now()}`,
                                  url: '/assets/photos/photo-1.webp',
                                  caption: `Ảnh cưới ${p.album.photos.length + 1}`,
                                  aspectRatio: 0.707031,
                                },
                              ],
                            },
                          }))
                        }
                        className="inline-flex items-center gap-1 rounded-xl border border-[#7c6a60]/35 bg-white px-3 py-2 text-xs font-medium text-[#7c6a60]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        Thêm ô link
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {form.album.photos.map((photo, idx) => (
                      <div
                        key={photo.id}
                        className="relative rounded-xl border border-[#7c6a60]/20 bg-white p-2 space-y-2"
                      >
                        <img
                          src={photo.url}
                          alt=""
                          className="h-28 w-full rounded-lg object-cover"
                        />
                        <input
                          className="w-full rounded-lg border border-stone-200 px-2 py-1 text-[11px]"
                          value={photo.url}
                          onChange={(e) => {
                            const next = [...form.album.photos];
                            next[idx] = { ...next[idx], url: e.target.value };
                            setForm((p) => ({ ...p, album: { photos: next } }));
                          }}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              album: { photos: p.album.photos.filter((_, i) => i !== idx) },
                            }))
                          }
                          aria-label="Xóa ảnh"
                          className="absolute top-3 right-3 rounded-full bg-white/90 p-1.5 text-rose-600 shadow hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Music Link */}
                <div className="rounded-xl bg-[#fff7f3] p-4 border border-[#7c6a60]/15">
                  <Label>Link nhạc nền MP3 (để mặc định nếu dùng bài &quot;Một Đời&quot;)</Label>
                  <input
                    className={inputClass}
                    value={form.general.musicUrl}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        general: { ...p.general, musicUrl: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
            )}

            {/* STEP 4: Guest List Excel Import & Link Generator */}
            {step === 4 && (
              <GuestListManager
                guests={form.guests || []}
                onChange={(nextGuests) =>
                  setForm((p) => ({
                    ...p,
                    guests: nextGuests,
                  }))
                }
                coupleShortTitle={`${form.couple.groomShortName} & ${form.couple.brideShortName}`}
                previewDraftId={draftId}
              />
            )}

            {/* STEP 5: Bank QR & Finalize */}
            {step === 5 && (
              <div className="space-y-5">
                {(['groom', 'bride'] as const).map((side) => {
                  const info = form.gifts[side];
                  const isGroom = side === 'groom';
                  return (
                    <div
                      key={side}
                      className="rounded-xl bg-[#fff7f3] p-4 border border-[#7c6a60]/15 space-y-3"
                    >
                      <h3 className="font-eb text-lg font-bold text-[#7c6a60]">
                        Tài khoản Mừng cưới - {isGroom ? 'Chú Rể' : 'Cô Dâu'}
                      </h3>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <Label>Ngân hàng</Label>
                          <select
                            className={inputClass}
                            value={info.bankId}
                            onChange={(e) => {
                              const bank = POPULAR_BANKS.find((b) => b.id === e.target.value);
                              setForm((p) => ({
                                ...p,
                                gifts: {
                                  ...p.gifts,
                                  [side]: {
                                    ...p.gifts[side],
                                    bankId: e.target.value,
                                    bankName: bank ? bank.name : p.gifts[side].bankName,
                                  },
                                },
                              }));
                            }}
                          >
                            {POPULAR_BANKS.map((b) => (
                              <option key={b.id} value={b.id}>
                                {b.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <Label>Số tài khoản</Label>
                          <input
                            className={inputClass}
                            value={info.accountNumber}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                gifts: {
                                  ...p.gifts,
                                  [side]: { ...p.gifts[side], accountNumber: e.target.value },
                                },
                              }))
                            }
                          />
                        </div>
                        <div>
                          <Label>Tên chủ tài khoản</Label>
                          <input
                            className={inputClass}
                            value={info.accountHolder}
                            onChange={(e) =>
                              setForm((p) => ({
                                ...p,
                                gifts: {
                                  ...p.gifts,
                                  [side]: { ...p.gifts[side], accountHolder: e.target.value },
                                },
                              }))
                            }
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div className="rounded-xl bg-[#fff7f3] p-4 border border-[#7c6a60]/15">
                  <Label>Lời cảm ơn cuối thiệp</Label>
                  <input
                    className={inputClass}
                    value={form.general.footerMessage}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        general: { ...p.general, footerMessage: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
            )}

            {/* Wizard Bottom Navigation */}
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 pt-5 border-t border-[#7c6a60]/15">
              <div className="flex items-center gap-2">
                {step > 1 && (
                  <button
                    type="button"
                    onClick={() => setStep((s) => s - 1)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#7c6a60]/35 px-4 py-2.5 text-xs font-medium text-[#7c6a60] hover:bg-[#f6eadd]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Quay lại
                  </button>
                )}

                <button
                  type="button"
                  onClick={handlePreviewDraft}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                >
                  <Eye className="h-4 w-4" />
                  Xem bản nháp thiệp
                </button>
              </div>

              {step < 5 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => s + 1)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#7c6a60] px-6 py-2.5 text-sm font-semibold text-white shadow hover:bg-[#695950]"
                >
                  Tiếp tục
                  <ArrowRight className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmit}
                  className="inline-flex items-center gap-2 rounded-full bg-[#7c6a60] px-7 py-2.5 text-sm font-semibold text-white shadow-lg hover:bg-[#695950] disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {submitting ? 'Đang tạo Link...' : 'Hoàn tất & Tạo Link gửi Admin'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
