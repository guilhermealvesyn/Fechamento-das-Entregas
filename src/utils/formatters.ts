const BRL_FORMATTER = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatBRL(value: number): string {
  const safeValue = Number.isFinite(value) ? value : 0;
  return BRL_FORMATTER.format(safeValue);
}

export function parseCurrencyInput(raw: string): number {
  const cleaned = raw.replace(/\s+/g, '').replace(/^R\$/i, '');
  if (!cleaned) return NaN;

  let normalized = cleaned;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else if (cleaned.includes(',')) {
    normalized = cleaned.replace(',', '.');
  }

  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    const fallback = Number(normalized);
    return Number.isFinite(fallback) ? Math.round(fallback * 100) / 100 : NaN;
  }

  return Math.round(Number(normalized) * 100) / 100;
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function getBrasiliaDateTime(date: Date = new Date()): {
  dateStr: string;
  timeStr: string;
  fullStr: string;
} {
  const parts = new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(date);

  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }

  const hour = map.hour === '24' ? '00' : (map.hour || '00');
  const dateStr = `${map.day}/${map.month}/${map.year}`;
  const timeStr = `${hour}:${map.minute}:${map.second}`;

  return {
    dateStr,
    timeStr,
    fullStr: `${dateStr} ${timeStr}`,
  };
}

export function getBrasiliaIsoDate(date: Date = new Date()): string {
  const { dateStr } = getBrasiliaDateTime(date);
  const [dd = '01', mm = '01', yyyy = '2026'] = dateStr.split('/');
  return `${yyyy}-${mm}-${dd}`;
}

export function isoDateToBr(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec((isoDate || '').trim());
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function generateFirestoreId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${random}`;
}
