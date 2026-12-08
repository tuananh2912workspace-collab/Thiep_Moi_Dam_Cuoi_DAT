import React, { useEffect, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { RsvpRecord } from '../types/wedding';

interface RsvpModalProps {
  open: boolean;
  defaultSide: 'groom' | 'bride' | 'both';
  defaultGuestName?: string;
  onClose: () => void;
  onSubmit: (record: Omit<RsvpRecord, 'id' | 'createdAt'>) => void;
}

export const RsvpModal: React.FC<RsvpModalProps> = ({
  open,
  defaultSide,
  defaultGuestName = '',
  onClose,
  onSubmit,
}) => {
  const [name, setName] = useState(defaultGuestName);
  const [attending, setAttending] = useState<boolean>(true);
  const [guestCount, setGuestCount] = useState<number>(1);
  const [side, setSide] = useState<'groom' | 'bride' | 'both'>(defaultSide);
  const [note, setNote] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    setSide(defaultSide);
    if (defaultGuestName) {
      setName(defaultGuestName);
    }
    setDone(false);
  }, [defaultSide, defaultGuestName, open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit({
      name: name.trim(),
      attending,
      guestCount: attending ? guestCount : 0,
      side,
      note: note.trim(),
    });
    setDone(true);
    setTimeout(() => {
      setDone(false);
      setName('');
      setNote('');
      onClose();
    }, 1400);
  };

  return (
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="animate-modal-in relative w-full max-w-md rounded-2xl bg-white p-6 text-left shadow-2xl"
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

        {done ? (
          <div className="py-10 text-center">
            <p className="font-eb text-xl font-semibold text-emerald-700">
              Cảm ơn bạn đã xác nhận!
            </p>
            <p className="mt-1 text-sm text-stone-500">
              Gia đình rất hân hạnh được đón tiếp bạn.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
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
              className="w-full rounded-full bg-[#7c6a60] py-2.5 text-sm font-semibold text-white shadow transition hover:bg-[#695950]"
            >
              Gửi xác nhận
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
