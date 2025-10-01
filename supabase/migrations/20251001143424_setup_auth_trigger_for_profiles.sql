/*
  # Configuration de l'authentification automatique
  
  ## Description
  Cette migration configure un trigger qui crée automatiquement un profil utilisateur
  dans la table `profiles` lorsqu'un nouvel utilisateur s'inscrit via Supabase Auth.
  
  ## Détails
  1. Fonction trigger `handle_new_user()`
     - Se déclenche après l'insertion dans `auth.users`
     - Crée automatiquement un profil avec le rôle 'client' par défaut
     - Extrait l'email et les métadonnées de l'utilisateur
  
  2. Trigger `on_auth_user_created`
     - S'active après chaque création d'utilisateur
     - Appelle la fonction `handle_new_user()`
  
  ## Notes importantes
  - Le rôle par défaut est 'client'
  - Les admins doivent être créés manuellement ou via une promotion ultérieure
  - Le trigger garantit la cohérence entre auth.users et profiles
*/

-- Fonction pour créer automatiquement un profil lors de l'inscription
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'client'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger pour appeler la fonction après création d'un utilisateur
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
