/*
  # Initial Schema for Well Drilling Association

  1. New Tables
    - `members`
      - `id` (uuid, primary key)
      - `member_id` (text, unique) - Custom member identifier
      - `name` (text) - Member's name
      - `joined_at` (timestamptz) - When they joined
      - `created_at` (timestamptz)

    - `contributions`
      - `id` (uuid, primary key)
      - `member_id` (uuid, references members)
      - `amount` (decimal)
      - `month` (date) - Contribution month
      - `payment_date` (timestamptz)
      - `created_at` (timestamptz)

    - `wells`
      - `id` (uuid, primary key)
      - `region` (text)
      - `village` (text)
      - `cost` (decimal)
      - `month` (date)
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all tables
    - Add policies for authenticated users
*/

-- Create members table
CREATE TABLE members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id text UNIQUE NOT NULL,
  name text NOT NULL,
  joined_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Create contributions table
CREATE TABLE contributions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid REFERENCES members(id) NOT NULL,
  amount decimal NOT NULL,
  month date NOT NULL,
  payment_date timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz DEFAULT now()
);

-- Create wells table
CREATE TABLE wells (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  region text NOT NULL,
  village text NOT NULL,
  cost decimal NOT NULL,
  month date NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE contributions ENABLE ROW LEVEL SECURITY;
ALTER TABLE wells ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Allow authenticated users to read members"
  ON members FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to insert members"
  ON members FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow authenticated users to read contributions"
  ON contributions FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to insert contributions"
  ON contributions FOR INSERT TO authenticated WITH CHECK (true);

CREATE POLICY "Allow authenticated users to read wells"
  ON wells FOR SELECT TO authenticated USING (true);

CREATE POLICY "Allow authenticated users to insert wells"
  ON wells FOR INSERT TO authenticated WITH CHECK (true);