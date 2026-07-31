import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  HandCoins,
  Droplets,
  Wallet,
  ArrowUpRight,
  UserPlus,
  CalendarCheck,
  MapPin,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Contribution, Donation, Member } from '../lib/types';
import { canonicalRegion } from '../lib/types';
import { formatFCFA, formatFCFACompact, formatDate, formatMonthShort, sameMonth, initials } from '../lib/format';
import { StatCard } from '../components/ui/StatCard';
import { Badge } from '../components/ui/Misc';
import { Spinner } from '../components/ui/Misc';
import { PageHeader } from '../components/ui/PageHeader';
import {
  ContributionsAreaChart,
  CollectedVsSpentChart,
  CategoryDonut,
  HorizontalBars,
} from '../components/charts/Charts';

function lastMonths(n: number): { key: string; label: string; date: Date }[] {
  const out: { key: string; label: string; date: Date }[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({ key: d.toISOString().slice(0, 7), label: formatMonthShort(d), date: d });
  }
  return out;
}

export default function Dashboard() {
  const [members, setMembers] = useState<Member[]>([]);
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [donations, setDonations] = useState<Donation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [m, c, d] = await Promise.all([
          supabase.from('members').select('*'),
          supabase.from('contributions').select('id, amount, month, payment_date, payment_method, member_id, members(member_id, name)'),
          supabase.from('wells').select('*'),
        ]);
        if (m.error) throw m.error;
        if (c.error) throw c.error;
        if (d.error) throw d.error;
        setMembers(m.data ?? []);
        setContributions((c.data as unknown as Contribution[]) ?? []);
        setDonations(d.data ?? []);
      } catch (e) {
        console.error(e);
        setError("Impossible de charger les données. Vérifiez votre connexion et la configuration Supabase.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const stats = useMemo(() => {
    const totalCollected = contributions.reduce((s, c) => s + Number(c.amount), 0);
    const totalSpent = donations.reduce((s, d) => s + Number(d.cost), 0);
    const now = new Date();
    const monthlyCollected = contributions
      .filter((c) => sameMonth(c.month, now))
      .reduce((s, c) => s + Number(c.amount), 0);
    const newMembers = members.filter((m) => {
      const j = new Date(m.joined_at);
      return j.getFullYear() === now.getFullYear() && j.getMonth() === now.getMonth();
    }).length;
    return {
      totalMembers: members.length,
      newMembers,
      totalCollected,
      totalSpent,
      balance: totalCollected - totalSpent,
      monthlyCollected,
      donationCount: donations.length,
    };
  }, [members, contributions, donations]);

  const months = useMemo(() => lastMonths(8), []);

  const areaData = useMemo(
    () =>
      months.map((mo) => ({
        label: mo.label,
        value: contributions.filter((c) => c.month?.slice(0, 7) === mo.key).reduce((s, c) => s + Number(c.amount), 0),
      })),
    [months, contributions]
  );

  const collectedVsSpent = useMemo(
    () =>
      months.map((mo) => ({
        label: mo.label,
        Collecté: contributions.filter((c) => c.month?.slice(0, 7) === mo.key).reduce((s, c) => s + Number(c.amount), 0),
        Dépensé: donations.filter((d) => d.month?.slice(0, 7) === mo.key).reduce((s, d) => s + Number(d.cost), 0),
      })),
    [months, contributions, donations]
  );

  const donationsByType = useMemo(() => {
    const map = new Map<string, number>();
    donations.forEach((d) => map.set(d.type || 'Autre', (map.get(d.type || 'Autre') ?? 0) + Number(d.cost)));
    return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [donations]);

  const donationsByRegion = useMemo(() => {
    const map = new Map<string, number>();
    donations.forEach((d) => {
      const region = canonicalRegion(d.region);
      map.set(region, (map.get(region) ?? 0) + Number(d.cost));
    });
    return [...map.entries()].map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [donations]);

  const recentContributions = useMemo(
    () =>
      [...contributions]
        .sort((a, b) => new Date(b.payment_date).getTime() - new Date(a.payment_date).getTime())
        .slice(0, 6),
    [contributions]
  );

  if (loading) return <Spinner label="Chargement du tableau de bord…" />;

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Tableau de bord"
        subtitle="Vue d'ensemble des cotisations, dons et de la trésorerie de l'association."
      />

      {error && (
        <div className="mb-6 rounded-xl border-l-4 border-red-500 bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Membres"
          value={stats.totalMembers.toString()}
          icon={Users}
          accent="blue"
          trend={stats.newMembers > 0 ? { value: `+${stats.newMembers}`, positive: true } : undefined}
          hint="ce mois-ci"
        />
        <StatCard
          label="Total collecté"
          value={formatFCFACompact(stats.totalCollected)}
          icon={HandCoins}
          accent="green"
          hint={`${formatFCFACompact(stats.monthlyCollected)} ce mois`}
        />
        <StatCard
          label="Total dépensé (dons)"
          value={formatFCFACompact(stats.totalSpent)}
          icon={Droplets}
          accent="gold"
          hint={`${stats.donationCount} projet(s)`}
        />
        <StatCard
          label="Solde de trésorerie"
          value={formatFCFACompact(stats.balance)}
          icon={Wallet}
          accent={stats.balance >= 0 ? 'green' : 'rose'}
          hint="collecté − dépensé"
        />
      </div>

      {/* Charts row 1 */}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-display text-base font-bold text-slate-800 dark:text-white">Évolution des cotisations</h3>
              <p className="text-xs text-slate-400">8 derniers mois</p>
            </div>
            <Badge tone="green">Collecté</Badge>
          </div>
          <ContributionsAreaChart data={areaData} />
        </div>

        <div className="card flex flex-col justify-between overflow-hidden p-0">
          <div className="pattern-islamic bg-gradient-to-br from-primary-600 to-primary-800 p-5 text-white">
            <p className="text-sm font-medium text-primary-100/90">Solde disponible</p>
            <p className="mt-1 font-display text-3xl font-extrabold">{formatFCFA(stats.balance)}</p>
            <div className="mt-4 flex items-center gap-2 text-xs text-primary-100/80">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-1">
                <ArrowUpRight className="h-3.5 w-3.5 text-gold-300" /> {formatFCFACompact(stats.totalCollected)} collecté
              </span>
            </div>
          </div>
          <div className="space-y-3 p-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500 dark:text-slate-400">Collecté</span>
              <span className="font-semibold text-primary-700 dark:text-primary-300">{formatFCFA(stats.totalCollected)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500 dark:text-slate-400">Dépensé</span>
              <span className="font-semibold text-gold-600 dark:text-gold-400">− {formatFCFA(stats.totalSpent)}</span>
            </div>
            <div className="border-t border-slate-100 pt-3 dark:border-white/5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">Solde</span>
                <span className="font-display text-lg font-bold text-slate-900 dark:text-white">{formatFCFA(stats.balance)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card p-5">
          <h3 className="mb-4 font-display text-base font-bold text-slate-800 dark:text-white">Collecté vs Dépensé</h3>
          <CollectedVsSpentChart data={collectedVsSpent} />
        </div>
        <div className="card p-5">
          <h3 className="mb-4 font-display text-base font-bold text-slate-800 dark:text-white">Dons par nature</h3>
          <CategoryDonut data={donationsByType} />
        </div>
        <div className="card p-5">
          <div className="mb-4 flex items-center gap-2">
            <MapPin className="h-4 w-4 text-primary-600" />
            <h3 className="font-display text-base font-bold text-slate-800 dark:text-white">Dons par région</h3>
          </div>
          <HorizontalBars data={donationsByRegion} />
        </div>
      </div>

      {/* Recent + quick links */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-800 dark:text-white">Dernières cotisations</h3>
            <Link to="/cotisations" className="text-sm font-semibold text-primary-600 hover:underline dark:text-primary-400">
              Tout voir
            </Link>
          </div>
          {recentContributions.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-400">Aucune cotisation enregistrée</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-white/5">
              {recentContributions.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                    {initials(c.members?.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-700 dark:text-slate-200">
                      {c.members?.name ?? 'Membre'}
                    </p>
                    <p className="text-xs text-slate-400">{formatDate(c.payment_date)}</p>
                  </div>
                  <span className="font-semibold text-primary-700 dark:text-primary-300">{formatFCFA(c.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4">
          <Link to="/membres" className="card group flex items-center gap-4 p-5 transition hover:shadow-soft">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/10 dark:text-sky-300">
              <UserPlus className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-slate-800 dark:text-slate-100">Ajouter un membre</p>
              <p className="text-xs text-slate-400">Gérer les adhérents</p>
            </div>
            <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:text-primary-600" />
          </Link>
          <Link to="/suivi" className="card group flex items-center gap-4 p-5 transition hover:shadow-soft">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-600 dark:bg-primary-500/10 dark:text-primary-300">
              <CalendarCheck className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-slate-800 dark:text-slate-100">Suivi du mois</p>
              <p className="text-xs text-slate-400">Qui a cotisé ce mois ?</p>
            </div>
            <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:text-primary-600" />
          </Link>
          <Link to="/dons" className="card group flex items-center gap-4 p-5 transition hover:shadow-soft">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gold-100 text-gold-600 dark:bg-gold-500/10 dark:text-gold-300">
              <Droplets className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-slate-800 dark:text-slate-100">Nouveau don</p>
              <p className="text-xs text-slate-400">Puits, mosquée, école…</p>
            </div>
            <ArrowUpRight className="h-4 w-4 text-slate-300 transition group-hover:text-primary-600" />
          </Link>
        </div>
      </div>
    </div>
  );
}
