// Supabase client configuration
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

// Create client only if environment variables are available
export const supabase = supabaseUrl && supabaseAnonKey 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// User profile types
export interface UserProfile {
  id: string;
  firebase_uid: string;
  email: string;
  name: string;
  phone: string;
  role: 'student' | 'restaurant_owner';
  campus?: string;
  is_vit_user: boolean;
  created_at: string;
  updated_at: string;
}

// Helper functions for user profiles
export async function createUserProfile(data: Omit<UserProfile, 'id' | 'created_at' | 'updated_at'>) {
  if (!supabase) {
    throw new Error('Supabase client not initialized. Check environment variables.');
  }
  
  const { data: profile, error } = await supabase
    .from('user_profiles')
    .insert([{
      ...data,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }])
    .select()
    .single();

  if (error) throw error;
  return profile;
}

export async function getUserProfile(firebaseUid: string): Promise<UserProfile | null> {
  if (!supabase) {
    console.error('Supabase client not initialized');
    return null;
  }
  
  const { data, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('firebase_uid', firebaseUid)
    .single();

  if (error) {
    if (error.code === 'PGRST116') return null; // Not found
    throw error;
  }
  
  return data;
}

export async function updateUserProfile(firebaseUid: string, updates: Partial<UserProfile>) {
  if (!supabase) {
    throw new Error('Supabase client not initialized. Check environment variables.');
  }
  
  const { data, error } = await supabase
    .from('user_profiles')
    .update({
      ...updates,
      updated_at: new Date().toISOString()
    })
    .eq('firebase_uid', firebaseUid)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getUserPhone(firebaseUid: string): Promise<string | null> {
  const profile = await getUserProfile(firebaseUid);
  return profile?.phone || null;
}
