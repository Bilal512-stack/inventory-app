/*
  # Schéma complet de gestion de stocks
  
  ## Vue d'ensemble
  Système de gestion de stocks avec authentification, rôles, produits, mouvements, commandes et fournisseurs.
  
  ## 1. Tables créées
  
  ### profiles
  - Extension de auth.users pour les profils utilisateurs
  - `id` (uuid, FK vers auth.users)
  - `email` (text)
  - `full_name` (text)
  - `role` (enum: admin, magasinier, responsable, client)
  - `created_at`, `updated_at` (timestamp)
  
  ### categories
  - Catégories de produits
  - `id` (uuid, PK)
  - `name` (text, unique)
  - `description` (text)
  - `created_at`, `updated_at` (timestamp)
  
  ### fournisseurs (suppliers)
  - Fournisseurs des produits
  - `id` (uuid, PK)
  - `name` (text)
  - `contact_name` (text)
  - `email` (text)
  - `phone` (text)
  - `address` (text)
  - `created_at`, `updated_at` (timestamp)
  
  ### produits (products)
  - Produits en stock
  - `id` (uuid, PK)
  - `name` (text)
  - `description` (text)
  - `sku` (text, unique)
  - `category_id` (uuid, FK vers categories)
  - `fournisseur_id` (uuid, FK vers fournisseurs)
  - `price` (numeric)
  - `quantity_in_stock` (integer, default 0)
  - `min_stock_level` (integer, default 10)
  - `created_at`, `updated_at` (timestamp)
  
  ### mouvements (stock movements)
  - Entrées et sorties de stock
  - `id` (uuid, PK)
  - `produit_id` (uuid, FK vers produits)
  - `user_id` (uuid, FK vers auth.users)
  - `type` (enum: entree, sortie)
  - `quantity` (integer)
  - `reason` (text)
  - `created_at` (timestamp)
  
  ### commandes (orders)
  - Commandes clients
  - `id` (uuid, PK)
  - `client_id` (uuid, FK vers auth.users)
  - `status` (enum: en_attente, validee, expediee, livree, annulee)
  - `total_amount` (numeric, default 0)
  - `notes` (text)
  - `created_at`, `updated_at` (timestamp)
  
  ### lignes_commande (order lines)
  - Lignes de détail des commandes
  - `id` (uuid, PK)
  - `commande_id` (uuid, FK vers commandes)
  - `produit_id` (uuid, FK vers produits)
  - `quantity` (integer)
  - `unit_price` (numeric)
  - `subtotal` (numeric)
  - `created_at` (timestamp)
  
  ## 2. Sécurité (Row Level Security)
  
  Toutes les tables ont RLS activé avec des politiques basées sur les rôles :
  - **Admin** : accès complet à tout
  - **Responsable** : lecture complète + gestion des commandes
  - **Magasinier** : gestion des produits et mouvements
  - **Client** : lecture des produits + gestion de ses propres commandes
  
  ## 3. Fonctions & Triggers
  
  - Trigger pour mettre à jour `updated_at` automatiquement
  - Trigger pour mettre à jour le stock après un mouvement
  - Trigger pour calculer le total de la commande
  
  ## 4. Index
  
  Index créés pour optimiser les requêtes fréquentes :
  - produits.category_id
  - produits.fournisseur_id
  - mouvements.produit_id
  - commandes.client_id
  - lignes_commande.commande_id
*/

