/*
  # Mise à jour des politiques de sécurité pour la table wells

  1. Sécurité
    - Active RLS sur la table wells
    - Supprime les anciennes politiques restrictives
    - Ajoute de nouvelles politiques permettant l'accès public
*/

-- Activer RLS sur la table wells
ALTER TABLE wells ENABLE ROW LEVEL SECURITY;

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Allow authenticated users to insert wells" ON wells;
DROP POLICY IF EXISTS "Allow authenticated users to read wells" ON wells;

-- Créer les nouvelles politiques
CREATE POLICY "Enable read access for all users" ON wells
  FOR SELECT USING (true);

CREATE POLICY "Enable insert access for all users" ON wells
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable update access for all users" ON wells
  FOR UPDATE USING (true);