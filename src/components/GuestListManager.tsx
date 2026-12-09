import React, { useRef, useState } from 'react';
import {
  Check,
  ClipboardPaste,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  buildGuestInviteLink,
  buildGuestZaloMessage,
  downloadGuestTemplateExcel,
  exportGuestsWithLinksExcel,
  generateUniqueGuestCode,
  parseGuestsFromExcelFile,
  parseGuestsFromPastedText,
} from '../lib/guestExcelUtils';
import { GuestInviteItem, PartySession } from '../types/wedding';

interface GuestListManagerProps {
  guests: GuestInviteItem[];
  onChange: (nextGuests: GuestInviteItem[]) => void;
  coupleShortTitle: string;
  previewDraftId?: string;
}

const inputClass =
  'w-full rounded-xl border border-[#7c6a60]/30 bg-white px-3 py-2 text-sm text-[#4a3d36] placeholder-[#918077]/60 focus:border-[#7c6a60] focus:outline-none';

export const GuestListManager: React.FC<GuestListManagerProps> = ({
  guests,
  onChange,
  coupleShortTitle,
  previewDraftId,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [replaceExisting, setReplaceExisting] = useState(false);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteText, setPasteText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [newSalutation, setNewSalutation] = useState('Bạn');
  const [newName, setNewName] = useState('');
  const [newCompanion, setNewCompanion] = useState('');
  const [newSide, setNewSide] = useState<'groom' | 'bride' | 'both'>('both');
  const [newSession, setNewSession] = useState<PartySession>('morning');

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const origin = window.location.origin;

  const handleExcelUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const baseList = replaceExisting ? [] : guests;
      const imported = await parseGuestsFromExcelFile(file, baseList);
      if (imported.length === 0) {
        showNotice('Không tìm thấy dòng khách mời hợp lệ trong file Excel.');
      } else {
        onChange([...baseList, ...imported]);
        showNotice(`Đã nhập thành công ${imported.length} khách mời từ file Excel!`);
      }
    } catch {
      showNotice('Không thể đọc file Excel. Vui lòng dùng file theo Template mẫu.');
    }
    e.target.value = '';
  };

  const handlePasteImport = () => {
    if (!pasteText.trim()) return;
    const baseList = replaceExisting ? [] : guests;
    const imported = parseGuestsFromPastedText(pasteText, baseList);
    if (imported.length === 0) {
      showNotice('Không nhận diện được tên khách từ nội dung đã dán.');
      return;
    }
    onChange([...baseList, ...imported]);
    setPasteText('');
    setShowPasteBox(false);
    showNotice(`Đã thêm ${imported.length} khách mời từ nội dung dán!`);
  };

  const handleAddSingle = () => {
    if (!newName.trim()) return;
    const used = new Set(guests.map((g) => g.code.toLowerCase()));
    const code = generateUniqueGuestCode(used);
    onChange([
      {
        code,
        salutation: newSalutation.trim(),
        name: newName.trim(),
        companion: newCompanion.trim(),
        side: newSide,
        session: newSession,
      },
      ...guests,
    ]);
    setNewName('');
    setNewCompanion('');
    showNotice(`Đã thêm khách mời "${newName.trim()}" với mã ?k=${code}`);
  };

  const handleCopy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore
    }
  };

  const filteredGuests = guests.filter((g) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      g.name.toLowerCase().includes(q) ||
      g.salutation.toLowerCase().includes(q) ||
      g.code.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-4">
      {/* Toolbar: Download Template, Import Excel, Paste Excel, Export Links */}
      <div className="rounded-xl border border-[#7c6a60]/20 bg-[#fff7f3] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-eb text-xl font-bold text-[#7c6a60]">
              Danh sách Khách mời Cá nhân hóa ({guests.length} khách)
            </h3>
            <p className="text-xs text-[#918077]">
              Mỗi khách sẽ có một mã link ngắn riêng (<code>/?k=mã</code>) để hiển thị tên trên thiệp &amp; tự điền RSVP.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => downloadGuestTemplateExcel()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#7c6a60]/35 bg-white px-3.5 py-2 text-xs font-semibold text-[#7c6a60] hover:bg-[#f6eadd]"
          >
            <FileSpreadsheet className="h-4 w-4 text-emerald-700" />
            Tải Template Excel mẫu (.xlsx)
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleExcelUpload}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#7c6a60] px-3.5 py-2 text-xs font-semibold text-white shadow hover:bg-[#695950]"
          >
            <Upload className="h-4 w-4" />
            Import từ Excel / CSV
          </button>

          <button
            type="button"
            onClick={() => setShowPasteBox((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#7c6a60]/35 bg-white px-3.5 py-2 text-xs font-medium text-[#7c6a60] hover:bg-[#f6eadd]"
          >
            <ClipboardPaste className="h-4 w-4" />
            Dán nhanh từ Excel
          </button>

          {guests.length > 0 && (
            <button
              type="button"
              onClick={() => exportGuestsWithLinksExcel(guests, origin, coupleShortTitle)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600/40 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
            >
              <Download className="h-4 w-4" />
              Xuất Excel kèm {guests.length} Link mời (.xlsx)
            </button>
          )}
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-[#7c6a60] cursor-pointer">
          <input
            type="checkbox"
            checked={replaceExisting}
            onChange={(e) => setReplaceExisting(e.target.checked)}
            className="accent-[#7c6a60]"
          />
          Thay thế toàn bộ danh sách cũ khi Import Excel / Dán mới (bỏ chọn sẽ thêm nối tiếp)
        </label>

        {notice && (
          <div className="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-800">
            {notice}
          </div>
        )}

        {/* Paste from Excel Box */}
        {showPasteBox && (
          <div className="rounded-xl border border-[#7c6a60]/25 bg-white p-3 space-y-2">
            <p className="text-xs text-[#918077]">
              Copy các dòng từ Excel (theo thứ tự cột: <strong>Xưng hô | Tên khách mời | Đi kèm | Khách bên | Phiên mời</strong> hoặc chỉ cột <strong>Tên khách mời</strong>) rồi dán vào đây:
            </p>
            <textarea
              rows={5}
              value={pasteText}
              onChange={(e) => setPasteText(e.target.value)}
              placeholder={"Anh\tNguyễn Minh Tuấn\t& Người thương\tNhà Trai\tMời Sáng\nChị\tTrần Lan Anh\t& Gia đình\tNhà Gái\tMời Tối"}
              className={inputClass}
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowPasteBox(false)}
                className="rounded-xl px-3 py-1.5 text-xs text-[#918077] hover:bg-stone-100"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={handlePasteImport}
                className="rounded-xl bg-[#7c6a60] px-4 py-1.5 text-xs font-semibold text-white"
              >
                Nhập danh sách đã dán
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Add Single Guest Row */}
      <div className="rounded-xl border border-[#7c6a60]/20 bg-white p-3.5">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#7c6a60] mb-2">
          Thêm nhanh từng khách
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-[95px_1fr_140px_115px_110px_auto] gap-2">
          <input
            className={inputClass}
            placeholder="Xưng hô (Anh/Chị)"
            value={newSalutation}
            onChange={(e) => setNewSalutation(e.target.value)}
          />
          <input
            className={inputClass}
            placeholder="Tên khách mời (VD: Nguyễn Minh Tuấn)"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddSingle();
              }
            }}
          />
          <input
            className={inputClass}
            placeholder="Đi kèm (& Người thương)"
            value={newCompanion}
            onChange={(e) => setNewCompanion(e.target.value)}
          />
          <select
            className={inputClass}
            value={newSide}
            onChange={(e) => setNewSide(e.target.value as 'groom' | 'bride' | 'both')}
          >
            <option value="groom">Nhà Trai</option>
            <option value="bride">Nhà Gái</option>
            <option value="both">Cả hai bên</option>
          </select>
          <select
            className={inputClass}
            value={newSession}
            onChange={(e) => setNewSession(e.target.value as PartySession)}
            title="Chọn phiên tiệc hiển thị trên thiệp của khách"
          >
            <option value="morning">Mời Sáng</option>
            <option value="evening">Mời Tối</option>
          </select>
          <button
            type="button"
            onClick={handleAddSingle}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#7c6a60] px-4 py-2 text-xs font-semibold text-white hover:bg-[#695950]"
          >
            <Plus className="h-4 w-4" />
            Thêm
          </button>
        </div>
      </div>

      {/* Search & Table */}
      <div className="rounded-xl border border-[#7c6a60]/20 bg-white overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 px-3.5 py-2.5 bg-[#fff7f3]/70">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#918077]" />
            <input
              className="w-full rounded-lg border border-[#7c6a60]/25 bg-white py-1.5 pl-8 pr-3 text-xs focus:border-[#7c6a60] focus:outline-none"
              placeholder="Tìm tên khách hoặc mã (?k=...)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          {guests.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (window.confirm(`Xóa toàn bộ ${guests.length} khách mời hiện tại?`)) {
                  onChange([]);
                }
              }}
              className="text-xs text-rose-600 hover:underline"
            >
              Xóa tất cả
            </button>
          )}
        </div>

        <div className="max-h-96 overflow-y-auto divide-y divide-stone-100">
          {filteredGuests.length === 0 ? (
            <p className="p-6 text-center text-xs text-[#918077]">
              Chưa có khách mời nào phù hợp. Hãy tải Template Excel mẫu hoặc thêm khách ở trên.
            </p>
          ) : (
            filteredGuests.map((g) => {
              const realIdx = guests.findIndex((item) => item.code === g.code);
              const inviteLink = buildGuestInviteLink(origin, g.code);
              const zaloMsg = buildGuestZaloMessage(g, inviteLink, coupleShortTitle);
              const previewUrl = previewDraftId
                ? `${origin}/?previewDraft=${previewDraftId}&k=${encodeURIComponent(g.code)}`
                : `${origin}/?k=${encodeURIComponent(g.code)}&open=1`;

              return (
                <div
                  key={g.code}
                  className="grid grid-cols-1 md:grid-cols-[75px_90px_1fr_130px_105px_100px_auto] items-center gap-2 p-3 hover:bg-[#fff7f3]/50"
                >
                  <span className="inline-flex items-center justify-center rounded-lg bg-[#f6eadd] px-2 py-1 font-mono text-xs font-semibold text-[#7c6a60]">
                    ?k={g.code}
                  </span>

                  <input
                    className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs"
                    value={g.salutation}
                    placeholder="Xưng hô"
                    onChange={(e) => {
                      const next = [...guests];
                      next[realIdx] = { ...next[realIdx], salutation: e.target.value };
                      onChange(next);
                    }}
                  />

                  <input
                    className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs font-medium"
                    value={g.name}
                    placeholder="Tên khách mời"
                    onChange={(e) => {
                      const next = [...guests];
                      next[realIdx] = { ...next[realIdx], name: e.target.value };
                      onChange(next);
                    }}
                  />

                  <input
                    className="rounded-lg border border-stone-200 px-2.5 py-1.5 text-xs"
                    value={g.companion || ''}
                    placeholder="Đi kèm (& Gia đình...)"
                    onChange={(e) => {
                      const next = [...guests];
                      next[realIdx] = { ...next[realIdx], companion: e.target.value };
                      onChange(next);
                    }}
                  />

                  <select
                    className="rounded-lg border border-stone-200 px-2 py-1.5 text-xs"
                    value={g.side}
                    onChange={(e) => {
                      const next = [...guests];
                      next[realIdx] = {
                        ...next[realIdx],
                        side: e.target.value as 'groom' | 'bride' | 'both',
                      };
                      onChange(next);
                    }}
                  >
                    <option value="groom">Nhà Trai</option>
                    <option value="bride">Nhà Gái</option>
                    <option value="both">Cả hai bên</option>
                  </select>

                  <select
                    className={`rounded-lg border px-2 py-1.5 text-xs font-medium ${
                      g.session === 'evening'
                        ? 'border-amber-300 bg-amber-50 text-amber-900'
                        : 'border-stone-200 bg-white text-[#4a3d36]'
                    }`}
                    value={g.session || 'morning'}
                    onChange={(e) => {
                      const next = [...guests];
                      next[realIdx] = {
                        ...next[realIdx],
                        session: e.target.value as PartySession,
                      };
                      onChange(next);
                    }}
                    title="Thiệp của khách sẽ chỉ hiển thị tiệc Sáng hoặc Tối tương ứng"
                  >
                    <option value="morning">Mời Sáng</option>
                    <option value="evening">Mời Tối</option>
                  </select>

                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => handleCopy(inviteLink, `link-${g.code}`)}
                      title="Copy Link riêng"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#7c6a60]/30 px-2.5 py-1.5 text-[11px] font-medium text-[#7c6a60] hover:bg-[#f6eadd]"
                    >
                      {copiedKey === `link-${g.code}` ? (
                        <Check className="h-3 w-3 text-emerald-600" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      Link
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(zaloMsg, `zalo-${g.code}`)}
                      title="Copy cả lời mời + Link để gửi Zalo"
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-600/30 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
                    >
                      {copiedKey === `zalo-${g.code}` ? (
                        <Check className="h-3 w-3" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      Zalo
                    </button>

                    <a
                      href={previewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Xem thiệp của vị khách này"
                      className="rounded-lg p-1.5 text-[#7c6a60] hover:bg-[#f6eadd]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>

                    <button
                      type="button"
                      onClick={() => onChange(guests.filter((item) => item.code !== g.code))}
                      title="Xóa khách"
                      className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
