# Sadaqa Jariya — Application de gestion (v2)

Refonte moderne, responsive et **installable (PWA)** de l'application de gestion de l'association
**Sadaqa Jariya** (cotisations des membres et financement de projets caritatifs au Sénégal).

Le **backend reste 100 % sur Supabase** (base de données, API). Cette application est le **frontend**
qui s'y connecte. Aucune donnée n'est déplacée : l'app lit et écrit dans votre Supabase existant.

## ✨ Nouveautés de la refonte

- 🎨 **Design élégant vert/or islamique**, mode **clair + sombre**
- 📱 **100 % responsive** (mobile, tablette, ordinateur) + **PWA installable** et utilisable hors-ligne
- 💰 Affichage **FCFA** partout
- 📊 **Tableau de bord analytique** : évolution des cotisations, collecté vs dépensé, dons par nature/région, **solde de trésorerie**
- 🗓️ **Suivi mensuel** (nouveau) : qui a cotisé / qui n'a pas cotisé, taux de recouvrement, **relance WhatsApp** en un clic
- 👥 **Membres** : CRUD, ID auto (A0001…), import Excel, export PDF, partage WhatsApp
- 🤝 **Cotisations** : CRUD, moyens de paiement (Wave, Orange Money, Espèces, Autre), filtre par période, export PDF
- 💧 **Dons & projets** : CRUD, types (puits, mosquée, école coranique, reboisement…), 14 régions, export PDF
- ⚡ **Code splitté** : les libs lourdes (Excel, PDF) ne se chargent qu'à la demande

## 🧱 Stack

Vite • React 18 • TypeScript • Tailwind CSS • Supabase • Recharts • lucide-react • jsPDF • SheetJS (xlsx) • vite-plugin-pwa

## 🚀 Démarrage

```bash
npm install
cp .env.example .env   # puis renseignez vos clés Supabase
npm run dev            # http://localhost:5173
```

### Variables d'environnement (`.env`)

```
VITE_SUPABASE_URL=https://vbsszyfhdjxapxpgljnm.supabase.co
VITE_SUPABASE_ANON_KEY=<votre clé anon>
```

> La clé `anon` (publique) est celle attendue par le frontend. Ne mettez **jamais** la clé `service_role` ici.

## 📦 Build de production

```bash
npm run build     # génère le dossier dist/ (avec service worker PWA)
npm run preview   # prévisualise le build en local
```

## ☁️ Déploiement (Vercel / Netlify)

1. Poussez ce dossier sur GitHub.
2. Importez le repo dans **Vercel** (ou Netlify).
3. Framework : **Vite**. Build : `npm run build`. Dossier de sortie : `dist`.
4. Ajoutez les variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` dans les réglages du projet.
5. Déployez. L'app est alors installable comme une application (bouton « Installer l'app » ou menu du navigateur).

Le fichier `vercel.json` (fourni) redirige toutes les routes vers `index.html` (SPA).

## 🔐 Sécurité — à savoir

Aujourd'hui, les politiques **RLS** de votre base autorisent la lecture **et l'écriture publiques**
(n'importe qui possédant la clé anon peut modifier les données). C'est volontaire pour cette version
(pas d'authentification demandée). Quand vous voudrez sécuriser l'app, la marche à suivre est :

1. Activer **Supabase Auth** (email/mot de passe).
2. Restreindre les policies RLS aux utilisateurs **authentifiés** (`auth.role() = 'authenticated'`).
3. Ajouter un écran de connexion (le code est prêt à l'accueillir).

Dites-le moi et j'ajoute l'authentification.

## 🗂️ Structure

```
src/
  components/     UI (Button, Modal, Field, Combobox, Pagination…), charts, Layout, Logo
  context/        ThemeContext (clair/sombre), ToastContext (notifications)
  hooks/          usePagination, usePWAInstall
  lib/            supabase, format (FCFA/dates), exports (PDF), types
  pages/          Dashboard, Members, Contributions, Tracking, Donations
  utils/          idGenerator (A0001…)
supabase/
  migrations/     schéma de référence (historique de la base existante)
```
