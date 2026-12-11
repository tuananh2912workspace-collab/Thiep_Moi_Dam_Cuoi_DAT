import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Lock,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import { buildRsvpGuestKey, useWeddingData } from '../context/WeddingDataContext';

const SESSION_UNLOCK_KEY = 'thiep_cuoi_admin_unlocked_v1';
const SESSION_PIN_KEY = 'thiep_cuoi_admin_pin_v1';

export const RsvpDashboardPage: React.FC = () => {
  const { data, rsvpList, deleteRsvp, refreshRsvpAndWishes } = useWeddingData();
  const [savedPin, setSavedPin] = useState(() => sessionStorage.getItem(SESSION_PIN_KEY) || '');
  const [unlocked, setUnlocked] = useState(
    () =>
      (sessionStorage.getItem(SESSION_UNLOCK_KEY) === '1' || Boolean(sessionStorage.getItem(SESSION_PIN_KEY))) &&
      (sessionStorage.getItem(SESSION_PIN_KEY) || '') === (data.general.adminPin || '2026')
  );
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [tab, setTab] = useState<'responded' | 'pending'>('responded');
  const [sideFilter, setSideFilter] = useState<'all' | 'groom' | 'bride' | 'both'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'attending' | 'declined'>('all');
  const [search, setSearch] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (unlocked && savedPin) {
      refreshRsvpAndWishes(savedPin);
    }
  }, [unlocked, savedPin]);

  const handleUnlock = (e: React.FormEvent) => {
    e.preventDefault();
    const expected = data.general.adminPin || '2026';
    if (pinInput.trim() === expected) {
      sessionStorage.setItem(SESSION_UNLOCK_KEY, '1');
      sessionStorage.setItem(SESSION_PIN_KEY, pinInput.trim());
      setSavedPin(pinInput.trim());
      setUnlocked(true);
      setPinError('');
    } else {
      setPinError('Mã PIN không đúng.');
    }
  };

  const stats = useMemo(() => {
    const attending = rsvpList.filter((r) => r.attending);
    const declined = rsvpList.filter((r) => !r.attending);
    const sumPeople = (list: typeof rsvpList) =>
      list.reduce((acc, item) => acc + (item.attending ? item.guestCount : 0), 0);

    const groomAtt = attending.filter((r) => r.side === 'groom');
    const brideAtt = attending.filter((r) => r.side === 'bride');
    const bothAtt = attending.filter((r) => r.side === 'both');

    return {
      totalPeople: sumPeople(attending),
      totalConfirmedEntries: attending.length,
      totalDeclinedEntries: declined.length,
      groomPeople: sumPeople(groomAtt),
      groomEntries: groomAtt.length,
      bridePeople: sumPeople(brideAtt),
      brideEntries: brideAtt.length,
      bothPeople: sumPeople(bothAtt),
      bothEntries: bothAtt.length,
    };
  }, [rsvpList]);

  const pendingGuests = useMemo(() => {
    const respondedKeys = new Set(rsvpList.map((r) => r.guestKey));
    const respondedNames = new Set(rsvpList.map((r) => buildRsvpGuestKey(r.name)));
    return (data.guests || []).filter((g) => {
      const codeKey = `code:${g.code.toLowerCase()}`;
      const fullName = `${g.salutation ? `${g.salutation} ` : ''}${g.name}`.trim();
      const nameKey = buildRsvpGuestKey(fullName);
      const shortNameKey = buildRsvpGuestKey(g.name);
      return (
        !respondedKeys.has(codeKey) &&
        !respondedNames.has(nameKey) &&
        !respondedNames.has(shortNameKey)
      );
    });
  }, [data.guests, rsvpList]);

  const filteredRsvps = useMemo(() => {
    return rsvpList.filter((r) => {
      if (sideFilter !== 'all' && r.side !== sideFilter) return false;
      if (statusFilter === 'attending' && !r.attending) return false;
      if (statusFilter === 'declined' && r.attending) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          r.name.toLowerCase().includes(q) ||
          (r.note || '').toLowerCase().includes(q) ||
          (r.guestCode || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [rsvpList, sideFilter, statusFilter, search]);

  const filteredPending = useMemo(() => {
    return pendingGuests.filter((g) => {
      if (sideFilter !== 'all' && g.side !== sideFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return g.name.toLowerCase().includes(q) || g.code.toLowerCase().includes(q);
      }
      return true;
    });
  }, [pendingGuests, sideFilter, search]);

  const guestSessionMap = useMemo(() => {
    const map = new Map<string, 'morning' | 'evening'>();
    for (const g of data.guests || []) {
      map.set(g.code.toLowerCase(), g.session === 'evening' ? 'evening' : 'morning');
    }
    return map;
  }, [data.guests]);

  const handleExportExcel = async () => {
    const XLSX = await import('xlsx');
    const sideText = (s: 'groom' | 'bride' | 'both') =>
      s === 'groom' ? 'Nhà Trai' : s === 'bride' ? 'Nhà Gái' : 'Cả hai bên';

    const rows = rsvpList.map((r, i) => {
      const session = r.guestCode ? guestSessionMap.get(r.guestCode.toLowerCase()) : undefined;
      return {
        STT: i + 1,
        'Tên khách': r.name,
        'Khách bên': sideText(r.side),
        'Phiên mời': session === 'evening' ? 'Mời Tối' : 'Mời Sáng',
        'Trạng thái': r.attending ? 'Tham dự' : 'Không tham dự',
        'Số lượng người': r.attending ? r.guestCount : 0,
        'Lời nhắn': r.note || '',
        'Cập nhật lúc': r.createdAt,
      };
    });

    const summaryRows = [
      { 'Chỉ số': 'Tổng số khách sẽ tham dự (người)', 'Giá trị': stats.totalPeople },
      { 'Chỉ số': 'Số lượt xác nhận tham dự', 'Giá trị': stats.totalConfirmedEntries },
      { 'Chỉ số': 'Khách Nhà Trai (người)', 'Giá trị': stats.groomPeople },
      { 'Chỉ số': 'Khách Nhà Gái (người)', 'Giá trị': stats.bridePeople },
      { 'Chỉ số': 'Khách Cả hai bên (người)', 'Giá trị': stats.bothPeople },
      { 'Chỉ số': 'Số lượt báo không tham dự', 'Giá trị': stats.totalDeclinedEntries },
    ];

    const wb = XLSX.utils.book_new();
    const ws1 = XLSX.utils.json_to_sheet(rows);
    ws1['!cols'] = [{ wch: 6 }, { wch: 28 }, { wch: 15 }, { wch: 13 }, { wch: 16 }, { wch: 16 }, { wch: 40 }, { wch: 22 }];
    XLSX.utils.book_append_sheet(wb, ws1, 'DanhSachRSVP');

    const ws2 = XLSX.utils.json_to_sheet(summaryRows);
    ws2['!cols'] = [{ wch: 36 }, { wch: 16 }];
    XLSX.utils.book_append_sheet(wb, ws2, 'TongHop');

    XLSX.writeFile(wb, 'Thong-Ke-Khach-Tham-Du.xlsx');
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
          <h1 className="font-eb text-2xl font-bold text-[#7c6a60]">
            Thống kê Khách Tham Dự
          </h1>
          <p className="mt-1 text-xs text-[#918077]">
            Nhập mã PIN để xem danh sách xác nhận &amp; số lượng khách đặt cỗ
          </p>
          <input
            type="password"
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            placeholder="Nhập mã PIN"
            className="mt-5 w-full rounded-xl border border-[#7c6a60]/30 bg-white px-4 py-3 text-center text-base tracking-[0.25em] text-[#7c6a60] focus:border-[#7c6a60] focus:outline-none"
            autoFocus
          />
          {pinError && <p className="mt-2 text-xs text-rose-600">{pinError}</p>}
          <button
            type="submit"
            className="mt-5 w-full rounded-full bg-[#7c6a60] py-3 text-sm font-semibold text-white shadow hover:bg-[#695950]"
          >
            Xem thống kê
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fff7f3] text-[#4a3d36] pb-12">
      <header className="sticky top-0 z-20 border-b border-[#7c6a60]/20 bg-[#fff7f3]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="font-eb text-2xl font-bold text-[#7c6a60]">
              Kiểm soát Khách Tham Dự — {data.couple.groomShortName} &amp; {data.couple.brideShortName}
            </h1>
            <p className="text-xs text-[#918077]">
              Dữ liệu đồng bộ trực tiếp (tự ghi đè khi khách sửa số lượng, không bị cộng dồn)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={async () => {
                setRefreshing(true);
                await refreshRsvpAndWishes(savedPin);
                setRefreshing(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#7c6a60]/35 bg-white px-3.5 py-2 text-xs font-medium text-[#7c6a60] hover:bg-[#f6eadd]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Làm mới
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-emerald-800"
            >
              <Download className="h-3.5 w-3.5" />
              Xuất Excel đặt cỗ (.xlsx)
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pt-6 space-y-6">
        {/* 4 KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-emerald-700">
              <span className="text-xs font-semibold uppercase tracking-wider">Tổng khách dự kiến</span>
              <Users className="h-5 w-5" />
            </div>
            <p className="mt-2 font-eb text-4xl font-bold text-[#4a3d36]">
              {stats.totalPeople} <span className="text-base font-normal text-[#918077]">người</span>
            </p>
            <p className="mt-1 text-xs text-[#918077]">
              Từ {stats.totalConfirmedEntries} lượt xác nhận tham dự
            </p>
          </div>

          <div className="rounded-2xl border border-[#7c6a60]/20 bg-[#f6eadd]/65 p-5 shadow-sm">
            <div className="flex items-center justify-between text-[#7c6a60]">
              <span className="text-xs font-semibold uppercase tracking-wider">Khách Nhà Trai</span>
              <UserCheck className="h-5 w-5" />
            </div>
            <p className="mt-2 font-eb text-4xl font-bold text-[#7c6a60]">
              {stats.groomPeople} <span className="text-base font-normal text-[#918077]">người</span>
            </p>
            <p className="mt-1 text-xs text-[#918077]">{stats.groomEntries} lượt xác nhận</p>
          </div>

          <div className="rounded-2xl border border-[#7c6a60]/20 bg-[#f6eadd]/65 p-5 shadow-sm">
            <div className="flex items-center justify-between text-[#7c6a60]">
              <span className="text-xs font-semibold uppercase tracking-wider">Khách Nhà Gái</span>
              <UserCheck className="h-5 w-5" />
            </div>
            <p className="mt-2 font-eb text-4xl font-bold text-[#7c6a60]">
              {stats.bridePeople} <span className="text-base font-normal text-[#918077]">người</span>
            </p>
            <p className="mt-1 text-xs text-[#918077]">{stats.brideEntries} lượt xác nhận</p>
          </div>

          <div className="rounded-2xl border border-[#7c6a60]/20 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-[#918077]">
              <span className="text-xs font-semibold uppercase tracking-wider">Cả 2 bên &amp; Từ chối</span>
              <UserX className="h-5 w-5" />
            </div>
            <p className="mt-2 font-eb text-2xl font-bold text-[#7c6a60]">
              {stats.bothPeople} <span className="text-sm font-normal text-[#918077]">người (cả 2 bên)</span>
            </p>
            <p className="mt-2 text-xs text-rose-700 font-medium">
              Không tham dự: {stats.totalDeclinedEntries} lượt
            </p>
          </div>
        </div>

        {/* Tabs & Filters */}
        <div className="rounded-2xl border border-[#7c6a60]/20 bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setTab('responded')}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  tab === 'responded'
                    ? 'bg-[#7c6a60] text-white'
                    : 'bg-[#fff7f3] text-[#7c6a60] hover:bg-[#f6eadd]'
                }`}
              >
                Đã phản hồi ({rsvpList.length})
              </button>
              <button
                type="button"
                onClick={() => setTab('pending')}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  tab === 'pending'
                    ? 'bg-[#7c6a60] text-white'
                    : 'bg-[#fff7f3] text-[#7c6a60] hover:bg-[#f6eadd]'
                }`}
              >
                Chưa phản hồi ({pendingGuests.length})
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#918077]" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm tên khách..."
                  className="rounded-xl border border-[#7c6a60]/30 pl-8 pr-3 py-1.5 text-xs focus:border-[#7c6a60] focus:outline-none"
                />
              </div>

              <select
                value={sideFilter}
                onChange={(e) => setSideFilter(e.target.value as 'all' | 'groom' | 'bride' | 'both')}
                className="rounded-xl border border-[#7c6a60]/30 px-3 py-1.5 text-xs"
              >
                <option value="all">Tất cả các bên</option>
                <option value="groom">Khách Nhà Trai</option>
                <option value="bride">Khách Nhà Gái</option>
                <option value="both">Khách Cả hai bên</option>
              </select>

              {tab === 'responded' && (
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'all' | 'attending' | 'declined')}
                  className="rounded-xl border border-[#7c6a60]/30 px-3 py-1.5 text-xs"
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="attending">Tham dự</option>
                  <option value="declined">Không tham dự</option>
                </select>
              )}
            </div>
          </div>

          {tab === 'responded' ? (
            filteredRsvps.length === 0 ? (
              <p className="py-10 text-center text-sm text-[#918077]">
                Chưa có lượt xác nhận nào phù hợp bộ lọc.
              </p>
            ) : (
              <div className="divide-y divide-stone-100">
                {filteredRsvps.map((r) => (
                  <div
                    key={r.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3.5"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm text-[#4a3d36]">{r.name}</span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                            r.attending
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border border-rose-200'
                          }`}
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          {r.attending ? `Tham dự (${r.guestCount} người)` : 'Không tham dự'}
                        </span>
                        <span className="rounded-full bg-[#f6eadd] px-2.5 py-0.5 text-[11px] text-[#7c6a60]">
                          {r.side === 'groom' ? 'Nhà Trai' : r.side === 'bride' ? 'Nhà Gái' : 'Cả hai bên'}
                        </span>
                        {r.guestCode && (
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                              guestSessionMap.get(r.guestCode.toLowerCase()) === 'evening'
                                ? 'bg-amber-100 text-amber-900'
                                : 'bg-stone-100 text-stone-700'
                            }`}
                          >
                            {guestSessionMap.get(r.guestCode.toLowerCase()) === 'evening'
                              ? 'Mời Tối'
                              : 'Mời Sáng'}
                          </span>
                        )}
                        {r.guestCode && (
                          <span className="font-mono text-[11px] text-[#918077]">
                            ?k={r.guestCode}
                          </span>
                        )}
                      </div>
                      {r.note && (
                        <p className="mt-1 text-xs text-[#918077]">Lời nhắn: &ldquo;{r.note}&rdquo;</p>
                      )}
                      <p className="mt-0.5 text-[11px] text-stone-400">Cập nhật: {r.createdAt}</p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm(`Xóa xác nhận của "${r.name}"?`)) {
                          deleteRsvp(r.id, savedPin);
                        }
                      }}
                      className="self-start sm:self-center rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                      title="Xóa bản ghi"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )
          ) : filteredPending.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#918077]">
              Tất cả khách trong danh sách mời đều đã phản hồi!
            </p>
          ) : (
            <div className="divide-y divide-stone-100">
              {filteredPending.map((g) => (
                <div key={g.code} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <span className="font-medium text-[#4a3d36]">
                      {g.salutation ? `${g.salutation} ` : ''}
                      {g.name}
                    </span>
                    {g.companion && (
                      <span className="ml-1.5 text-xs text-[#918077]">{g.companion}</span>
                    )}
                    <span className="ml-2 rounded-full bg-[#f6eadd] px-2 py-0.5 text-[11px] text-[#7c6a60]">
                      {g.side === 'groom' ? 'Nhà Trai' : g.side === 'bride' ? 'Nhà Gái' : 'Cả hai bên'}
                    </span>
                    <span
                      className={`ml-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        g.session === 'evening'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-stone-100 text-stone-700'
                      }`}
                    >
                      {g.session === 'evening' ? 'Mời Tối' : 'Mời Sáng'}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-[#918077]">?k={g.code}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
