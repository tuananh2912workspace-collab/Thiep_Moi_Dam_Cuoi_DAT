import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  ImagePlus,
  Link2,
  Lock,
  LogOut,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { GuestListManager } from '../components/GuestListManager';
import { useWeddingData } from '../context/WeddingDataContext';
import { isCloudStorageConfigured, resolveAdminImportPayload } from '../lib/cloudSubmissionService';
import { compressImageToWebpDataUrl } from '../lib/imageUtils';
import { AlbumPhoto, BankGiftInfo, PartyCardData, WeddingData } from '../types/wedding';

type AdminTab = 'general' | 'groom' | 'bride' | 'album' | 'guests' | 'schedule' | 'gifts';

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

const SESSION_UNLOCK_KEY = 'thiep_cuoi_admin_unlocked_v1';
const SESSION_PIN_KEY = 'thiep_cuoi_admin_pin_v1';

const FieldLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <label className="block text-xs font-semibold uppercase tracking-wider text-[#7c6a60] mb-1.5">
    {children}
  </label>
);

const inputClass =
  'w-full rounded-xl border border-[#7c6a60]/30 bg-white px-3.5 py-2.5 text-sm text-[#4a3d36] placeholder-[#918077]/60 focus:border-[#7c6a60] focus:outline-none focus:ring-2 focus:ring-[#7c6a60]/15';

