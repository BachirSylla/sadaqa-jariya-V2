/*
  # Update RLS policies for members table

  1. Security
    - Drop existing policies
    - Create new policies with public access
    - Enable all CRUD operations for public access
*/

-- Drop existing policies
DROP POLICY IF EXISTS "Enable read access for all users" ON members;
DROP POLICY IF EXISTS "Enable insert access for all users" ON members;
DROP POLICY IF EXISTS "Enable update access for all users" ON members;
DROP POLICY IF EXISTS "Enable delete for users" ON members;

-- Create new policies with public access
CREATE POLICY "Enable read access for all users" ON members
    FOR SELECT TO public USING (true);

CREATE POLICY "Enable insert access for all users" ON members
    FOR INSERT TO public WITH CHECK (true);

CREATE POLICY "Enable update access for all users" ON members
    FOR UPDATE TO public USING (true);

CREATE POLICY "Enable delete for users" ON members
    FOR DELETE TO public USING (true);