-- Activer l'extension UUID si pas déjà activée
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Types ENUM pour les rôles et statuts
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('admin', 'magasinier', 'responsable', 'client');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE movement_type AS ENUM ('entree', 'sortie');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE order_status AS ENUM ('en_attente', 'validee', 'expediee', 'livree', 'annulee');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- Fonction pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Table: profiles (extension de auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users ON DELETE CASCADE,
  email text NOT NULL,
  full_name text,
  role user_role NOT NULL DEFAULT 'client',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table: categories
CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text UNIQUE NOT NULL,
  description text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table: fournisseurs
CREATE TABLE IF NOT EXISTS fournisseurs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  contact_name text,
  email text,
  phone text,
  address text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table: produits
CREATE TABLE IF NOT EXISTS produits (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  description text,
  sku text UNIQUE NOT NULL,
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  fournisseur_id uuid REFERENCES fournisseurs(id) ON DELETE SET NULL,
  price numeric(10,2) NOT NULL DEFAULT 0,
  quantity_in_stock integer NOT NULL DEFAULT 0,
  min_stock_level integer NOT NULL DEFAULT 10,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table: mouvements
CREATE TABLE IF NOT EXISTS mouvements (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  produit_id uuid NOT NULL REFERENCES produits(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type movement_type NOT NULL,
  quantity integer NOT NULL,
  reason text,
  created_at timestamptz DEFAULT now()
);

-- Table: commandes
CREATE TABLE IF NOT EXISTS commandes (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  client_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status order_status NOT NULL DEFAULT 'en_attente',
  total_amount numeric(10,2) NOT NULL DEFAULT 0,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Table: lignes_commande
CREATE TABLE IF NOT EXISTS lignes_commande (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  commande_id uuid NOT NULL REFERENCES commandes(id) ON DELETE CASCADE,
  produit_id uuid NOT NULL REFERENCES produits(id) ON DELETE CASCADE,
  quantity integer NOT NULL,
  unit_price numeric(10,2) NOT NULL,
  subtotal numeric(10,2) NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- Index pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_produits_category ON produits(category_id);
CREATE INDEX IF NOT EXISTS idx_produits_fournisseur ON produits(fournisseur_id);
CREATE INDEX IF NOT EXISTS idx_mouvements_produit ON mouvements(produit_id);
CREATE INDEX IF NOT EXISTS idx_mouvements_user ON mouvements(user_id);
CREATE INDEX IF NOT EXISTS idx_commandes_client ON commandes(client_id);
CREATE INDEX IF NOT EXISTS idx_lignes_commande ON lignes_commande(commande_id);

-- Triggers pour updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_categories_updated_at ON categories;
CREATE TRIGGER update_categories_updated_at BEFORE UPDATE ON categories
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_fournisseurs_updated_at ON fournisseurs;
CREATE TRIGGER update_fournisseurs_updated_at BEFORE UPDATE ON fournisseurs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_produits_updated_at ON produits;
CREATE TRIGGER update_produits_updated_at BEFORE UPDATE ON produits
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_commandes_updated_at ON commandes;
CREATE TRIGGER update_commandes_updated_at BEFORE UPDATE ON commandes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Trigger pour mettre à jour le stock automatiquement après un mouvement
CREATE OR REPLACE FUNCTION update_stock_after_movement()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.type = 'entree' THEN
    UPDATE produits 
    SET quantity_in_stock = quantity_in_stock + NEW.quantity
    WHERE id = NEW.produit_id;
  ELSIF NEW.type = 'sortie' THEN
    UPDATE produits 
    SET quantity_in_stock = quantity_in_stock - NEW.quantity
    WHERE id = NEW.produit_id;
  END IF;
  RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS trigger_update_stock ON mouvements;
CREATE TRIGGER trigger_update_stock AFTER INSERT ON mouvements
  FOR EACH ROW EXECUTE FUNCTION update_stock_after_movement();

-- Trigger pour calculer le total de la commande
CREATE OR REPLACE FUNCTION update_order_total()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE commandes 
  SET total_amount = (
    SELECT COALESCE(SUM(subtotal), 0)
    FROM lignes_commande
    WHERE commande_id = NEW.commande_id
  )
  WHERE id = NEW.commande_id;
  RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS trigger_update_order_total ON lignes_commande;
CREATE TRIGGER trigger_update_order_total AFTER INSERT OR UPDATE OR DELETE ON lignes_commande
  FOR EACH ROW EXECUTE FUNCTION update_order_total();

-- ============================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================

-- Activer RLS sur toutes les tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE fournisseurs ENABLE ROW LEVEL SECURITY;
ALTER TABLE produits ENABLE ROW LEVEL SECURITY;
ALTER TABLE mouvements ENABLE ROW LEVEL SECURITY;
ALTER TABLE commandes ENABLE ROW LEVEL SECURITY;
ALTER TABLE lignes_commande ENABLE ROW LEVEL SECURITY;

-- Fonction helper pour obtenir le rôle de l'utilisateur courant
CREATE OR REPLACE FUNCTION get_user_role()
RETURNS user_role AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- POLICIES pour profiles
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (id = auth.uid() OR get_user_role() IN ('admin', 'responsable'));

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "Admins can manage all profiles"
  ON profiles FOR ALL
  TO authenticated
  USING (get_user_role() = 'admin')
  WITH CHECK (get_user_role() = 'admin');

-- POLICIES pour categories
CREATE POLICY "Everyone can view categories"
  ON categories FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admin and magasinier can manage categories"
  ON categories FOR ALL
  TO authenticated
  USING (get_user_role() IN ('admin', 'magasinier'))
  WITH CHECK (get_user_role() IN ('admin', 'magasinier'));

-- POLICIES pour fournisseurs
CREATE POLICY "Everyone can view fournisseurs"
  ON fournisseurs FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admin and magasinier can manage fournisseurs"
  ON fournisseurs FOR ALL
  TO authenticated
  USING (get_user_role() IN ('admin', 'magasinier'))
  WITH CHECK (get_user_role() IN ('admin', 'magasinier'));

-- POLICIES pour produits
CREATE POLICY "Everyone can view produits"
  ON produits FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admin and magasinier can manage produits"
  ON produits FOR ALL
  TO authenticated
  USING (get_user_role() IN ('admin', 'magasinier'))
  WITH CHECK (get_user_role() IN ('admin', 'magasinier'));

-- POLICIES pour mouvements
CREATE POLICY "Everyone can view mouvements"
  ON mouvements FOR SELECT
  TO authenticated
  USING (get_user_role() IN ('admin', 'responsable', 'magasinier'));

CREATE POLICY "Admin and magasinier can create mouvements"
  ON mouvements FOR INSERT
  TO authenticated
  WITH CHECK (get_user_role() IN ('admin', 'magasinier'));

CREATE POLICY "Admins can delete mouvements"
  ON mouvements FOR DELETE
  TO authenticated
  USING (get_user_role() = 'admin');

-- POLICIES pour commandes
CREATE POLICY "Users can view own commandes"
  ON commandes FOR SELECT
  TO authenticated
  USING (client_id = auth.uid() OR get_user_role() IN ('admin', 'responsable'));

CREATE POLICY "Clients can create commandes"
  ON commandes FOR INSERT
  TO authenticated
  WITH CHECK (client_id = auth.uid());

CREATE POLICY "Clients can update own commandes"
  ON commandes FOR UPDATE
  TO authenticated
  USING (client_id = auth.uid() OR get_user_role() IN ('admin', 'responsable'))
  WITH CHECK (client_id = auth.uid() OR get_user_role() IN ('admin', 'responsable'));

CREATE POLICY "Admins can delete commandes"
  ON commandes FOR DELETE
  TO authenticated
  USING (get_user_role() = 'admin');

-- POLICIES pour lignes_commande
CREATE POLICY "Users can view own order lines"
  ON lignes_commande FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM commandes 
      WHERE commandes.id = lignes_commande.commande_id 
      AND (commandes.client_id = auth.uid() OR get_user_role() IN ('admin', 'responsable'))
    )
  );

CREATE POLICY "Users can manage own order lines"
  ON lignes_commande FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM commandes 
      WHERE commandes.id = lignes_commande.commande_id 
      AND (commandes.client_id = auth.uid() OR get_user_role() IN ('admin', 'responsable'))
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM commandes 
      WHERE commandes.id = lignes_commande.commande_id 
      AND (commandes.client_id = auth.uid() OR get_user_role() IN ('admin', 'responsable'))
    )
  );