export const AdminPage: React.FC = () => {
  const {
    data,
    wishes,
    rsvpList,
    cloudConfigExists,
    cloudSyncMessage,
    updateData,
    syncLocalToCloud,
    resetData,
    importDataFromJson,
    importCustomerPayload,
    exportDataAsJson,
    exportDataAsCsv,
    deleteWish,
    clearAllWishes,
    deleteRsvp,
  } = useWeddingData();

  const [searchParams, setSearchParams] = useSearchParams();
  const [unlocked, setUnlocked] = useState(
    () => sessionStorage.getItem(SESSION_UNLOCK_KEY) === '1'
  );
  const [activePin, setActivePin] = useState(
    () => sessionStorage.getItem(SESSION_PIN_KEY) || data.general.adminPin || '2026'
  );
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [draft, setDraft] = useState<WeddingData>(() => JSON.parse(JSON.stringify(data)));
  const [activeTab, setActiveTab] = useState<AdminTab>('general');
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [importBanner, setImportBanner] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const jsonImportRef = useRef<HTMLInputElement | null>(null);
  const processedImportKeyRef = useRef<string | null>(null);

  const importId = searchParams.get('importId');
  const importSecretToken = searchParams.get('token');
  const draftIdParam = searchParams.get('draftId');
  const importCompressedParam = searchParams.get('import');
  const hasPendingImport = Boolean(importId || draftIdParam || importCompressedParam);

  useEffect(() => {
    setDraft(JSON.parse(JSON.stringify(data)));
    setDirty(false);
  }, [data]);

  useEffect(() => {
    if (!unlocked || !hasPendingImport) return;
    const signature = `${importId || ''}|${importSecretToken || ''}|${draftIdParam || ''}|${
      importCompressedParam || ''
    }`;
    if (processedImportKeyRef.current === signature) return;
    processedImportKeyRef.current = signature;

    (async () => {
      const resolved = await resolveAdminImportPayload({
        importId,
        token: importSecretToken,
        draftId: draftIdParam,
        importToken: importCompressedParam,
      });

      if (!resolved.ok) {
        setImportBanner({
          type: 'error',
          message: `Không thể tự động Import: ${resolved.error} Dữ liệu hiện tại được giữ nguyên an toàn.`,
        });
        setSearchParams({}, { replace: true });
        return;
      }

      const applied = await importCustomerPayload(resolved.payload, activePin);
      if (!applied.ok) {
        setImportBanner({
          type: 'error',
          message: `Không thể tự động Import: ${applied.error || 'Dữ liệu không hợp lệ.'} Dữ liệu hiện tại được giữ nguyên an toàn.`,
        });
        setSearchParams({}, { replace: true });
        return;
      }

      setImportBanner({
        type: 'success',
        message: `Đã tự động Import thành công hồ sơ "${applied.summary}" từ ${resolved.sourceLabel} và cập nhật lên thiệp cưới!`,
      });
      setSearchParams({}, { replace: true });
    })();
  }, [
    unlocked,
    hasPendingImport,
    importId,
    importSecretToken,
    draftIdParam,
    importCompressedParam,
    importCustomerPayload,
    setSearchParams,
  ]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === (data.general.adminPin || '2026')) {
      sessionStorage.setItem(SESSION_UNLOCK_KEY, '1');
      sessionStorage.setItem(SESSION_PIN_KEY, pinInput.trim());
      setActivePin(pinInput.trim());
      setUnlocked(true);
      setPinError('');
    } else {
      setPinError('Mã PIN không đúng. Vui lòng thử lại.');
    }
  };

  const handleLock = () => {
    sessionStorage.removeItem(SESSION_UNLOCK_KEY);
    sessionStorage.removeItem(SESSION_PIN_KEY);
    setUnlocked(false);
    setPinInput('');
  };

  const updateDraft = (updater: (prev: WeddingData) => WeddingData) => {
    setDraft((prev) => updater(prev));
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payloadToSave: WeddingData = {
        ...draft,
        guestbook: {
          ...draft.guestbook,
          initialWishes: [],
        },
      };
      const res = await updateData(payloadToSave, activePin);
      if (res.ok) {
        setDirty(false);
        showToast(
          isCloudStorageConfigured()
            ? 'Đã lưu & xuất bản ngay lên Supabase Cloud!'
            : 'Đã lưu thay đổi và cập nhật lên thiệp cưới!'
        );
      } else {
        alert(`Chưa thể upload lên Cloud: ${res.error}`);
      }
    } finally {
      setSaving(false);
    }
  };

  const handleImportJsonFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = await importDataFromJson(text, activePin);
    if (res.ok) {
      showToast('Đã Import dữ liệu thành công và đồng bộ lên Cloud!');
    } else {
      alert(res.error || 'Import thất bại');
    }
    e.target.value = '';
  };

  const handleReset = async () => {
    if (window.confirm('Khôi phục toàn bộ dữ liệu về mặc định ban đầu?')) {
      await resetData(activePin);
      showToast('Đã khôi phục dữ liệu mặc định.');
    }
  };

  if (!unlocked) {
    return (
      <div
        className="flex min-h-screen items-center justify-center p-4"
        style={{ background: 'linear-gradient(to bottom right, #f3e6da, #e8d5c4, #dcc6b2)' }}
      >
        <form
          onSubmit={handleUnlock}
          className="w-full max-w-sm rounded-2xl border border-[#7c6a60]/20 bg-[#fff7f3] p-7 text-center shadow-2xl"
        >
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#7c6a60] text-white shadow">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="font-eb text-2xl font-bold text-[#7c6a60]">Quản Trị Master Data</h1>
          <p className="mt-1 text-xs text-[#918077]">
            Nhập mã PIN để chỉnh sửa nội dung thiệp cưới
          </p>

          {hasPendingImport && (
            <div className="mt-3 rounded-xl border border-emerald-300 bg-emerald-50 p-2.5 text-xs text-emerald-800">
              Phát hiện <strong>Link hồ sơ từ khách hàng</strong> chờ Import tự động. Hãy nhập mã PIN để xác thực &amp; nhập dữ liệu.
            </div>
          )}

          <input
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Nhập mã PIN (mặc định: 2026)"
            className="mt-5 w-full rounded-xl border border-[#7c6a60]/30 bg-white px-4 py-3 text-center text-base tracking-[0.25em] text-[#7c6a60] focus:border-[#7c6a60] focus:outline-none"
            autoFocus
          />

          {pinError && <p className="mt-2 text-xs text-rose-600">{pinError}</p>}

          <button
            type="submit"
            className="mt-5 w-full rounded-full bg-[#7c6a60] py-3 text-sm font-semibold text-white shadow transition hover:bg-[#695950]"
          >
            Mở khóa trang quản trị
          </button>

          <a
            href="/?open=1"
            className="mt-4 inline-block text-xs text-[#918077] underline hover:text-[#7c6a60]"
          >
            Quay lại xem thiệp
          </a>
        </form>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string }[] = [
    { id: 'general', label: 'Thông tin chung' },
    { id: 'groom', label: 'Nhà Trai (Thành Hôn)' },
    { id: 'bride', label: 'Nhà Gái (Vu Quy)' },
    { id: 'album', label: 'Album Ảnh' },
    { id: 'guests', label: `Khách mời (${draft.guests?.length || 0})` },
    { id: 'schedule', label: 'Lịch trình & RSVP' },
    { id: 'gifts', label: 'Mừng cưới (QR)' },
  ];

  const renderPartyEditor = (
    partyKey: 'groomParty' | 'brideParty',
    locKey: 'groom' | 'bride',
    parentKey: 'groomParents' | 'brideParents',
    sideName: string
  ) => {
    const party = draft.events[partyKey];
    const loc = draft.locations[locKey];
    const parents = draft.families[parentKey];

    const patchParty = (field: keyof PartyCardData, val: string | number) => {
      updateDraft((prev) => ({
        ...prev,
        events: {
          ...prev.events,
          [partyKey]: { ...prev.events[partyKey], [field]: val },
        },
      }));
    };

    return (
      <div className="space-y-6">
        {/* Parents */}
        <div className="rounded-2xl border border-[#7c6a60]/20 bg-[#f6eadd]/60 p-5">
          <h3 className="font-eb text-xl font-bold text-[#7c6a60] mb-4">
            Thông tin Phụ Huynh {sideName}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <FieldLabel>Danh xưng</FieldLabel>
              <input
                className={inputClass}
                value={parents.title}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    families: {
                      ...p.families,
                      [parentKey]: { ...p.families[parentKey], title: e.target.value },
                    },
                  }))
                }
              />
            </div>
            <div>
              <FieldLabel>Quê quán / Khu vực</FieldLabel>
              <input
                className={inputClass}
                value={parents.address}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    families: {
                      ...p.families,
                      [parentKey]: { ...p.families[parentKey], address: e.target.value },
                    },
                  }))
                }
              />
            </div>
            <div>
              <FieldLabel>Họ tên Bố</FieldLabel>
              <input
                className={inputClass}
                value={parents.father}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    families: {
                      ...p.families,
                      [parentKey]: { ...p.families[parentKey], father: e.target.value },
                    },
                  }))
                }
              />
            </div>
            <div>
              <FieldLabel>Họ tên Mẹ</FieldLabel>
              <input
                className={inputClass}
                value={parents.mother}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    families: {
                      ...p.families,
                      [parentKey]: { ...p.families[parentKey], mother: e.target.value },
                    },
                  }))
                }
              />
            </div>
          </div>
        </div>

        {/* Party Card */}
        <div className="rounded-2xl border border-[#7c6a60]/20 bg-[#f6eadd]/60 p-5">
          <h3 className="font-eb text-xl font-bold text-[#7c6a60] mb-4">
            Thẻ Thông tin Tiệc Cưới {sideName} (Block Ảnh 1)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <FieldLabel>Nhãn tiêu đề thẻ</FieldLabel>
              <input
                className={inputClass}
                value={party.badgeTitle}
                onChange={(e) => patchParty('badgeTitle', e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Giờ diễn ra chính</FieldLabel>
              <input
                className={inputClass}
                value={party.mainTime}
                onChange={(e) => patchParty('mainTime', e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Thứ trong tuần</FieldLabel>
              <input
                className={inputClass}
                value={party.weekday}
                onChange={(e) => patchParty('weekday', e.target.value)}
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <FieldLabel>Ngày</FieldLabel>
                <input
                  type="number"
                  min={1}
                  max={31}
                  className={inputClass}
                  value={party.day}
                  onChange={(e) => patchParty('day', Number(e.target.value) || 1)}
                />
              </div>
              <div>
                <FieldLabel>Tháng</FieldLabel>
                <input
                  type="number"
                  min={1}
                  max={12}
                  className={inputClass}
                  value={party.month}
                  onChange={(e) => patchParty('month', Number(e.target.value) || 1)}
                />
              </div>
              <div>
                <FieldLabel>Năm</FieldLabel>
                <input
                  type="number"
                  min={2024}
                  max={2035}
                  className={inputClass}
                  value={party.year}
                  onChange={(e) => patchParty('year', Number(e.target.value) || 2026)}
                />
              </div>
            </div>
            <div>
              <FieldLabel>Ngày Âm lịch</FieldLabel>
              <input
                className={inputClass}
                value={party.lunarDate}
                onChange={(e) => patchParty('lunarDate', e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Giờ Đón khách</FieldLabel>
              <input
                className={inputClass}
                value={party.welcomeTime}
                onChange={(e) => patchParty('welcomeTime', e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Giờ Khai tiệc</FieldLabel>
              <input
                className={inputClass}
                value={party.partyTime}
                onChange={(e) => patchParty('partyTime', e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Tên địa điểm tổ chức</FieldLabel>
              <input
                className={inputClass}
                value={party.venueName}
                onChange={(e) => patchParty('venueName', e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Tiêu đề sự kiện Google Calendar</FieldLabel>
              <input
                className={inputClass}
                value={party.calendarEventTitle}
                onChange={(e) => patchParty('calendarEventTitle', e.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <FieldLabel>Địa chỉ hiển thị trên thẻ</FieldLabel>
              <input
                className={inputClass}
                value={party.address}
                onChange={(e) => patchParty('address', e.target.value)}
              />
            </div>
          </div>
        </div>

        {/* Location Map Settings */}
        <div className="rounded-2xl border border-[#7c6a60]/20 bg-[#f6eadd]/60 p-5">
          <h3 className="font-eb text-xl font-bold text-[#7c6a60] mb-4">
            Địa điểm &amp; Google Maps {sideName} (Khung Vòm Ảnh 2)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <FieldLabel>Tên hiển thị mục Địa điểm</FieldLabel>
              <input
                className={inputClass}
                value={loc.label}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    locations: {
                      ...p.locations,
                      [locKey]: { ...p.locations[locKey], label: e.target.value },
                    },
                  }))
                }
              />
            </div>
            <div>
              <FieldLabel>Phụ đề địa điểm</FieldLabel>
              <input
                className={inputClass}
                value={loc.venueSubtitle}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    locations: {
                      ...p.locations,
                      [locKey]: { ...p.locations[locKey], venueSubtitle: e.target.value },
                    },
                  }))
                }
              />
            </div>
            <div className="md:col-span-2">
              <FieldLabel>Địa chỉ chi tiết (Khung Địa điểm)</FieldLabel>
              <input
                className={inputClass}
                value={loc.address}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    locations: {
                      ...p.locations,
                      [locKey]: { ...p.locations[locKey], address: e.target.value },
                    },
                  }))
                }
              />
            </div>
            <div className="md:col-span-2">
              <FieldLabel>Từ khóa / Tọa độ nhúng Google Maps Iframe</FieldLabel>
              <input
                className={inputClass}
                placeholder="VD: 839 Nguyễn Công Trứ, Quận 1 hoặc 20.2506,105.9745"
                value={loc.googleMapsQuery}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    locations: {
                      ...p.locations,
                      [locKey]: { ...p.locations[locKey], googleMapsQuery: e.target.value },
                    },
                  }))
                }
              />
            </div>
            <div className="md:col-span-2">
              <FieldLabel>Link mở trực tiếp Google Maps (khi bấm nút bên dưới bản đồ)</FieldLabel>
              <input
                className={inputClass}
                placeholder="https://maps.app.goo.gl/... hoặc https://www.google.com/maps/..."
                value={loc.googleMapsDirectUrl}
                onChange={(e) =>
                  updateDraft((p) => ({
                    ...p,
                    locations: {
                      ...p.locations,
                      [locKey]: { ...p.locations[locKey], googleMapsDirectUrl: e.target.value },
                    },
                  }))
                }
              />
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderGiftEditor = (side: 'groom' | 'bride', title: string) => {
    const info = draft.gifts[side];
    const patchGift = (field: keyof BankGiftInfo, value: string) => {
      updateDraft((p) => ({
        ...p,
        gifts: {
          ...p.gifts,
          [side]: { ...p.gifts[side], [field]: value },
        },
      }));
    };

    const previewQr =
      info.customQrUrl?.trim() ||
      `https://img.vietqr.io/image/${encodeURIComponent(info.bankId)}-${encodeURIComponent(
        info.accountNumber
      )}-compact2.png?accountName=${encodeURIComponent(info.accountHolder)}`;

    return (
      <div className="rounded-2xl border border-[#7c6a60]/20 bg-[#f6eadd]/60 p-5">
        <h3 className="font-eb text-xl font-bold text-[#7c6a60] mb-4">{title}</h3>
        <div className="grid grid-cols-1 md:grid-cols-[1fr_180px] gap-6 items-start">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <FieldLabel>Ngân hàng</FieldLabel>
              <select
                className={inputClass}
                value={info.bankId}
                onChange={(e) => {
                  const bank = POPULAR_BANKS.find((b) => b.id === e.target.value);
                  updateDraft((p) => ({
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
                    {b.name} ({b.id})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <FieldLabel>Tên ngân hàng hiển thị</FieldLabel>
              <input
                className={inputClass}
                value={info.bankName}
                onChange={(e) => patchGift('bankName', e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Số tài khoản</FieldLabel>
              <input
                className={inputClass}
                value={info.accountNumber}
                onChange={(e) => patchGift('accountNumber', e.target.value)}
              />
            </div>
            <div>
              <FieldLabel>Chủ tài khoản (không dấu)</FieldLabel>
              <input
                className={inputClass}
                value={info.accountHolder}
                onChange={(e) => patchGift('accountHolder', e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <FieldLabel>Link ảnh QR riêng (để trống sẽ tự tạo VietQR)</FieldLabel>
              <input
                className={inputClass}
                placeholder="Để trống để tự sinh mã QR VietQR chuẩn"
                value={info.customQrUrl || ''}
                onChange={(e) => patchGift('customQrUrl', e.target.value)}
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#7c6a60]/25 bg-white p-3 text-center">
            <p className="text-[11px] font-semibold text-[#918077] mb-2">Xem trước mã QR</p>
            <img src={previewQr} alt="QR Preview" className="mx-auto h-36 w-36 object-contain" />
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#fff7f3] text-[#4a3d36]">
      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#7c6a60]/20 bg-[#fff7f3]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div>
            <h1 className="font-eb text-xl md:text-2xl font-bold text-[#7c6a60]">
              Master Data — Quản trị Thiệp Cưới
            </h1>
            <p className="text-xs text-[#918077]">
              Chỉnh sửa trực tiếp nội dung và cập nhật tức thì lên thiệp
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                const intakeUrl = `${window.location.origin}/nhap-thong-tin`;
                try {
                  await navigator.clipboard.writeText(intakeUrl);
                  showToast('Đã sao chép Link gửi khách nhập thông tin (/nhap-thong-tin)!');
                } catch {
                  window.open('/nhap-thong-tin', '_blank', 'noopener,noreferrer');
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              <Link2 className="h-3.5 w-3.5" />
              <Copy className="h-3 w-3" />
              Link gửi khách nhập
            </button>

            <input
              ref={jsonImportRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportJsonFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => jsonImportRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#7c6a60]/35 bg-white px-3 py-2 text-xs font-medium text-[#7c6a60] hover:bg-[#f6eadd]"
            >
              <Upload className="h-3.5 w-3.5" />
              Import JSON
            </button>

            <button
              type="button"
              onClick={exportDataAsJson}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#7c6a60]/35 bg-white px-3 py-2 text-xs font-medium text-[#7c6a60] hover:bg-[#f6eadd]"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>

            <button
              type="button"
              onClick={exportDataAsCsv}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#7c6a60]/35 bg-white px-3 py-2 text-xs font-medium text-[#7c6a60] hover:bg-[#f6eadd]"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>

            <a
              href="/thong-ke"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#7c6a60]/35 bg-white px-3 py-2 text-xs font-medium text-[#7c6a60] hover:bg-[#f6eadd]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Thống kê RSVP
            </a>

            <a
              href="/?open=1"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#7c6a60]/35 bg-white px-3 py-2 text-xs font-medium text-[#7c6a60] hover:bg-[#f6eadd]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Xem thiệp
            </a>

            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow transition disabled:opacity-60 ${
                dirty ? 'bg-emerald-700 hover:bg-emerald-800' : 'bg-[#7c6a60] hover:bg-[#695950]'
              }`}
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Đang lưu Cloud...' : dirty ? 'Lưu thay đổi *' : 'Lưu thay đổi'}
            </button>

            <button
              type="button"
              onClick={handleLock}
              title="Khóa trang quản trị"
              className="rounded-xl border border-[#7c6a60]/30 bg-white p-2 text-[#7c6a60] hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`shrink-0 rounded-xl px-4 py-2 text-xs md:text-sm font-medium transition ${
                activeTab === tab.id
                  ? 'bg-[#7c6a60] text-white shadow-sm'
                  : 'text-[#7c6a60] hover:bg-[#f6eadd]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </header>

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-3 text-sm font-medium text-white shadow-xl">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}

      {/* Main Form Body */}
      <main className="mx-auto max-w-6xl px-4 py-7">
        {isCloudStorageConfigured() && !cloudConfigExists && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs sm:text-sm text-amber-900 shadow-sm">
            <span>
              <strong>Chú ý:</strong> Dữ liệu hiện tại trên máy bạn (<em>{data.couple.groomShortName} &amp; {data.couple.brideShortName}</em>) chưa được xuất bản lên Supabase Cloud — khách mở trình duyệt khác/ẩn danh sẽ vẫn thấy mẫu mặc định.
            </span>
            <button
              type="button"
              onClick={async () => {
                const res = await syncLocalToCloud(activePin);
                if (res.ok) {
                  showToast('Đã đồng bộ toàn bộ dữ liệu lên Cloud — mọi khách đều thấy ngay!');
                } else {
                  alert(`Lỗi đồng bộ Cloud: ${res.error}`);
                }
              }}
              className="shrink-0 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-amber-800"
            >
              Đồng bộ lên Cloud ngay
            </button>
          </div>
        )}
        {cloudSyncMessage && (
          <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-800">
            {cloudSyncMessage}
          </div>
        )}
        {importBanner && (
          <div
            className={`mb-5 flex items-start justify-between gap-3 rounded-2xl border p-4 text-sm shadow-sm ${
              importBanner.type === 'success'
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                : 'border-rose-300 bg-rose-50 text-rose-900'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {importBanner.type === 'success' ? (
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 mt-0.5" />
              ) : (
                <AlertTriangle className="h-5 w-5 shrink-0 text-rose-700 mt-0.5" />
              )}
              <span>{importBanner.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setImportBanner(null)}
              className="text-xs font-semibold underline shrink-0"
            >
              Đóng
            </button>
          </div>
        )}
        {activeTab === 'general' && (
          <div className="space-y-6">
            {/* Couple & Display Mode */}
            <div className="rounded-2xl border border-[#7c6a60]/20 bg-[#f6eadd]/60 p-5">
              <h3 className="font-eb text-xl font-bold text-[#7c6a60] mb-4">
                Thông tin Cô Dâu &amp; Chú Rể
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <FieldLabel>Tên gọi ngắn Chú Rể</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.couple.groomShortName}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        couple: { ...p.couple, groomShortName: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Họ tên đầy đủ Chú Rể</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.couple.groomFullName}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        couple: { ...p.couple, groomFullName: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Thứ bậc Chú Rể</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.couple.groomRole}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        couple: { ...p.couple, groomRole: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Tên gọi ngắn Cô Dâu</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.couple.brideShortName}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        couple: { ...p.couple, brideShortName: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Họ tên đầy đủ Cô Dâu</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.couple.brideFullName}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        couple: { ...p.couple, brideFullName: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Thứ bậc Cô Dâu</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.couple.brideRole}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        couple: { ...p.couple, brideRole: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            {/* Layout Mode & Cover & Audio & Security */}
            <div className="rounded-2xl border border-[#7c6a60]/20 bg-[#f6eadd]/60 p-5">
              <h3 className="font-eb text-xl font-bold text-[#7c6a60] mb-4">
                Bố cục Lễ Cưới, Nhạc Nền &amp; Bảo Mật
              </h3>

              {/* Layout mode selector for the 2 Ceremony Cards (Req 1) */}
              <div className="mb-5">
                <FieldLabel>Kiểu hiển thị 2 khối Thông tin Lễ cưới (Desktop)</FieldLabel>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        general: { ...p.general, ceremonyLayoutMode: 'parallel' },
                      }))
                    }
                    className={`rounded-xl border p-3.5 text-left transition ${
                      draft.general.ceremonyLayoutMode === 'parallel'
                        ? 'border-[#7c6a60] bg-[#7c6a60] text-white shadow'
                        : 'border-[#7c6a60]/30 bg-white text-[#7c6a60]'
                    }`}
                  >
                    <p className="text-sm font-semibold">Hiển thị Song song (2 cột)</p>
                    <p className="text-xs opacity-80 mt-0.5">
                      Nhà Trai &amp; Nhà Gái đứng cạnh nhau trên máy tính, xếp dọc trên điện thoại
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      updateDraft((p) => ({
                        ...p,
                        general: { ...p.general, ceremonyLayoutMode: 'stacked' },
                      }))
                    }
                    className={`rounded-xl border p-3.5 text-left transition ${
                      draft.general.ceremonyLayoutMode === 'stacked'
                        ? 'border-[#7c6a60] bg-[#7c6a60] text-white shadow'
                        : 'border-[#7c6a60]/30 bg-white text-[#7c6a60]'
                    }`}
                  >
                    <p className="text-sm font-semibold">Hiển thị Nối tiếp (Xếp dọc)</p>
                    <p className="text-xs opacity-80 mt-0.5">
                      Nhà Trai ở trên, Nhà Gái nối tiếp bên dưới trên cả máy tính và điện thoại
                    </p>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <FieldLabel>Ngày hiển thị ngoài bìa thiệp</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.general.coverDateDisplay}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        general: { ...p.general, coverDateDisplay: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Link file nhạc nền (.mp3)</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.general.musicUrl}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        general: { ...p.general, musicUrl: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Tiêu đề Tab trình duyệt (SEO Title)</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.general.siteTitle}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        general: { ...p.general, siteTitle: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Mã PIN bảo vệ trang /admin</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.general.adminPin}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        general: { ...p.general, adminPin: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Lời mời mở đầu mặc định (khi mở link gốc)</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.general.defaultGuestPrefix}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        general: { ...p.general, defaultGuestPrefix: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Tên khách mặc định (khi chưa có ?k=...)</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.general.defaultGuestName}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        general: { ...p.general, defaultGuestName: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="md:col-span-2">
                  <FieldLabel>Lời cảm ơn cuối trang (Footer)</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.general.footerMessage}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        general: { ...p.general, footerMessage: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            {/* Formal Ceremony Time & Date (Thông tin nghi thức đầu thiệp - Ảnh 1) */}
            <div className="rounded-2xl border border-[#7c6a60]/20 bg-[#f6eadd]/60 p-5">
              <h3 className="font-eb text-xl font-bold text-[#7c6a60] mb-4">
                Thông tin Nghi thức Lễ cưới (Phần báo tin đầu thiệp)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <FieldLabel>Tiêu đề nghi thức</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.families.formalCeremonyHeading}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        families: { ...p.families, formalCeremonyHeading: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Nơi cử hành (VD: TƯ GIA)</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.families.formalCeremonyPlace}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        families: { ...p.families, formalCeremonyPlace: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Giờ cử hành lễ</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.families.formalCeremonyTime}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        families: { ...p.families, formalCeremonyTime: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Thứ (VD: THỨ BẢY)</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.families.formalCeremonyWeekday}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        families: { ...p.families, formalCeremonyWeekday: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Ngày (VD: 03)</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.families.formalCeremonyDay}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        families: { ...p.families, formalCeremonyDay: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Tháng (VD: THÁNG 01)</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.families.formalCeremonyMonth}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        families: { ...p.families, formalCeremonyMonth: e.target.value },
                      }))
                    }
                  />
                </div>
                <div>
                  <FieldLabel>Năm</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.families.formalCeremonyYear}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        families: { ...p.families, formalCeremonyYear: e.target.value },
                      }))
                    }
                  />
                </div>
                <div className="sm:col-span-2">
                  <FieldLabel>Ngày Âm lịch</FieldLabel>
                  <input
                    className={inputClass}
                    value={draft.families.formalCeremonyLunar}
                    onChange={(e) =>
                      updateDraft((p) => ({
                        ...p,
                        families: { ...p.families, formalCeremonyLunar: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-300 px-4 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Khôi phục toàn bộ dữ liệu mặc định
              </button>
            </div>
          </div>
        )}

        {activeTab === 'groom' &&
          renderPartyEditor('groomParty', 'groom', 'groomParents', 'Nhà Trai')}

        {activeTab === 'bride' &&
          renderPartyEditor('brideParty', 'bride', 'brideParents', 'Nhà Gái')}

        {activeTab === 'album' && (
          <div className="space-y-6">
            {/* Hero Polaroid Photo */}
            <div className="rounded-2xl border border-[#7c6a60]/20 bg-[#f6eadd]/60 p-5">
              <h3 className="font-eb text-xl font-bold text-[#7c6a60] mb-4">
                Ảnh đại diện Polaroid đầu trang (Hero)
              </h3>
              <div className="flex flex-col sm:flex-row gap-4 items-center">
                <img
                  src={draft.couple.heroPhotoUrl}
                  alt="Hero Preview"
                  className="h-36 w-28 rounded-xl object-cover border border-[#7c6a60]/30"
                />
                <div className="flex-1 w-full space-y-3">
                  <div>
                    <FieldLabel>Đường dẫn ảnh Hero</FieldLabel>
                    <input
                      className={inputClass}
                      value={draft.couple.heroPhotoUrl}
                      onChange={(e) =>
                        updateDraft((p) => ({
                          ...p,
                          couple: { ...p.couple, heroPhotoUrl: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#7c6a60]/40 bg-white px-4 py-2 text-xs font-medium text-[#7c6a60] hover:bg-[#7c6a60]/10">
                    <ImagePlus className="h-4 w-4" />
                    Tải ảnh từ máy tính (tự nén WebP)
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const dataUrl = await compressImageToWebpDataUrl(file);
                        updateDraft((p) => ({
                          ...p,
                          couple: { ...p.couple, heroPhotoUrl: dataUrl },
                        }));
                      }}
                    />
                  </label>
                </div>
              </div>
            </div>

            {/* Album List */}
            <div className="rounded-2xl border border-[#7c6a60]/20 bg-[#f6eadd]/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <h3 className="font-eb text-xl font-bold text-[#7c6a60]">
                  Danh sách Ảnh Album ({draft.album.photos.length} ảnh)
                </h3>
                <div className="flex gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#7c6a60]/40 bg-white px-3 py-2 text-xs font-medium text-[#7c6a60] hover:bg-[#7c6a60]/10">
                    <ImagePlus className="h-4 w-4" />
                    Upload ảnh mới
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const dataUrl = await compressImageToWebpDataUrl(file);
                        const nextPhoto: AlbumPhoto = {
                          id: `p_${Date.now()}`,
                          url: dataUrl,
                          caption: file.name,
                          aspectRatio: 0.707031,
                        };
                        updateDraft((p) => ({
                          ...p,
                          album: { ...p.album, photos: [...p.album.photos, nextPhoto] },
                        }));
                      }}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      const nextPhoto: AlbumPhoto = {
                        id: `p_${Date.now()}`,
                        url: '/assets/photos/photo-1.webp',
                        caption: `Ảnh cưới ${draft.album.photos.length + 1}`,
                        aspectRatio: 0.707031,
                      };
                      updateDraft((p) => ({
                        ...p,
                        album: { ...p.album, photos: [...p.album.photos, nextPhoto] },
                      }));
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#7c6a60] px-3 py-2 text-xs font-medium text-white"
                  >
                    <Plus className="h-4 w-4" />
                    Thêm ô ảnh URL
                  </button>
                </div>
              </div>

              <div className="space-y-3">
                {draft.album.photos.map((photo, idx) => (
                  <div
                    key={photo.id}
                    className="flex flex-col sm:flex-row items-center gap-3 rounded-xl border border-[#7c6a60]/20 bg-white p-3"
                  >
                    <img
                      src={photo.url}
                      alt={photo.caption}
                      className="h-20 w-16 shrink-0 rounded-lg object-cover border border-[#7c6a60]/20"
                    />
                    <div className="grid flex-1 w-full grid-cols-1 sm:grid-cols-3 gap-2">
                      <div className="sm:col-span-2">
                        <FieldLabel>Link / DataURL ảnh #{idx + 1}</FieldLabel>
                        <input
                          className={inputClass}
                          value={photo.url}
                          onChange={(e) => {
                            const next = [...draft.album.photos];
                            next[idx] = { ...next[idx], url: e.target.value };
                            updateDraft((p) => ({ ...p, album: { ...p.album, photos: next } }));
                          }}
                        />
                      </div>
                      <div>
                        <FieldLabel>Tỉ lệ khung</FieldLabel>
                        <select
                          className={inputClass}
                          value={photo.aspectRatio > 1 ? '1.2' : '0.707031'}
                          onChange={(e) => {
                            const next = [...draft.album.photos];
                            next[idx] = { ...next[idx], aspectRatio: Number(e.target.value) };
                            updateDraft((p) => ({ ...p, album: { ...p.album, photos: next } }));
                          }}
                        >
                          <option value="0.707031">Ảnh dọc (3:4)</option>
                          <option value="1.2">Ảnh ngang (6:5)</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => {
                          const next = [...draft.album.photos];
                          [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                          updateDraft((p) => ({ ...p, album: { ...p.album, photos: next } }));
                        }}
                        className="rounded-lg p-2 text-[#7c6a60] hover:bg-[#f6eadd] disabled:opacity-30"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === draft.album.photos.length - 1}
                        onClick={() => {
                          const next = [...draft.album.photos];
                          [next[idx + 1], next[idx]] = [next[idx], next[idx + 1]];
                          updateDraft((p) => ({ ...p, album: { ...p.album, photos: next } }));
                        }}
                        className="rounded-lg p-2 text-[#7c6a60] hover:bg-[#f6eadd] disabled:opacity-30"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const next = draft.album.photos.filter((_, i) => i !== idx);
                          updateDraft((p) => ({ ...p, album: { ...p.album, photos: next } }));
                        }}
                        className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'schedule' && (
          <div className="space-y-6">
            {/* Schedule Editor */}
            <div className="rounded-2xl border border-[#7c6a60]/20 bg-[#f6eadd]/60 p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-eb text-xl font-bold text-[#7c6a60]">Lịch trình ngày cưới</h3>
                <button
                  type="button"
                  onClick={() =>
                    updateDraft((p) => ({
                      ...p,
                      schedule: {
                        ...p.schedule,
                        milestones: [
                          ...p.schedule.milestones,
                          { id: `s_${Date.now()}`, time: '21:00', title: 'Hoạt động mới' },
                        ],
                      },
                    }))
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#7c6a60] px-3 py-2 text-xs font-medium text-white"
                >
                  <Plus className="h-4 w-4" />
                  Thêm mốc giờ
                </button>
              </div>
              <div className="space-y-3">
                {draft.schedule.milestones.map((m, idx) => (
                  <div
                    key={m.id}
                    className="grid grid-cols-1 sm:grid-cols-[120px_1fr_180px_44px] gap-2 items-center rounded-xl bg-white p-3 border border-[#7c6a60]/20"
                  >
                    <input
                      className={inputClass}
                      value={m.time}
                      onChange={(e) => {
                        const next = [...draft.schedule.milestones];
                        next[idx] = { ...next[idx], time: e.target.value };
                        updateDraft((p) => ({ ...p, schedule: { ...p.schedule, milestones: next } }));
                      }}
                    />
                    <input
                      className={inputClass}
                      value={m.title}
                      onChange={(e) => {
                        const next = [...draft.schedule.milestones];
                        next[idx] = { ...next[idx], title: e.target.value };
                        updateDraft((p) => ({ ...p, schedule: { ...p.schedule, milestones: next } }));
                      }}
                    />
                    <select
                      className={inputClass}
                      value={m.iconUrl || ''}
                      onChange={(e) => {
                        const next = [...draft.schedule.milestones];
                        next[idx] = { ...next[idx], iconUrl: e.target.value || undefined };
                        updateDraft((p) => ({ ...p, schedule: { ...p.schedule, milestones: next } }));
                      }}
                    >
                      <option value="">Không có icon</option>
                      <option value="/assets/theme/gate.webp">Cổng hoa</option>
                      <option value="/assets/theme/cake.webp">Bánh cưới</option>
                      <option value="/assets/theme/water.webp">Ly rượu</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        const next = draft.schedule.milestones.filter((_, i) => i !== idx);
                        updateDraft((p) => ({ ...p, schedule: { ...p.schedule, milestones: next } }));
                      }}
                      className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            {/* RSVP Guest List */}
            <div className="rounded-2xl border border-[#7c6a60]/20 bg-[#f6eadd]/60 p-5">
              <h3 className="font-eb text-xl font-bold text-[#7c6a60] mb-3">
                Danh sách Khách Xác nhận tham dự ({rsvpList.length})
              </h3>
              {rsvpList.length === 0 ? (
                <p className="text-sm text-[#918077]">Chưa có khách mời nào xác nhận trên trình duyệt này.</p>
              ) : (
                <div className="space-y-2">
                  {rsvpList.map((r) => (
                    <div
                      key={r.id}
                      className="flex items-center justify-between gap-3 rounded-xl bg-white p-3 border border-[#7c6a60]/20"
                    >
                      <div>
                        <p className="text-sm font-semibold text-[#7c6a60]">
                          {r.name} •{' '}
                          <span className={r.attending ? 'text-emerald-700' : 'text-rose-600'}>
                            {r.attending ? `Tham dự (${r.guestCount} người)` : 'Không tham dự'}
                          </span>
                        </p>
                        <p className="text-xs text-[#918077]">
                          Khách: {r.side === 'groom' ? 'Nhà Trai' : r.side === 'bride' ? 'Nhà Gái' : 'Cả hai bên'}{' '}
                          {r.note ? `— "${r.note}"` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => deleteRsvp(r.id, activePin)}
                        className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Wishes Management */}
            <div className="rounded-2xl border border-[#7c6a60]/20 bg-[#f6eadd]/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h3 className="font-eb text-xl font-bold text-[#7c6a60]">
                  Sổ lưu bút ({wishes.length} lời chúc)
                </h3>
                {wishes.length > 0 && (
                  <button
                    type="button"
                    onClick={async () => {
                      if (window.confirm(`Xóa toàn bộ ${wishes.length} lời chúc hiện tại trên cả máy và Cloud?`)) {
                        await clearAllWishes(activePin);
                        showToast('Đã xóa toàn bộ lời chúc!');
                      }
                    }}
                    className="rounded-xl border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50"
                  >
                    Xóa toàn bộ lời chúc
                  </button>
                )}
              </div>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {wishes.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-start justify-between gap-3 rounded-xl bg-white p-3 border border-[#7c6a60]/20"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#7c6a60]">
                        {w.name}{' '}
                        <span className="text-xs font-normal text-[#918077]">({w.timestamp})</span>
                      </p>
                      <p className="text-xs text-[#7c6a60]/90 mt-0.5">{w.message}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteWish(w.id, activePin)}
                      className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'guests' && (
          <GuestListManager
            guests={draft.guests || []}
            onChange={(nextGuests) =>
              updateDraft((p) => ({
                ...p,
                guests: nextGuests,
              }))
            }
            coupleShortTitle={`${draft.couple.groomShortName} & ${draft.couple.brideShortName}`}
          />
        )}

        {activeTab === 'gifts' && (
          <div className="space-y-6">
            {renderGiftEditor('groom', 'Tài khoản Mừng Cưới - Chú Rể')}
            {renderGiftEditor('bride', 'Tài khoản Mừng Cưới - Cô Dâu')}
          </div>
        )}
      </main>
    </div>
  );
};
