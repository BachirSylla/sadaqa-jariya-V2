/*
  # Ajout du moyen de paiement aux cotisations

  1. Modifications
    - Ajout de la colonne `payment_method` à la table `contributions`
      - Type: text
      - Nullable: true (optionnel)
*/

DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'contributions' AND column_name = 'payment_method'
  ) THEN
    ALTER TABLE contributions ADD COLUMN payment_method text;
  END IF;
END $$;