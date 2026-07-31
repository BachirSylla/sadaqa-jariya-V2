import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Upload, Pencil, Trash2, Share2, UserPlus, Users, Phone } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Member } from '../lib/types';
import { formatDate, toWhatsAppNumber, initials } from '../lib/format';
import { generateNextId } from '../utils/idGenerator';
import { exportPDF } from '../lib/exports';
import { usePagination } from '../hooks/usePagination';
import { useToast } from '../context/ToastContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { SearchInput } from '../components/ui/SearchInput';
import { Input } from '../components/ui/Field';
import { Modal } from '../components/ui/Modal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { Pagination } from '../components/ui/Pagination';
import { Spinner, EmptyState, Badge } from '../components/ui/Misc';

export default function Members() {
  const [members, setMembers] = useState<Member[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Member | null>(null);
  const [form, setForm] = useState({ name: '', phone: '' });
  const [toDelete, setToDelete] = useState<Member | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return members.filter(
      (m) =>
        m.member_id.toLowerCase().includes(q) ||
        m.name.toLowerCase().includes(q) ||
        (m.phone ?? '').includes(search)
    );
  }, [members, search]);

  const { currentPage, totalPages, currentItems, handlePageChange, rangeStart, rangeEnd, total } = usePagination(filtered, 12);

  useEffect(() => {
    fetchMembers();
  }, []);

  async function fetchMembers() {
    setLoading(true);
    const { data, error } = await supabase
      .from('members')
      .select('*')
      .order('created_at', { ascending: false, nullsFirst: false })
      .order('joined_at', { ascending: false });
    if (error) {
      toast.error('Erreur lors du chargement des membres.');
    } else {
      setMembers(data ?? []);
    }
    setLoading(false);
  }

  function openCreate() {
    setEditing(null);
    setForm({ name: '', phone: '' });
    setModalOpen(true);
  }

  function openEdit(m: Member) {
    setEditing(m);
    setForm({ name: m.name, phone: m.phone ?? '' });
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const name = form.name.trim();
    const phone = form.phone.trim() || null;
    if (!name) {
      toast.error('Le nom est obligatoire.');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        const { error } = await supabase.from('members').update({ name, phone }).eq('id', editing.id);
        if (error) throw error;
        toast.success('Membre modifié avec succès.');
      } else {
        const { data: last } = await supabase
          .from('members')
          .select('member_id')
          .order('member_id', { ascending: false })
          .limit(1);
        const nextId = generateNextId(last?.[0]?.member_id ?? '');
        const { error } = await supabase.from('members').insert([{ member_id: nextId, name, phone }]);
        if (error) throw error;
        toast.success(`Membre ${nextId} ajouté.`);
      }
      setModalOpen(false);
      fetchMembers();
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
      const { data: contribs } = await supabase.from('contributions').select('id').eq('member_id', toDelete.id).limit(1);
      if (contribs && contribs.length > 0) {
        toast.error('Ce membre a des cotisations. Supprimez-les d’abord.');
        setToDelete(null);
        return;
      }
      const { error } = await supabase.from('members').delete().eq('id', toDelete.id);
      if (error) throw error;
      setMembers((m) => m.filter((x) => x.id !== toDelete.id));
      toast.success('Membre supprimé.');
      setToDelete(null);
    } catch (err) {
      console.error(err);
      toast.error('Erreur lors de la suppression.');
    } finally {
      setDeleting(false);
    }
  }

  function shareWhatsApp(m: Member) {
    const msg = `Assalamou aleykoum ${m.name}, votre identifiant membre Sadaqa Jariya est : ${m.member_id}`;
    const num = toWhatsAppNumber(m.phone);
    const url = num ? `https://wa.me/${num}?text=${encodeURIComponent(msg)}` : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  }

  function handleExport() {
    if (filtered.length === 0) {
      toast.error('Aucun membre à exporter.');
      return;
    }
    exportPDF({
      title: 'Liste des membres',
      head: ['Identifiant', 'Nom', 'Téléphone', "Date d'adhésion"],
      body: filtered.map((m) => [m.member_id, m.name, m.phone ?? '—', formatDate(m.joined_at)]),
      footerLabel: `Total : ${filtered.length} membre(s)`,
      fileName: 'membres_sadaqa_jariya.pdf',
    });
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setImporting(true);
    try {
      const { read, utils } = await import('xlsx');
      const buf = await file.arrayBuffer();
      const wb = read(buf);
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rows = utils.sheet_to_json<Record<string, unknown>>(ws, {
        header: ['identifiant', 'nom', 'telephone'],
        range: 1,
        raw: false,
        defval: '',
      });
      const { data: existing } = await supabase.from('members').select('member_id');
      const existingIds = new Set((existing ?? []).map((m) => m.member_id));
      const toInsert: { member_id: string; name: string; phone: string | null }[] = [];
      let skipped = 0;
      for (const row of rows) {
        const memberId = String(row.identifiant ?? '').trim();
        const name = String(row.nom ?? '').trim();
        const phone = row.telephone ? String(row.telephone).trim() : null;
        if (!memberId || !name) continue;
        if (existingIds.has(memberId)) {
          skipped++;
          continue;
        }
        existingIds.add(memberId);
        toInsert.push({ member_id: memberId, name, phone });
      }
      if (toInsert.length === 0) {
        toast.error(skipped > 0 ? 'Tous les identifiants existent déjà.' : 'Aucune donnée valide trouvée.');
        return;
      }
      const { error } = await supabase.from('members').insert(toInsert);
      if (error) throw error;
      toast.success(`${toInsert.length} membre(s) importé(s)${skipped ? `, ${skipped} ignoré(s)` : ''}.`);
      fetchMembers();
      setImporting(false);
    } catch (err) {
      console.error(err);
      toast.error("Erreur lors de l'import Excel.");
    } finally {
      if (fileRef.current) fileRef.current.value = '';
      setImporting(false);
    }
  }

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Membres"
        subtitle={`${members.length} membre(s) dans l'association`}
        actions={
          <>
            <input ref={fileRef} type="file" accept=".xlsx,.xls" onChange={handleImport} className="hidden" />
            <Button variant="secondary" size="sm" icon={<Upload className="h-4 w-4" />} loading={importing} onClick={() => fileRef.current?.click()}>
              <span className="hidden sm:inline">Importer</span>
            </Button>
            <Button variant="secondary" size="sm" icon={<Download className="h-4 w-4" />} onClick={handleExport}>
              <span className="hidden sm:inline">Exporter</span>
            </Button>
            <Button size="sm" icon={<UserPlus className="h-4 w-4" />} onClick={openCreate}>
              Nouveau membre
            </Button>
          </>
        }
      />

      <div className="mb-4 max-w-md">
        <SearchInput value={search} onChange={setSearch} placeholder="Rechercher par ID, nom ou téléphone…" />
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <Spinner label="Chargement des membres…" />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Users className="h-7 w-7" />}
            title={search ? 'Aucun résultat' : 'Aucun membre'}
            description={search ? 'Essayez une autre recherche.' : 'Commencez par ajouter votre premier membre.'}
            action={!search && <Button icon={<UserPlus className="h-4 w-4" />} onClick={openCreate}>Ajouter un membre</Button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs font-semibold uppercase tracking-wide text-slate-400 dark:border-white/5">
                  <th className="px-4 py-3 sm:px-6">Identifiant</th>
                  <th className="hidden px-4 py-3 sm:px-6 md:table-cell">Nom</th>
                  <th className="hidden px-4 py-3 sm:px-6 lg:table-cell">Téléphone</th>
                  <th className="hidden px-4 py-3 sm:table-cell sm:px-6">Adhésion</th>
                  <th className="px-4 py-3 text-right sm:px-6">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-white/5">
                {currentItems.map((m) => (
                  <tr key={m.id} className="transition hover:bg-slate-50/70 dark:hover:bg-white/[0.03]">
                    <td className="px-4 py-3 sm:px-6">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-50 text-xs font-bold text-primary-700 dark:bg-primary-500/15 dark:text-primary-300">
                          {initials(m.name)}
                        </span>
                        <div className="min-w-0">
                          <Badge tone="green">{m.member_id}</Badge>
                          <p className="mt-0.5 truncate text-sm font-medium text-slate-700 dark:text-slate-200 md:hidden">{m.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-4 py-3 font-medium text-slate-700 dark:text-slate-200 sm:px-6 md:table-cell">{m.name}</td>
                    <td className="hidden px-4 py-3 text-slate-500 dark:text-slate-400 sm:px-6 lg:table-cell">
                      {m.phone ? (
                        <span className="inline-flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" />{m.phone}</span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="hidden px-4 py-3 text-slate-500 dark:text-slate-400 sm:table-cell sm:px-6">{formatDate(m.joined_at)}</td>
                    <td className="px-4 py-3 sm:px-6">
                      <div className="flex items-center justify-end gap-1">
                        <IconBtn title="Partager sur WhatsApp" onClick={() => shareWhatsApp(m)} className="hover:text-primary-600">
                          <Share2 className="h-4 w-4" />
                        </IconBtn>
                        <IconBtn title="Modifier" onClick={() => openEdit(m)} className="hover:text-sky-600">
                          <Pencil className="h-4 w-4" />
                        </IconBtn>
                        <IconBtn title="Supprimer" onClick={() => setToDelete(m)} className="hover:text-red-600">
                          <Trash2 className="h-4 w-4" />
                        </IconBtn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        onPageChange={handlePageChange}
        rangeStart={rangeStart}
        rangeEnd={rangeEnd}
        total={total}
      />

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={editing ? 'Modifier le membre' : 'Nouveau membre'} subtitle={editing ? editing.member_id : "L'identifiant est généré automatiquement"}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="Nom complet" name="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex : Amadou Diallo" required autoFocus />
          <Input label="Téléphone" name="phone" type="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+221 77 000 00 00" hint="Optionnel — utilisé pour le partage WhatsApp." />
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
        message="Cette action est irréversible."
        detail={toDelete ? `${toDelete.member_id} — ${toDelete.name}` : undefined}
      />
    </div>
  );
}

function IconBtn({ children, title, onClick, className }: { children: React.ReactNode; title: string; onClick: () => void; className?: string }) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={`flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 dark:hover:bg-white/5 ${className ?? ''}`}
    >
      {children}
    </button>
  );
}
