import React, { useEffect, useState } from 'react';
import { AlertTriangle, Minus, Plus, X } from 'lucide-react';
import { useWeddingData } from '../context/WeddingDataContext';

interface RsvpModalProps {
  open: boolean;
  defaultSide: 'groom' | 'bride' | 'both';
  defaultGuestName?: string;
  guestCode?: string;
  onClose: () => void;
}

export const RsvpModal: React.FC<RsvpModalProps> = ({
  open,
  defaultSide,
  defaultGuestName = '',
  guestCode,
  onClose,
}) => {
  const { findExistingRsvp, syncGuestRsvpFromCloud, addRsvp } = useWeddingData();

  const [name, setName] = useState(defaultGuestName);
  const [attending, setAttending] = useState<boolean>(true);
  const [guestCount, setGuestCount] = useState<number>(1);
  const [side, setSide] = useState<'groom' | 'bride' | 'both'>(defaultSide);
  const [note, setNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [doneState, setDoneState] = useState<{ updated: boolean } | null>(null);

  const existingRecord = name.trim() ? findExistingRsvp(name, guestCode) : undefined;

  useEffect(() => {
    if (!open) return;
    setSide(defaultSide);
    setName(defaultGuestName);
    setDoneState(null);

    const applyExisting = (rec: ReturnType<typeof findExistingRsvp>) => {
      if (rec) {
        setAttending(rec.attending);
        setGuestCount(rec.guestCount > 0 ? rec.guestCount : 1);
        setSide(rec.side);
        setNote(rec.note || '');
      } else {
        setAttending(true);
        setGuestCount(1);
        setNote('');
      }
    };

    const existing = defaultGuestName.trim()
      ? findExistingRsvp(defaultGuestName, guestCode)
      : undefined;
    applyExisting(existing);

    let cancelled = false;
    if (defaultGuestName.trim() || guestCode?.trim()) {
      syncGuestRsvpFromCloud(defaultGuestName, guestCode).then((cloudRec) => {
        if (!cancelled && cloudRec) {
          applyExisting(cloudRec);
        }
      });
    }
    return () => {
      cancelled = true;
    };
  }, [defaultSide, defaultGuestName, guestCode, open]);

  // Debounced single-row lookup when a guest manually types a different name on public invite
  useEffect(() => {
    if (!open) return;
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed === defaultGuestName.trim()) return;
    const timer = setTimeout(() => {
      syncGuestRsvpFromCloud(trimmed, guestCode);
    }, 500);
    return () => clearTimeout(timer);
  }, [name, guestCode, open, defaultGuestName]);

  if (!open) return null;

  const sideLabel = (s: 'groom' | 'bride' | 'both') =>
    s === 'groom' ? 'Nhà Trai' : s === 'bride' ? 'Nhà Gái' : 'Cả hai bên';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || submitting) return;
    setSubmitting(true);
    try {
      const res = await addRsvp({
        name: name.trim(),
        guestCode,
        attending,
        guestCount: attending ? guestCount : 0,
        side,
        note: note.trim(),
      });
      setDoneState({ updated: res.updatedExisting });
      setTimeout(() => {
        setDoneState(null);
        onClose();
      }, 3500);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-modal-in relative w-full max-w-md rounded-2xl bg-white p-6 text-left shadow-2xl max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-3 border-b border-stone-200">
          <h3 className="font-eb text-2xl font-semibold text-[#7c6a60]">
            Xác nhận tham dự
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1 text-stone-500 hover:bg-stone-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {doneState ? (
          <div className="py-10 text-center space-y-4">
            <div>
              <p className="font-eb text-xl font-semibold text-emerald-700">
                {doneState.updated
                  ? 'Đã cập nhật lại xác nhận tham dự!'
                  : 'Cảm ơn bạn đã xác nhận!'}
              </p>
              <p className="mt-1 text-sm text-stone-500">
                {doneState.updated
                  ? 'Số lượng tham dự mới đã được ghi đè thay thế bản cũ (không bị cộng dồn).'
                  : 'Gia đình rất hân hạnh được đón tiếp bạn.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setDoneState(null);
                onClose();
              }}
              className="rounded-full border border-stone-300 px-5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50"
            >
              Đóng
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            {/* Duplicate Registration Warning (Anti-Stacking) */}
            {existingRecord && (
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-900 space-y-1">
                <div className="flex items-center gap-1.5 font-semibold">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700" />
                  <span>Bạn đã đăng ký xác nhận tham dự trước đó!</span>
                </div>
                <p>
                  Thông tin đã ghi nhận:{' '}
                  <strong>
                    {existingRecord.attending
                      ? `Tham dự (${existingRecord.guestCount} người)`
                      : 'Không tham dự'}
                  </strong>{' '}
                  • Khách: <strong>{sideLabel(existingRecord.side)}</strong>
                </p>
                <p className="text-[11px] text-amber-800">
                  Nếu muốn thay đổi số người tham dự, bạn chỉ cần sửa lại bên dưới và bấm cập nhật — hệ thống sẽ <strong>ghi đè bản cũ, không bị cộng dồn</strong>.
                </p>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">
                Tên của bạn *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập tên của bạn"
                className="w-full rounded-xl border border-stone-300 px-3.5 py-2.5 text-sm text-stone-800 focus:border-[#7c6a60] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">
                Bạn là khách mời của bên nào?
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'groom', label: 'Nhà Trai' },
                  { id: 'bride', label: 'Nhà Gái' },
                  { id: 'both', label: 'Cả hai bên' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSide(opt.id as 'groom' | 'bride' | 'both')}
                    className={`rounded-xl border px-2 py-2 text-xs font-medium transition ${
                      side === opt.id
                        ? 'border-[#7c6a60] bg-[#7c6a60] text-white'
                        : 'border-stone-200 text-stone-600 hover:bg-stone-50'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <label
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                  attending
                    ? 'border-emerald-500 bg-emerald-50/50 text-emerald-700'
                    : 'border-stone-200 text-stone-700'
                }`}
              >
                <input
                  type="radio"
                  name="rsvp_attend"
                  checked={attending}
                  onChange={() => setAttending(true)}
                  className="accent-emerald-600"
                />
                <span className="text-sm font-medium">Tôi sẽ đến</span>
              </label>

              <label
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition ${
                  !attending
                    ? 'border-rose-400 bg-rose-50/50 text-rose-700'
                    : 'border-stone-200 text-stone-700'
                }`}
              >
                <input
                  type="radio"
                  name="rsvp_attend"
                  checked={!attending}
                  onChange={() => setAttending(false)}
                  className="accent-rose-600"
                />
                <span className="text-sm font-medium">Rất tiếc, tôi không thể đến</span>
              </label>
            </div>

            {attending && (
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  Số lượng khách (bao gồm bạn)
                </label>
                <div className="inline-flex items-center gap-4 rounded-xl border border-stone-200 px-3 py-1.5">
                  <button
                    type="button"
                    onClick={() => setGuestCount((c) => Math.max(1, c - 1))}
                    className="rounded-lg p-1 text-stone-600 hover:bg-stone-100"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                  <span className="w-6 text-center font-semibold text-stone-800">
                    {guestCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setGuestCount((c) => Math.min(20, c + 1))}
                    className="rounded-lg p-1 text-stone-600 hover:bg-stone-100"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">
                Lời nhắn cho cô dâu chú rể
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Gửi lời chúc hoặc ghi chú tham dự..."
                className="w-full rounded-xl border border-stone-300 p-3 text-sm text-stone-800 focus:border-[#7c6a60] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full rounded-full py-2.5 text-sm font-semibold text-white shadow transition disabled:opacity-60 ${
                existingRecord
                  ? 'bg-amber-700 hover:bg-amber-800'
                  : 'bg-[#7c6a60] hover:bg-[#695950]'
              }`}
            >
              {submitting
                ? 'Đang lưu...'
                : existingRecord
                ? 'Cập nhật / Ghi đè xác nhận'
                : 'Gửi xác nhận'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
