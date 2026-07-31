import { useEffect, useMemo, useState } from 'react';
import { Download, Pencil, Trash2, Droplets, Plus, MapPin } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Donation } from '../lib/types';
import { DONATION_TYPES, REGIONS } from '../lib/types';
import { formatFCFA, currentMonthKey, monthKeyToDate, monthKeyToEndDate, formatMonthLabel } from '../lib/format';
import { exportPDF } from '../lib/exports';
import { usePagination } from '../hooks/usePagination';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { SearchInput } from '../components/ui/SearchInput';
import { Input, SelectField } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Pagination } from '../components/ui/Pagination';
import { Spinner, EmptyState, Badge } from '../components/ui/Misc';

const emptyForm = { type: '', region: '', village: '', cost: '', month: currentMonthKey() };

const typeTone: Record<string, 'green' | 'gold' | 'blue' | 'slate'> = {
  Puits: 'blue',
  'École coranique': 'gold',
  Mosquée: 'green',
  Reboisement: 'green',
};

export default function Donations() {
  const [donations, setDonations] = useState<Donation[]>([]);
  const [search, setSearch] = useState('');
  const [startMonth, setStartMonth] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() - 11);
    return d.toISOString().slice(0, 7);
  });
  const [endMonth, setEndMonth] = useState(currentMonthKey());
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Donation | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [toDelete, setToDelete] = useState<Donation | null>(null);
  const [deleting, setDeleting] = useState(false);
  const toast = useToast();

  useEffect(() => {
    fetchDonations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [startMonth, endMonth]);

  async function fetchDonations() {
    setLoading(true);
    const { data, error } = await supabase
      .from('wells')
      .select('*')
      .gte('month', monthKeyToDate(startMonth).toISOString())
      .lte('month', monthKeyToEndDate(endMonth).toISOString())
      .order('created_at', { ascending: false, nullsFirst: false })
      .order('month', { ascending: false });
    if (error) {
      toast.error('Erreur lors du chargement des dons.');
    } else {
      setDonations(data ?? []);
    }
    setLoading(false);
  }

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return donations.filter(
      (d) =>
        (d.region ?? '').toLowerCase().includes(q) ||
        (d.village ?? '').toLowerCase().includes(q) ||
        (d.type ?? '').toLowerCase().includes(q)
    );
  }, [donations, search]);

  const total = useMemo(() => filtered.reduce((s, d) => s + Number(d.cost), 0), [filtered]);
  const { currentPage, totalPages, currentItems, handlePageChange, rangeStart, rangeEnd, total: count } = usePagination(filtered, 12);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  }

  function openEdit(d: Donation) {
    setEditing(d);
    setForm({
      type: d.type || 'Puits',
      region: d.region,
      village: d.village,
      cost: String(d.cost),
      month: new Date(d.month).toISOString().slice(0, 7),
    });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.type) return toast.error('La nature du don est obligatoire.');
    if (!form.region) return toast.error('La région est obligatoire.');
    if (!form.village.trim()) return toast.error('Le village est obligatoire.');
    const cost = parseFloat(form.cost);
    if (!cost || cost <= 0) return toast.error('Le coût doit être supérieur à 0.');
    setSaving(true);
    try {
      const payload = {
        type: form.type,
        region: form.region,
        village: form.village.trim(),
        cost,
        month: monthKeyToDate(form.month).toISOString(),
      };
      if (editing) {
        const { error } = await supabase.from('wells').update(payload).eq('id', editing.id);
        if (error) throw error;
        toast.success('Don modifié.');
      } else {
        const { error } = await supabase.from('wells').insert([payload]);
        if (error) throw error;
        toast.success('Don enregistré.');
      }
      setModalOpen(false);
      fetchDonations();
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
      const { error } = await supabase.from('wells').delete().eq('id', toDelete.id);
      if (error) throw error;
      setDonations((d) => d.filter((x) => x.id !== toDelete.id));
      toast.success('Don supprimé.');
      setToDelete(null);
    } catch (err) {
      console.error(err);
      toast.error('Erreur lors de la suppression.');
    } finally {
      setDeleting(false);
    }
  }

  function handleExport() {
    if (filtered.length === 0) return toast.error('Aucun don à exporter.');
    exportPDF({
      title: 'Liste des dons & projets',
      subtitle: `Période : ${formatMonthLabel(monthKeyToDate(startMonth))} – ${formatMonthLabel(monthKeyToDate(endMonth))}`,
      head: ['Nature', 'Région', 'Village', 'Coût', 'Mois'],
      body: filtered.map((d) => [d.type || 'Puits', d.region, d.village, formatFCFA(d.cost), formatMonthLabel(d.month)]),
      footerLabel: `Coût total : ${formatFCFA(total)}`,
      fileName: `dons_${startMonth}_${endMonth}.pdf`,
    });
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Dons & projets"
        subtitle="Puits, mosquées, écoles coraniques et autres projets financés."
        actions={
          <>
            <Button variant="secondary" size="sm" icon={<Download className="h-4 w-4" />} onClick={handleExport}>
              <span className="hidden sm:inline">Exporter</span>
            </Button>
            <Button size="sm" icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
              Nouveau don
            </Button>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-1 gap-3 lg:grid-cols-4">
        <div className="lg:col-span-2">
          <SearchInput value={search} onChange={setSearch} placeholder="Rechercher par nature, région, village…" />
        </div>
        <Input label="" name="start" type="month" value={startMonth} onChange={(e) => setStartMonth(e.target.value)} aria-label="Mois de début" />
        <Input label="" name="end" type="month" value={endMonth} onChange={(e) => setEndMonth(e.target.value)} aria-label="Mois de fin" />
      </div>

      <div className="mb-4 flex items-center justify-between rounded-2xl bg-gradient-to-r from-gold-500 to-gold-600 px-5 py-4 text-primary-950 shadow-gold">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/25">
            <Droplets className="h-5 w-5 text-primary-800" />
          </div>
          <div>
            <p className="text-xs font-semibold text-primary-900/70">Coût total sur la période</p>
            <p className="font-display text-xl font-bold">{formatFCFA(total)}</p>
          </div>
        </div>
        <span className="rounded-full bg-primary-900/15 px-2.5 py-0.5 text-xs font-bold">{count} projet(s)</span>
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner label="Chargement des dons…" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Droplets className="h-7 w-7" />}
            title={search ? 'Aucun résultat' : 'Aucun don'}
            description={search ? 'Essayez une autre recherche.' : 'Aucun projet sur cette période. Enregistrez un don ou élargissez la plage de mois.'}
            action={!search && <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>Nouveau don</Button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 dark:border-white/5">
                  <th className="px-4 py-3 sm:px-6">Nature</th>
                  <th className="px-4 py-3 sm:px-6">Région</th>
                  <th className="hidden px-4 py-3 sm:table-cell sm:px-6">Village</th>
                  <th className="px-4 py-3 sm:px-6">Coût</th>
                  <th className="hidden px-4 py-3 md:table-cell md:px-6">Mois</th>
                  <th className="px-4 py-3 text-right sm:px-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                {currentItems.map((d) => (
                  <tr key={d.id} className="transition hover:bg-slate-50/70 dark:hover:bg-white/[0.03]">
                    <td className="px-4 py-3 sm:px-6">
                      <Badge tone={typeTone[d.type] ?? 'slate'}>{d.type || 'Puits'}</Badge>
                      <p className="mt-0.5 text-xs text-slate-400 sm:hidden">{d.village}</p>
                    </td>
                    <td className="px-4 py-3 sm:px-6">
                      <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                        <MapPin className="h-3.5 w-3.5 text-primary-500" />
                        {d.region}
                      </span>
                    </td>
                    <td className="hidden px-4 py-3 text-slate-500 dark:text-slate-400 sm:table-cell sm:px-6">{d.village}</td>
                    <td className="px-4 py-3 font-semibold text-gold-700 dark:text-gold-400 sm:px-6">{formatFCFA(d.cost)}</td>
                    <td className="hidden px-4 py-3 capitalize text-slate-500 dark:text-slate-400 md:table-cell md:px-6">{formatMonthLabel(d.month)}</td>
                    <td className="px-4 py-3 sm:px-6">
                      <div className="flex items-center justify-end gap-1">
                        <button title="Modifier" onClick={() => openEdit(d)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-sky-600 dark:hover:bg-white/5">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button title="Supprimer" onClick={() => setToDelete(d)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-red-600 dark:hover:bg-white/5">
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

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Modifier le don' : 'Nouveau don'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SelectField label="Nature du don" name="type" placeholder="Sélectionner" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} options={DONATION_TYPES.map((t) => ({ value: t, label: t }))} />
            <SelectField label="Région" name="region" placeholder="Sélectionner" value={form.region} onChange={(e) => setForm({ ...form, region: e.target.value })} options={REGIONS.map((r) => ({ value: r.label, label: r.label }))} />
          </div>
          <Input label="Village" name="village" value={form.village} onChange={(e) => setForm({ ...form, village: e.target.value })} placeholder="Ex : Keur Massar" required />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input label="Coût (FCFA)" name="cost" type="number" min="0" value={form.cost} onChange={(e) => setForm({ ...form, cost: e.target.value })} placeholder="Ex : 750000" suffix="FCFA" required />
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
        message="Supprimer ce don ?"
        detail={toDelete ? `${toDelete.type} — ${toDelete.village} (${toDelete.region})` : undefined}
      />
    </div>
  );
}
