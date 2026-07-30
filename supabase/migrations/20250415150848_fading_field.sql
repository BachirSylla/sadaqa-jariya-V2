/*
  # Mise à jour des politiques de sécurité pour la table members

  1. Sécurité
    - Mise à jour des politiques RLS pour la table `members`
    - Ajout de politiques pour permettre l'insertion et la lecture des données
*/

-- Activer RLS sur la table members
ALTER TABLE members ENABLE ROW LEVEL SECURITY;

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Allow authenticated users to insert members" ON members;
DROP POLICY IF EXISTS "Allow authenticated users to read members" ON members;

-- Créer les nouvelles politiques
CREATE POLICY "Enable read access for all users" ON members
  FOR SELECT USING (true);

CREATE POLICY "Enable insert access for all users" ON members
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable update access for all users" ON members
  FOR UPDATE USING (true);