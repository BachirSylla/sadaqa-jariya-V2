import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, CheckCircle2, XCircle, MessageCircle, Download, Users } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Contribution, Member } from '../lib/types';
import { formatFCFA, formatFCFACompact, currentMonthKey, monthKeyToDate, monthKeyToEndDate, formatMonthLabel, toWhatsAppNumber, initials } from '../lib/format';
import { exportPDF } from '../lib/exports';
import { usePagination } from '../hooks/usePagination';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { SearchInput } from '../components/ui/SearchInput';
import { Input } from '../components/ui/Field';
import { Pagination } from '../components/ui/Pagination';
import { Spinner, EmptyState, Badge } from '../components/ui/Misc';
import clsx from 'clsx';

type Filter = 'all' | 'paid' | 'unpaid';

interface Row {
  member: Member;
  paid: boolean;
  amount: number;
}

export default function Tracking() {
  const [members, setMembers] = useState<Member[]>([]);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [month, setMonth] = useState(currentMonthKey());
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const toast = useToast();

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month]);

  async function load() {
    setLoading(true);
    const [m, c] = await Promise.all([
      supabase.from('members').select('*').order('member_id'),
      supabase
        .from('contributions')
        .select('id, amount, month, member_id')
        .gte('month', monthKeyToDate(month).toISOString())
        .lte('month', monthKeyToEndDate(month).toISOString()),
    ]);
    if (m.error || c.error) {
      toast.error('Erreur lors du chargement du suivi.');
    } else {
      setMembers(m.data ?? []);
      setContributions((c.data as unknown as Contribution[]) ?? []);
    }
    setLoading(false);
  }

  const paidMap = useMemo(() => {
    const map = new Map<string, number>();
    contributions.forEach((c) => map.set(c.member_id, (map.get(c.member_id) ?? 0) + Number(c.amount)));
    return map;
  }, [contributions]);

  const rows = useMemo<Row[]>(
    () => members.map((m) => ({ member: m, paid: paidMap.has(m.id), amount: paidMap.get(m.id) ?? 0 })),
    [members, paidMap]
  );

  const stats = useMemo(() => {
    const paid = rows.filter((r) => r.paid).length;
    const totalCollected = rows.reduce((s, r) => s + r.amount, 0);
    const rate = rows.length ? Math.round((paid / rows.length) * 100) : 0;
    return { paid, unpaid: rows.length - paid, total: rows.length, rate, totalCollected };
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return rows
      .filter((r) => (filter === 'all' ? true : filter === 'paid' ? r.paid : !r.paid))
      .filter((r) => r.member.member_id.toLowerCase().includes(q) || r.member.name.toLowerCase().includes(q));
  }, [rows, filter, search]);

  const { currentPage, totalPages, currentItems, handlePageChange, rangeStart, rangeEnd, total } = usePagination(filtered, 12);

  function remind(m: Member) {
    const msg = `Assalamou aleykoum ${m.name}, ceci est un rappel amical pour votre cotisation Sadaqa Jariya du mois de ${formatMonthLabel(monthKeyToDate(month))}. Qu'Allah vous récompense. Baraka Allahou fikoum.`;
    const num = toWhatsAppNumber(m.phone);
    const url = num ? `https://wa.me/${num}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  }

  function handleExport() {
    const unpaid = rows.filter((r) => !r.paid);
    if (rows.length === 0) return toast.error('Aucun membre à exporter.');
    exportPDF({
      title: `Suivi des cotisations — ${formatMonthLabel(monthKeyToDate(month))}`,
      subtitle: `Taux de recouvrement : ${stats.rate}% · ${stats.paid}/${stats.total} membres à jour`,
      head: ['Identifiant', 'Nom', 'Statut', 'Montant'],
      body: rows.map((r) => [r.member.member_id, r.member.name, r.paid ? 'À jour' : 'En attente', r.paid ? formatFCFA(r.amount) : '—']),
      footerLabel: `${unpaid.length} membre(s) en attente`,
      fileName: `suivi_${month}.pdf`,
    });
  }

  const filters: { key: Filter; label: string; count: number }[] = [
    { key: 'all', label: 'Tous', count: stats.total },
    { key: 'paid', label: 'À jour', count: stats.paid },
    { key: 'unpaid', label: 'En attente', count: stats.unpaid },
  ];

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Suivi mensuel"
        subtitle="Visualisez qui a cotisé ce mois et relancez les membres en attente."
        actions={
          <>
            <div className="w-40">
              <Input label="" name="month" type="month" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Mois" />
            </div>
            <Button variant="secondary" size="sm" icon={<Download className="h-4 w-4" />} onClick={handleExport}>
              <span className="hidden sm:inline">Exporter</span>
            </Button>
          </>
        }
      />

      {/* Stat cards + gauge */}
      <div className="mb-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card flex items-center gap-5 p-5 lg:col-span-1">
          <Gauge value={stats.rate} />
          <div>
            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Taux de recouvrement</p>
            <p className="font-display text-2xl font-bold text-slate-900 dark:text-white">{stats.rate}%</p>
            <p className="mt-0.5 text-xs text-slate-400">{formatMonthLabel(monthKeyToDate(month))}</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4 lg:col-span-2">
          <MiniStat label="À jour" value={stats.paid.toString()} tone="green" icon={<CheckCircle2 className="h-5 w-5" />} />
          <MiniStat label="En attente" value={stats.unpaid.toString()} tone="rose" icon={<XCircle className="h-5 w-5" />} />
          <MiniStat label="Collecté" value={formatFCFACompact(stats.totalCollected)} tone="gold" icon={<CalendarCheck className="h-5 w-5" />} />
        </div>
      </div>

      {/* Filters + search */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-white/10 dark:bg-[#101c16]">
          {filters.map((f) => (
            <button
              key={f.key}
              onClick={() => setFilter(f.key)}
              className={clsx(
                'rounded-lg px-3 py-1.5 text-sm font-medium transition',
                filter === f.key
                  ? 'bg-primary-600 text-white shadow-soft'
                  : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
              )}
            >
              {f.label} <span className="opacity-70">({f.count})</span>
            </button>
          ))}
        </div>
        <div className="sm:w-72">
          <SearchInput value={search} onChange={setSearch} placeholder="Rechercher un membre…" />
        </div>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner label="Chargement du suivi…" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="h-7 w-7" />}
            title="Aucun membre"
            description={members.length === 0 ? 'Ajoutez des membres pour suivre leurs cotisations.' : 'Aucun membre ne correspond à ce filtre.'}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 dark:border-white/5">
                  <th className="px-4 py-3 sm:px-6">Membre</th>
                  <th className="px-4 py-3 sm:px-6">Statut</th>
                  <th className="hidden px-4 py-3 sm:table-cell sm:px-6">Montant</th>
                  <th className="px-4 py-3 text-right sm:px-6">Relance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                {currentItems.map(({ member: m, paid, amount }) => (
                  <tr key={m.id} className="transition hover:bg-slate-50/70 dark:hover:bg-white/[0.03]">
                    <td className="px-4 py-3 sm:px-6">
                      <div className="flex items-center gap-3">
                        <span className={clsx('flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold', paid ? 'bg-primary-50 text-primary-700 dark:bg-primary-500/15 dark:text-primary-300' : 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300')}>
                          {initials(m.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">{m.name}</p>
                          <p className="text-xs text-slate-400">{m.member_id}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 sm:px-6">
                      {paid ? (
                        <Badge tone="green"><CheckCircle2 className="h-3.5 w-3.5" /> À jour</Badge>
                      ) : (
                        <Badge tone="red"><XCircle className="h-3.5 w-3.5" /> En attente</Badge>
                      )}
                    </td>
                    <td className="hidden px-4 py-3 sm:table-cell sm:px-6">
                      {paid ? <span className="font-semibold text-primary-700 dark:text-primary-300">{formatFCFA(amount)}</span> : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-3 sm:px-6">
                      <div className="flex justify-end">
                        {!paid && (
                          <button
                            onClick={() => remind(m)}
                            title={m.phone ? 'Relancer sur WhatsApp' : 'Aucun numéro — ouvrir WhatsApp'}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-primary-200 bg-primary-50 px-2.5 py-1.5 text-xs font-semibold text-primary-700 transition hover:bg-primary-100 dark:border-primary-500/30 dark:bg-primary-500/10 dark:text-primary-300"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Relancer</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={handlePageChange} rangeStart={rangeStart} rangeEnd={rangeEnd} total={total} />
    </div>
  );
}

function Gauge({ value }: { value: number }) {
  const r = 30;
  const circ = 2 * Math.PI * r;
  const offset = circ - (value / 100) * circ;
  return (
    <div className="relative h-20 w-20 shrink-0">
      <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" strokeWidth="8" className="stroke-slate-100 dark:stroke-white/10" />
        <circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          strokeWidth="8"
          strokeLinecap="round"
          stroke="#0B5D3B"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          className="transition-all duration-700"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-primary-700 dark:text-primary-300">{value}%</span>
    </div>
  );
}

function MiniStat({ label, value, tone, icon }: { label: string; value: string; tone: 'green' | 'rose' | 'gold'; icon: React.ReactNode }) {
  const tones = {
    green: 'bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-300',
    rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/10 dark:text-rose-300',
    gold: 'bg-gold-100 text-gold-600 dark:bg-gold-500/10 dark:text-gold-300',
  };
  return (
    <div className="card flex flex-col justify-between p-4">
      <div className={clsx('flex h-9 w-9 items-center justify-center rounded-lg', tones[tone])}>{icon}</div>
      <div className="mt-3">
        <p className="truncate font-display text-lg font-bold text-slate-900 dark:text-white">{value}</p>
        <p className="text-xs text-slate-400">{label}</p>
      </div>
    </div>
  );
}
