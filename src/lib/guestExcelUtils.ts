import { GuestInviteItem, PartySession } from '../types/wedding';

const CODE_CHARS = 'abcdefghjkmnpqrstuvwxyz23456789';

export function generateUniqueGuestCode(existingCodes: Set<string>): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    const arr = new Uint8Array(4);
    crypto.getRandomValues(arr);
    for (let i = 0; i < 4; i++) {
      code += CODE_CHARS[arr[i] % CODE_CHARS.length];
    }
    if (!existingCodes.has(code)) {
      existingCodes.add(code);
      return code;
    }
  }
  const fallback = `k${Date.now().toString(36).slice(-4)}`;
  existingCodes.add(fallback);
  return fallback;
}

function normalizeSide(raw: unknown): 'groom' | 'bride' | 'both' {
  const s = String(raw || '').trim().toLowerCase();
  if (s.includes('trai') || s === 'groom' || s === 'nhatrai') return 'groom';
  if (s.includes('gái') || s.includes('gai') || s === 'bride' || s === 'nhagai') return 'bride';
  return 'both';
}

function sideToVietnameseLabel(side: 'groom' | 'bride' | 'both'): string {
  if (side === 'groom') return 'Nhà Trai';
  if (side === 'bride') return 'Nhà Gái';
  return 'Cả hai bên';
}

function normalizeSession(raw: unknown): PartySession {
  const s = String(raw || '').trim().toLowerCase();
  if (s.includes('tối') || s.includes('toi') || s === 'evening' || s.includes('chieu toi')) {
    return 'evening';
  }
  return 'morning';
}

function sessionToVietnameseLabel(session?: PartySession): string {
  return session === 'evening' ? 'Mời Tối' : 'Mời Sáng';
}

export async function downloadGuestTemplateExcel(): Promise<void> {
  const XLSX = await import('xlsx');

  const sampleRows = [
    {
      'Xưng hô': 'Anh',
      'Tên khách mời': 'Nguyễn Minh Tuấn',
      'Đi kèm': '& Người thương',
      'Khách bên': 'Nhà Trai',
      'Phiên mời': 'Mời Sáng',
      'Mã link (để trống tự tạo)': '',
    },
    {
      'Xưng hô': 'Chị',
      'Tên khách mời': 'Trần Lan Anh',
      'Đi kèm': '& Gia đình',
      'Khách bên': 'Nhà Gái',
      'Phiên mời': 'Mời Tối',
      'Mã link (để trống tự tạo)': '',
    },
    {
      'Xưng hô': 'Bạn',
      'Tên khách mời': 'Lê Quốc Bảo',
      'Đi kèm': '',
      'Khách bên': 'Cả hai bên',
      'Phiên mời': 'Mời Sáng',
      'Mã link (để trống tự tạo)': '',
    },
  ];

  const guideRows = [
    { 'Cột': 'Xưng hô', 'Giải thích': 'VD: Bạn, Anh, Chị, Em, Cô Chú... (Có thể để trống nếu muốn viết gộp ở cột Tên)' },
    { 'Cột': 'Tên khách mời', 'Giải thích': 'Bắt buộc. Tên hiển thị nổi bật trên thiệp và tự điền vào form xác nhận tham dự.' },
    { 'Cột': 'Đi kèm', 'Giải thích': 'Tùy chọn. VD: & Người thương, & Gia đình, cùng Gia đình... (để trống nếu chỉ mời 1 người).' },
    { 'Cột': 'Khách bên', 'Giải thích': 'Điền: Nhà Trai, Nhà Gái, hoặc Cả hai bên (mặc định: Cả hai bên).' },
    { 'Cột': 'Phiên mời', 'Giải thích': 'Điền: Mời Sáng hoặc Mời Tối (mặc định: Mời Sáng). Thiệp của khách sẽ chỉ hiển thị tiệc Sáng hoặc Tối tương ứng.' },
    { 'Cột': 'Mã link (để trống tự tạo)', 'Giải thích': 'Để trống hệ thống tự sinh mã ngắn 4 ký tự không trùng (VD: a8f2).' },
  ];

  const wb = XLSX.utils.book_new();
  const wsData = XLSX.utils.json_to_sheet(sampleRows);
  wsData['!cols'] = [{ wch: 16 }, { wch: 28 }, { wch: 20 }, { wch: 18 }, { wch: 16 }, { wch: 26 }];
  XLSX.utils.book_append_sheet(wb, wsData, 'DanhSachKhach');

  const wsGuide = XLSX.utils.json_to_sheet(guideRows);
  wsGuide['!cols'] = [{ wch: 24 }, { wch: 75 }];
  XLSX.utils.book_append_sheet(wb, wsGuide, 'HuongDan');

  XLSX.writeFile(wb, 'Mau-Danh-Sach-Khach-Moi.xlsx');
}

