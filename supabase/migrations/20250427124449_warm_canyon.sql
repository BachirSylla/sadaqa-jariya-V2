/*
  # Correction des politiques d'accès

  1. Sécurité
    - Désactive temporairement RLS
    - Supprime toutes les politiques existantes
    - Crée de nouvelles politiques sans restriction
*/

-- Désactiver temporairement RLS
ALTER TABLE members DISABLE ROW LEVEL SECURITY;
ALTER TABLE contributions DISABLE ROW LEVEL SECURITY;
ALTER TABLE wells DISABLE ROW LEVEL SECURITY;

-- Supprimer toutes les politiques existantes
DROP POLICY IF EXISTS "Enable read access for all users" ON members;
DROP POLICY IF EXISTS "Enable insert access for all users" ON members;
DROP POLICY IF EXISTS "Enable update access for all users" ON members;
DROP POLICY IF EXISTS "Enable delete for users" ON members;

-- Créer de nouvelles politiques sans restriction
CREATE POLICY "public_select" ON members FOR SELECT USING (true);
CREATE POLICY "public_insert" ON members FOR INSERT WITH CHECK (true);
CREATE POLICY "public_update" ON members FOR UPDATE USING (true);
CREATE POLICY "public_delete" ON members FOR DELETE USING (true);

-- Réactiver RLS
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE wells ENABLE ROW LEVEL SECURITY;