export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type UserRole = 'admin' | 'magasinier' | 'responsable' | 'client';
export type MovementType = 'entree' | 'sortie';
export type OrderStatus = 'en_attente' | 'validee' | 'expediee' | 'livree' | 'annulee';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string | null;
          role: UserRole;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          role?: UserRole;
          created_at?: string;
          updated_at?: string;
        };
      };
      categories: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      fournisseurs: {
        Row: {
          id: string;
          name: string;
          contact_name: string | null;
          email: string | null;
          phone: string | null;
          address: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          contact_name?: string | null;
          email?: string | null;
          phone?: string | null;
          address?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          contact_name?: string | null;
          email?: string | null;
          phone?: string | null;
          address?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      produits: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          sku: string;
          category_id: string | null;
          fournisseur_id: string | null;
          price: number;
          quantity_in_stock: number;
          min_stock_level: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          sku: string;
          category_id?: string | null;
          fournisseur_id?: string | null;
          price?: number;
          quantity_in_stock?: number;
          min_stock_level?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          description?: string | null;
          sku?: string;
          category_id?: string | null;
          fournisseur_id?: string | null;
          price?: number;
          quantity_in_stock?: number;
          min_stock_level?: number;
          created_at?: string;
          updated_at?: string;
        };
      };
      mouvements: {
        Row: {
          id: string;
          produit_id: string;
          user_id: string;
          type: MovementType;
          quantity: number;
          reason: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          produit_id: string;
          user_id: string;
          type: MovementType;
          quantity: number;
          reason?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          produit_id?: string;
          user_id?: string;
          type?: MovementType;
          quantity?: number;
          reason?: string | null;
          created_at?: string;
        };
      };
      commandes: {
        Row: {
          id: string;
          client_id: string;
          status: OrderStatus;
          total_amount: number;
          notes: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          client_id: string;
          status?: OrderStatus;
          total_amount?: number;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          client_id?: string;
          status?: OrderStatus;
          total_amount?: number;
          notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      lignes_commande: {
        Row: {
          id: string;
          commande_id: string;
          produit_id: string;
          quantity: number;
          unit_price: number;
          subtotal: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          commande_id: string;
          produit_id: string;
          quantity: number;
          unit_price: number;
          subtotal: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          commande_id?: string;
          produit_id?: string;
          quantity?: number;
          unit_price?: number;
          subtotal?: number;
          created_at?: string;
        };
      };
    };
  };
}
