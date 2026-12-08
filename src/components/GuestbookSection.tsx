import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { GuestbookWish } from '../types/wedding';

interface GuestbookSectionProps {
  title: string;
  wishes: GuestbookWish[];
  onAddWish: (name: string, message: string) => void;
}

const WISH_CATEGORIES = ['Tất cả', 'Bạn bè', 'Đồng nghiệp', 'Gia đình', 'Ngắn gọn', 'Trang trọng'] as const;

const SUGGESTED_WISHES: { category: string; text: string }[] = [
  {
    category: 'Bạn bè',
    text: 'Chúc hai bạn trăm năm hạnh phúc, mãi mãi yêu thương, thấu hiểu và đồng hành cùng nhau trên mọi chặng đường phía trước!',
  },
  {
    category: 'Bạn bè',
    text: 'Cuối cùng ngày này cũng tới! Chúc cô dâu xinh đẹp và chú rể phong độ sớm đón thiên thần nhỏ, gia đình lúc nào cũng rộn ràng tiếng cười.',
  },
  {
    category: 'Đồng nghiệp',
    text: 'Chúc mừng ngày trọng đại của hai bạn! Chúc cuộc sống hôn nhân luôn viên mãn, sự nghiệp thăng hoa và tổ ấm ngập tràn hạnh phúc.',
  },
  {
    category: 'Gia đình',
    text: 'Chúc hai con trăm năm tình viên mãn, bạc đầu nghĩa phu thê, thuận hòa ấm êm và mãi giữ trọn niềm vui như ngày đầu.',
  },
  {
    category: 'Ngắn gọn',
    text: 'Happy Wedding! Chúc hai bạn mãi hạnh phúc bên nhau trọn đời.',
  },
  {
    category: 'Trang trọng',
    text: 'Trân trọng gửi lời chúc mừng nồng nhiệt nhất đến hai gia đình và đôi tân lang tân nương. Chúc trăm năm hạnh phúc viên mãn!',
  },
];

export const GuestbookSection: React.FC<GuestbookSectionProps> = ({
  title,
  wishes,
  onAddWish,
}) => {
  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState(false);
  const [suggestOpen, setSuggestOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>('Tất cả');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;
    onAddWish(name, message);
    setName('');
    setMessage('');
    setSubmittedNotice(true);
    setTimeout(() => setSubmittedNotice(false), 3000);
  };

  const filteredSuggestions =
    activeCategory === 'Tất cả'
      ? SUGGESTED_WISHES
      : SUGGESTED_WISHES.filter((item) => item.category === activeCategory);

  return (
    <section className="relative z-10 px-4 py-12 md:py-16 overflow-hidden">
      <img
        src="/assets/theme/leaf-background.webp"
        alt=""
        className="pointer-events-none absolute left-[-14%] top-[-6%] w-[44%] rotate-[38deg] opacity-[0.1] select-none"
      />

      <h2 className="relative z-10 text-center font-['Times_New_Roman',serif] text-[20px] font-bold uppercase tracking-[0.03em] text-[#7c6a60]">
        {title}
      </h2>

      {/* Paper Note Form Wrapper */}
      <div className="relative mx-auto mt-6 w-full max-w-[650px]">
        <div
          className="relative mx-auto overflow-hidden rounded-xl px-6 py-8 md:px-14 md:py-12 shadow-[4px_4px_12px_rgba(0,0,0,0.16)] bg-cover bg-center"
          style={{
            backgroundImage: 'url(/assets/theme/paper-note.webp)',
            backgroundColor: '#f6eadd',
          }}
        >
          <form onSubmit={handleSubmit} className="relative z-10 mx-auto max-w-[320px] md:max-w-[400px] space-y-4">
            <div>
              <input
                type="text"
                required
                maxLength={500}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nhập tên*"
                className="w-full border-b border-[#7c6a60] bg-transparent py-2 font-baskerville text-sm md:text-base text-[#7c6a60] placeholder-[#918077] focus:outline-none"
              />
            </div>

            <div className="relative">
              <textarea
                required
                maxLength={10000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Nhập lời chúc*"
                className="h-[80px] md:h-[130px] w-full resize-none rounded-lg border border-[#7c6a60]/50 bg-white/35 p-3 pr-10 font-baskerville text-sm md:text-base text-[#7c6a60] placeholder-[#918077] focus:border-[#7c6a60] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSuggestOpen(true)}
                title="Gợi ý lời chúc"
                className="absolute right-2.5 bottom-2.5 flex h-8 w-8 items-center justify-center rounded-full text-[#7c6a60] transition hover:scale-105"
                style={{ backgroundColor: 'rgba(124, 106, 96, 0.14)' }}
              >
                <Sparkles className="h-4 w-4" />
              </button>
            </div>

            <div className="pt-1 text-center">
              <button
                type="submit"
                className="rounded-full bg-[#7c6a60] px-7 py-2.5 font-baskerville text-xs uppercase tracking-[0.12em] text-[#ded9d7] shadow transition hover:scale-[1.03]"
              >
                GỬI LỜI CHÚC
              </button>
              {submittedNotice && (
                <p className="mt-2 text-xs text-emerald-700 font-medium">
                  Cảm ơn bạn đã gửi lời chúc tới cô dâu &amp; chú rể!
                </p>
              )}
            </div>
          </form>
        </div>

        {/* Wishes Feed */}
        <div className="mx-auto mt-8 max-w-[540px] space-y-3 max-h-[420px] overflow-y-auto pr-1">
          {wishes.map((wish) => (
            <div
              key={wish.id}
              className="rounded-[8px] p-4 text-sm shadow-sm"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.58)',
                border: '1px solid rgba(124, 106, 96, 0.333)',
              }}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="font-eb text-base font-bold text-[#7c6a60]">{wish.name}</span>
                <span className="font-baskerville text-[11px] text-[#918077]">{wish.timestamp}</span>
              </div>
              <p className="font-baskerville text-sm leading-relaxed text-[#7c6a60]/90">
                {wish.message}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Suggested Wishes Modal */}
      {suggestOpen && (
        <div
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={() => setSuggestOpen(false)}
        >
          <div
            className="animate-modal-in w-full max-w-lg rounded-2xl bg-[#fff7f3] p-5 shadow-2xl border border-[#7c6a60]/25"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#7c6a60]/20">
              <h3 className="font-eb text-xl font-semibold text-[#7c6a60] flex items-center gap-2">
                <Sparkles className="h-5 w-5" />
                Lời chúc gợi ý cho bạn
              </h3>
              <button
                type="button"
                onClick={() => setSuggestOpen(false)}
                className="rounded-full p-1 text-[#7c6a60] hover:bg-[#7c6a60]/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {WISH_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
                    activeCategory === cat
                      ? 'border-[#7c6a60] bg-[#7c6a60] text-[#fff7f3]'
                      : 'border-[#7c6a60]/30 text-[#7c6a60] hover:bg-[#7c6a60]/10'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="mt-4 max-h-72 overflow-y-auto space-y-2.5">
              {filteredSuggestions.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => {
                    setMessage(item.text);
                    setSuggestOpen(false);
                  }}
                  className="w-full rounded-xl border border-[#7c6a60]/25 bg-white/75 p-3 text-left transition hover:border-[#7c6a60] hover:bg-white"
                >
                  <span className="inline-block text-[10px] uppercase tracking-wider text-[#918077] mb-1">
                    {item.category}
                  </span>
                  <p className="font-baskerville text-sm text-[#7c6a60] leading-relaxed">
                    {item.text}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