export async function parseGuestsFromExcelFile(
  file: File,
  existingGuests: GuestInviteItem[]
): Promise<GuestInviteItem[]> {
  const XLSX = await import('xlsx');
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  const ws = wb.Sheets[sheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });

  const usedCodes = new Set(existingGuests.map((g) => g.code.toLowerCase()));
  const parsed: GuestInviteItem[] = [];

  for (const row of rows) {
    const keys = Object.keys(row);
    const findVal = (patterns: string[], fallbackIdx: number = -1): string => {
      for (const k of keys) {
        const lk = k.toLowerCase().trim();
        if (patterns.some((p) => lk.includes(p))) {
          return String(row[k] ?? '').trim();
        }
      }
      if (fallbackIdx < 0) return '';
      const fallbackKey = keys[fallbackIdx];
      return fallbackKey ? String(row[fallbackKey] ?? '').trim() : '';
    };

    const salutation = findVal(['xưng', 'xung', 'danh xưng', 'salutation'], 0);
    const name = findVal(['tên', 'ten', 'khách', 'khach', 'name', 'họ'], 1);
    const companion = findVal(['đi kèm', 'di kem', 'bổ sung', 'bo sung', 'companion'], 2);
    const sideRaw = findVal(['bên', 'ben', 'side', 'nhà'], 3);
    const sessionRaw = findVal(['phiên', 'phien', 'buổi', 'buoi', 'session', 'ca mời'], -1);
    const rawCode = findVal(['mã', 'ma', 'code'], keys.length >= 6 ? 5 : 4)
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '');

    if (!name) continue;

    let code = rawCode;
    if (!code || usedCodes.has(code)) {
      code = generateUniqueGuestCode(usedCodes);
    } else {
      usedCodes.add(code);
    }

    parsed.push({
      code,
      salutation,
      name,
      companion,
      side: normalizeSide(sideRaw),
      session: normalizeSession(sessionRaw),
    });
  }

  return parsed;
}

export function parseGuestsFromPastedText(
  text: string,
  existingGuests: GuestInviteItem[]
): GuestInviteItem[] {
  const usedCodes = new Set(existingGuests.map((g) => g.code.toLowerCase()));
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const parsed: GuestInviteItem[] = [];
  for (const line of lines) {
    const cols = line.includes('\t')
      ? line.split('\t').map((c) => c.trim())
      : line.includes(',')
      ? line.split(',').map((c) => c.trim())
      : ['', line, ''];

    let salutation = '';
    let name = '';
    let companion = '';
    let sideRaw = '';
    let sessionRaw = '';

    if (cols.length >= 4) {
      salutation = cols[0];
      name = cols[1];
      companion = cols[2] || '';
      sideRaw = cols[3] || '';
      sessionRaw = cols[4] || '';
    } else if (cols.length >= 2 && cols[1]) {
      salutation = cols[0];
      name = cols[1];
      sideRaw = cols[2] || '';
    } else {
      name = cols[0];
    }

    // Skip pasted header row
    if (
      name.toLowerCase() === 'tên khách mời' ||
      salutation.toLowerCase() === 'xưng hô'
    ) {
      continue;
    }

    if (!name) continue;
    const code = generateUniqueGuestCode(usedCodes);
    parsed.push({
      code,
      salutation,
      name,
      companion,
      side: normalizeSide(sideRaw),
      session: normalizeSession(sessionRaw),
    });
  }
  return parsed;
}

export function buildGuestInviteLink(baseOrigin: string, code: string): string {
  return `${baseOrigin}/?k=${encodeURIComponent(code)}`;
}

export function buildGuestZaloMessage(
  guest: GuestInviteItem,
  link: string,
  coupleShortTitle: string
): string {
  const fullGuest = [
    guest.salutation ? `${guest.salutation} ${guest.name}` : guest.name,
    guest.companion || '',
  ]
    .filter(Boolean)
    .join(' ');
  return `Trân trọng kính mời ${fullGuest} đến chung vui trong lễ cưới của ${coupleShortTitle}. Xem thiệp mời tại: ${link}`;
}

export async function exportGuestsWithLinksExcel(
  guests: GuestInviteItem[],
  baseOrigin: string,
  coupleShortTitle: string
): Promise<void> {
  const XLSX = await import('xlsx');
  const exportRows = guests.map((g, idx) => {
    const link = buildGuestInviteLink(baseOrigin, g.code);
    return {
      STT: idx + 1,
      'Mã khách': g.code,
      'Xưng hô': g.salutation,
      'Tên khách mời': g.name,
      'Đi kèm': g.companion || '',
      'Khách bên': sideToVietnameseLabel(g.side),
      'Phiên mời': sessionToVietnameseLabel(g.session),
      'Link thiệp riêng': link,
      'Tin nhắn mẫu gửi Zalo': buildGuestZaloMessage(g, link, coupleShortTitle),
    };
  });

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(exportRows);
  ws['!cols'] = [
    { wch: 6 },
    { wch: 12 },
    { wch: 14 },
    { wch: 26 },
    { wch: 16 },
    { wch: 14 },
    { wch: 14 },
    { wch: 36 },
    { wch: 70 },
  ];
  XLSX.utils.book_append_sheet(wb, ws, 'LinkMoiKhach');
  XLSX.writeFile(wb, 'Danh-Sach-Khach-Moi-Kem-Link.xlsx');
}
