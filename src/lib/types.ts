export interface Member {
  id: string;
  member_id: string;
  name: string;
  phone: string | null;
  joined_at: string;
  created_at?: string;
}

export interface Contribution {
  id: string;
  member_id: string;
  amount: number;
  month: string;
  payment_date: string;
  payment_method: string | null;
  created_at?: string;
  members?: {
    member_id: string;
    name: string;
    phone?: string | null;
  };
}

export interface Donation {
  id: string;
  region: string;
  village: string;
  cost: number;
  month: string;
  type: string;
  created_at?: string;
}

export const PAYMENT_METHODS = [
  { value: 'wave', label: 'Wave' },
  { value: 'orange_money', label: 'Orange Money' },
  { value: 'espece', label: 'Espèces' },
  { value: 'autre', label: 'Autre' },
] as const;

export const DONATION_TYPES = [
  'Puits',
  'École coranique',
  'Reboisement',
  'Mosquée',
  'Autre',
] as const;

export const REGIONS = [
  { code: 'DK', label: 'Dakar' },
  { code: 'DB', label: 'Diourbel' },
  { code: 'FK', label: 'Fatick' },
  { code: 'KA', label: 'Kaffrine' },
  { code: 'KL', label: 'Kaolack' },
  { code: 'KD', label: 'Kolda' },
  { code: 'KE', label: 'Kédougou' },
  { code: 'LG', label: 'Louga' },
  { code: 'MT', label: 'Matam' },
  { code: 'SL', label: 'Saint-Louis' },
  { code: 'SE', label: 'Sédhiou' },
  { code: 'TC', label: 'Tambacounda' },
  { code: 'TH', label: 'Thiès' },
  { code: 'ZG', label: 'Ziguinchor' },
] as const;

/** Clé de comparaison : sans accents, sans casse, sans tirets ni espaces. */
function normalizeKey(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Ramène une région saisie librement (« KAOLACK », « saint louis »…) à son libellé
 * officiel, pour éviter les doublons dans les regroupements.
 */
export function canonicalRegion(raw: string | null | undefined): string {
  if (!raw || !raw.trim()) return '—';
  const key = normalizeKey(raw);
  const match = REGIONS.find((r) => normalizeKey(r.label) === key);
  if (match) return match.label;
  const s = raw.trim();
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

export function paymentMethodLabel(value: string | null | undefined): string {
  if (!value) return '—';
  return PAYMENT_METHODS.find((m) => m.value === value)?.label ?? value;
}
