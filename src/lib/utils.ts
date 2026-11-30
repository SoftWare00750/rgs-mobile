export const getOrdinalSuffix = (n: number): string => {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

export const fmtDate = (iso?: string): string => {
  if (!iso) return '—';
  const d = new Date(iso);
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
};

export const fmtBytes = (b = 0): string => {
  if (b < 1024) return `${b} B`;
  if (b < 1048576) return `${(b / 1024).toFixed(1)} KB`;
  if (b < 1073741824) return `${(b / 1048576).toFixed(1)} MB`;
  return `${(b / 1073741824).toFixed(2)} GB`;
};

export const errMsg = (e: unknown, fallback = 'Something went wrong'): string =>
  (e as any)?.message || fallback;

export const currentSessionGuess = (): string => {
  const d = new Date(); const y = d.getFullYear();
  return d.getMonth() < 8 ? `${y - 1}/${y}` : `${y}/${y + 1}`;
};

export const naira = (n: number) => `₦${n.toLocaleString('en-NG')}`;
