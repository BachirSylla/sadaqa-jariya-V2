/*
  # Ajout du numéro de téléphone aux membres

  1. Modifications
    - Ajout de la colonne `phone` à la table `members`
      - Type: text
      - Nullable: true (pour ne pas affecter les membres existants)
*/

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'members' AND column_name = 'phone'
  ) THEN
    ALTER TABLE members ADD COLUMN phone text;
  END IF;
END $$;