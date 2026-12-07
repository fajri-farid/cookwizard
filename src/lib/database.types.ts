export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          bio: string;
          first_name: string | null;
          last_name: string | null;
          username: string | null;
        };
        Insert: {
          id: string;
          display_name: string;
          bio?: string;
          first_name?: string | null;
          last_name?: string | null;
          username?: string | null;
        };
        Update: {
          id?: string;
          display_name?: string;
          bio?: string;
          first_name?: string | null;
          last_name?: string | null;
          username?: string | null;
        };
        Relationships: [];
      };
      recipes: {
        Row: {
          id: string;
          author_id: string;
          title: string;
          description: string;
          ingredients: string[];
          steps: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          author_id?: string;
          title: string;
          description: string;
          ingredients: string[];
          steps: string[];
          created_at?: string;
        };
        Update: {
          id?: string;
          author_id?: string;
          title?: string;
          description?: string;
          ingredients?: string[];
          steps?: string[];
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { consume_recipe_generation: { Args: never; Returns: number } };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};
