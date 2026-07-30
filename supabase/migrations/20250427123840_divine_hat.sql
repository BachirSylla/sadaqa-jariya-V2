/*
  # Fix members table policies

  1. Security Changes
    - Disable RLS temporarily
    - Drop all existing policies
    - Create new unrestricted policies
    - Re-enable RLS
*/

-- Temporarily disable RLS
ALTER TABLE members DISABLE ROW LEVEL SECURITY;

-- Drop all existing policies
DROP POLICY IF EXISTS "Enable read access for all users" ON members;
DROP POLICY IF EXISTS "Enable insert access for all users" ON members;
DROP POLICY IF EXISTS "Enable update access for all users" ON members;
DROP POLICY IF EXISTS "Enable delete for users" ON members;

-- Create new unrestricted policies
CREATE POLICY "Enable read access for all users" ON members
    FOR SELECT USING (true);

CREATE POLICY "Enable insert access for all users" ON members
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Enable update access for all users" ON members
    FOR UPDATE USING (true);

CREATE POLICY "Enable delete for users" ON members
    FOR DELETE USING (true);

-- Re-enable RLS
ALTER TABLE members ENABLE ROW LEVEL SECURITY;