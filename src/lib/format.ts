/** Formatage monétaire en FCFA (franc CFA — XOF). */
const fcfaFormatter = new Intl.NumberFormat('fr-FR', {
  style: 'decimal',
  maximumFractionDigits: 0,
});

export function formatFCFA(value: number | string | null | undefined): string {
  const n = Number(value ?? 0);
  if (Number.isNaN(n)) return '0 FCFA';
  return `${fcfaFormatter.format(n)} FCFA`;
}

/** Version compacte pour les grands nombres (ex: 1,2 M FCFA). */
export function formatFCFACompact(value: number | string | null | undefined): string {
  const n = Number(value ?? 0);
  if (Number.isNaN(n)) return '0 FCFA';
  if (Math.abs(n) >= 1_000_000) {
    return `${(n / 1_000_000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })} M FCFA`;
  }
  if (Math.abs(n) >= 10_000) {
    return `${(n / 1_000).toLocaleString('fr-FR', { maximumFractionDigits: 0 })} k FCFA`;
  }
  return `${fcfaFormatter.format(n)} FCFA`;
}

export function formatNumber(value: number | string | null | undefined): string {
  return fcfaFormatter.format(Number(value ?? 0));
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export function formatMonthLabel(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
}

export function formatMonthShort(value: string | Date | null | undefined): string {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
}

/** Renvoie 'YYYY-MM' du mois courant. */
export function currentMonthKey(): string {
  return new Date().toISOString().slice(0, 7);
}

/** Premier jour du mois (Date) à partir d'une clé 'YYYY-MM'. */
export function monthKeyToDate(key: string): Date {
  return new Date(key + '-01T00:00:00');
}

/** Dernier jour du mois (Date) à partir d'une clé 'YYYY-MM'. */
export function monthKeyToEndDate(key: string): Date {
  const d = new Date(key + '-01T00:00:00');
  d.setMonth(d.getMonth() + 1);
  d.setDate(0);
  d.setHours(23, 59, 59, 999);
  return d;
}

/** Compare deux dates au niveau mois (même année+mois). */
export function sameMonth(a: string | Date, b: string | Date): boolean {
  const da = new Date(a);
  const db = new Date(b);
  return da.getUTCFullYear() === db.getUTCFullYear() && da.getUTCMonth() === db.getUTCMonth();
}

/** Nettoie un numéro de téléphone pour un lien wa.me. */
export function toWhatsAppNumber(phone: string | null | undefined): string {
  return (phone ?? '').replace(/\D/g, '');
}

/** Initiales d'un nom (2 lettres max) : "Amadou Diallo" -> "AD". */
export function initials(name: string | null | undefined): string {
  if (!name) return '—';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '—';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
