/*
  # Ajout du type de don

  1. Modifications
    - Ajout de la colonne `type` à la table `wells`
      - Type: text
      - Nullable: true (pour ne pas affecter les dons existants)
*/

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'wells' AND column_name = 'type'
  ) THEN
    ALTER TABLE wells ADD COLUMN type text;
  END IF;
END $$;