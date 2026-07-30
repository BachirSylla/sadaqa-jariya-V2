/*
  # Mise à jour des politiques de sécurité pour la table contributions

  1. Sécurité
    - Mise à jour des politiques RLS pour la table `contributions`
    - Ajout de politiques pour permettre l'insertion et la lecture des données
*/

-- Activer RLS sur la table contributions
ALTER TABLE contributions ENABLE ROW LEVEL SECURITY;

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Allow authenticated users to insert contributions" ON contributions;
DROP POLICY IF EXISTS "Allow authenticated users to read contributions" ON contributions;

-- Créer les nouvelles politiques
CREATE POLICY "Enable read access for all users" ON contributions
  FOR SELECT USING (true);

CREATE POLICY "Enable insert access for all users" ON contributions
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable update access for all users" ON contributions
  FOR UPDATE USING (true);