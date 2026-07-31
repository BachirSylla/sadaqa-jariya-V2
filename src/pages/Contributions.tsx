import { useEffect, useMemo, useState } from 'react';
import { Download, Pencil, Trash2, HandCoins, Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Contribution, Member } from '../lib/types';
import { PAYMENT_METHODS, paymentMethodLabel } from '../lib/types';
import { formatFCFA, formatDate, currentMonthKey, monthKeyToDate, monthKeyToEndDate, formatMonthLabel } from '../lib/format';
import { exportPDF } from '../lib/exports';
import { usePagination } from '../hooks/usePagination';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { SearchInput } from '../components/ui/SearchInput';
import { Input, SelectField } from '../components/ui/Field';
import { Combobox } from '../components/ui/Combobox';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Pagination } from '../components/ui/Pagination';
import { Spinner, EmptyState, Badge } from '../components/ui/Misc';

const emptyForm = { member_id: '', amount: '', month: currentMonthKey(), payment_method: '' };

export default function Contributions() {
  const [contributions, setContributions] = useState<Contribution[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState('');
  const [startMonth, setStartMonth] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 5);
    return d.toISOString().slice(0, 7);
  });
  const [endMonth, setEndMonth] = useState(currentMonthKey());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Contribution | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [toDelete, setToDelete] = useState<Contribution | null>(null);
  const [deleting, setDeleting] = useState(false);
  const toast = useToast();

  useEffect(() => {
    supabase
      .from('members')
      .select('id, member_id, name')
      .order('member_id')
      .then(({ data }) => setMembers((data as Member[]) ?? []));
  }, []);

  useEffect(() => {
    fetchContributions();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startMonth, endMonth]);

  async function fetchContributions() {
    setLoading(true);
    const { data, error } = await supabase
      .from('contributions')
      .select('id, amount, month, payment_date, payment_method, member_id, members(member_id, name, phone)')
      .gte('month', monthKeyToDate(startMonth).toISOString())
      .lte('month', monthKeyToEndDate(endMonth).toISOString())
      .order('created_at', { ascending: false, nullsFirst: false })
      .order('payment_date', { ascending: false });
    if (error) {
      toast.error('Erreur lors du chargement des cotisations.');
    } else {
      setContributions((data as unknown as Contribution[]) ?? []);
    }
    setLoading(false);
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return contributions.filter(
      (c) =>
        (c.members?.member_id ?? '').toLowerCase().includes(q) ||
        (c.members?.name ?? '').toLowerCase().includes(q) ||
        paymentMethodLabel(c.payment_method).toLowerCase().includes(q)
    );
  }, [contributions, search]);

  const total = useMemo(() => filtered.reduce((s, c) => s + Number(c.amount), 0), [filtered]);
  const { currentPage, totalPages, currentItems, handlePageChange, rangeStart, rangeEnd, total: count } = usePagination(filtered, 12);

  const memberOptions = useMemo(
    () => members.map((m) => ({ value: m.id, label: `${m.member_id} — ${m.name}`, sublabel: m.name })),
    [members]
  );

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(c: Contribution) {
    setEditing(c);
    setForm({
      member_id: c.member_id,
      amount: String(c.amount),
      month: new Date(c.month).toISOString().slice(0, 7),
      payment_method: c.payment_method ?? '',
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.member_id) return toast.error('Veuillez sélectionner un membre.');
    const amount = parseFloat(form.amount);
    if (!amount || amount <= 0) return toast.error('Le montant doit être supérieur à 0.');
    setSaving(true);
    try {
      const payload = {
        member_id: form.member_id,
        amount,
        month: monthKeyToDate(form.month).toISOString(),
        payment_method: form.payment_method || null,
      };
      if (editing) {
        const { error } = await supabase.from('contributions').update(payload).eq('id', editing.id);
        if (error) throw error;
        toast.success('Cotisation modifiée.');
      } else {
        const { error } = await supabase.from('contributions').insert([payload]);
        if (error) throw error;
        toast.success('Cotisation enregistrée.');
      }
      setModalOpen(false);
      fetchContributions();
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors de l'enregistrement.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const { error } = await supabase.from('contributions').delete().eq('id', toDelete.id);
      if (error) throw error;
      setContributions((c) => c.filter((x) => x.id !== toDelete.id));
      toast.success('Cotisation supprimée.');
      setToDelete(null);
    } catch (err) {
      console.error(err);
      toast.error('Erreur lors de la suppression.');
    } finally {
      setDeleting(false);
    }
  }

  function handleExport() {
    if (filtered.length === 0) return toast.error('Aucune cotisation à exporter.');
    exportPDF({
      title: 'Liste des cotisations',
      subtitle: `Période : ${formatMonthLabel(monthKeyToDate(startMonth))} – ${formatMonthLabel(monthKeyToDate(endMonth))}`,
      head: ['Identifiant', 'Nom', 'Montant', 'Moyen', 'Mois', 'Date'],
      body: filtered.map((c) => [
        c.members?.member_id ?? '—',
        c.members?.name ?? '—',
        formatFCFA(c.amount),
        paymentMethodLabel(c.payment_method),
        formatMonthLabel(c.month),
        formatDate(c.payment_date),
      ]),
      footerLabel: `Total : ${formatFCFA(total)}`,
      fileName: `cotisations_${startMonth}_${endMonth}.pdf`,
    });
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Cotisations"
        subtitle="Enregistrez et suivez les cotisations mensuelles des membres."
        actions={
          <>
            <Button variant="secondary" size="sm" icon={<Download className="h-4 w-4" />} onClick={handleExport}>
              <span className="hidden sm:inline">Exporter</span>
            </Button>
            <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
              Nouvelle cotisation
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <SearchInput value={search} onChange={setSearch} placeholder="Rechercher un membre, un moyen de paiement…" />
        </div>
        <Input label="" name="start" type="month" value={startMonth} onChange={(e) => setStartMonth(e.target.value)} aria-label="Mois de début" />
        <Input label="" name="end" type="month" value={endMonth} onChange={(e) => setEndMonth(e.target.value)} aria-label="Mois de fin" />
      </div>

      {/* Total banner */}
      <div className="mb-4 flex items-center justify-between rounded-2xl bg-gradient-to-r from-primary-600 to-primary-700 px-5 py-4 text-white shadow-soft">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
            <HandCoins className="h-5 w-5 text-gold-300" />
          </div>
          <div>
            <p className="text-xs font-medium text-primary-100/80">Total sur la période affichée</p>
            <p className="font-display text-xl font-bold">{formatFCFA(total)}</p>
          </div>
        </div>
        <Badge tone="gold">{count} cotisation(s)</Badge>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner label="Chargement des cotisations…" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<HandCoins className="h-7 w-7" />}
            title={search ? 'Aucun résultat' : 'Aucune cotisation'}
            description={search ? 'Essayez une autre recherche.' : 'Aucune cotisation sur cette période. Enregistrez-en une ou élargissez la plage de mois.'}
            action={!search && <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>Nouvelle cotisation</Button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 dark:border-white/5">
                  <th className="px-4 py-3 sm:px-6">Membre</th>
                  <th className="px-4 py-3 sm:px-6">Montant</th>
                  <th className="hidden px-4 py-3 sm:px-6 lg:table-cell">Moyen</th>
                  <th className="hidden px-4 py-3 sm:table-cell sm:px-6">Mois</th>
                  <th className="hidden px-4 py-3 md:table-cell md:px-6">Date</th>
                  <th className="px-4 py-3 text-right sm:px-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                {currentItems.map((c) => (
                  <tr key={c.id} className="transition hover:bg-slate-50/70 dark:hover:bg-white/[0.03]">
                    <td className="px-4 py-3 sm:px-6">
                      <Badge tone="green">{c.members?.member_id ?? '—'}</Badge>
                      <p className="mt-0.5 text-sm font-medium text-slate-700 dark:text-slate-200">{c.members?.name ?? '—'}</p>
                    </td>
                    <td className="px-4 py-3 font-semibold text-primary-700 dark:text-primary-300 sm:px-6">{formatFCFA(c.amount)}</td>
                    <td className="hidden px-4 py-3 sm:px-6 lg:table-cell">
                      {c.payment_method ? <Badge tone="slate">{paymentMethodLabel(c.payment_method)}</Badge> : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="hidden px-4 py-3 capitalize text-slate-500 dark:text-slate-400 sm:table-cell sm:px-6">{formatMonthLabel(c.month)}</td>
                    <td className="hidden px-4 py-3 text-slate-500 dark:text-slate-400 md:table-cell md:px-6">{formatDate(c.payment_date)}</td>
                    <td className="px-4 py-3 sm:px-6">
                      <div className="flex items-center justify-end gap-1">
                        <button title="Modifier" onClick={() => openEdit(c)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-sky-600 dark:hover:bg-white/5">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button title="Supprimer" onClick={() => setToDelete(c)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-red-600 dark:hover:bg-white/5">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={handlePageChange} rangeStart={rangeStart} rangeEnd={rangeEnd} total={count} />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Modifier la cotisation' : 'Nouvelle cotisation'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Combobox
            label="Membre"
            options={memberOptions}
            value={form.member_id}
            onChange={(v) => setForm({ ...form, member_id: v })}
            placeholder="Sélectionner un membre"
          />
          <Input label="Montant (FCFA)" name="amount" type="number" min="0" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} placeholder="Ex : 5000" suffix="FCFA" required />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField
              label="Moyen de paiement"
              name="method"
              placeholder="Non précisé"
              value={form.payment_method}
              onChange={(e) => setForm({ ...form, payment_method: e.target.value })}
              options={PAYMENT_METHODS.map((m) => ({ value: m.value, label: m.label }))}
            />
            <Input label="Mois" name="month" type="month" value={form.month} onChange={(e) => setForm({ ...form, month: e.target.value })} required />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)} disabled={saving}>Annuler</Button>
            <Button type="submit" loading={saving}>{editing ? 'Enregistrer' : 'Ajouter'}</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!toDelete}
        onClose={() => setToDelete(null)}
        onConfirm={handleDelete}
        loading={deleting}
        message="Supprimer cette cotisation ?"
        detail={toDelete ? `${toDelete.members?.name ?? ''} — ${formatFCFA(toDelete.amount)}` : undefined}
      />
    </div>
  );
}
