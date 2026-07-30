/*
  # Ajout des politiques de suppression

  1. Sécurité
    - Ajout des politiques DELETE pour toutes les tables
    - Permet aux utilisateurs authentifiés de supprimer des enregistrements
*/

-- Ajouter la politique de suppression pour la table members
CREATE POLICY "Enable delete for users" ON members
    FOR DELETE USING (true);

-- Ajouter la politique de suppression pour la table contributions
CREATE POLICY "Enable delete for users" ON contributions
    FOR DELETE USING (true);

-- Ajouter la politique de suppression pour la table wells
CREATE POLICY "Enable delete for users" ON wells
    FOR DELETE USING (true);