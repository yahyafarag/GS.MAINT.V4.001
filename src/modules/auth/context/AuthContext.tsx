import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/src/shared/lib/supabase';
import { UserProfile } from '@/src/shared/types';

interface AuthContextType {
  user: any | null;
  profile: UserProfile | null;
  loading: boolean;
  signIn: (code: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({} as AuthContextType);

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<any | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for a locally saved session (Employee Code)
    const savedCode = localStorage.getItem('active_employee_code');
    if (savedCode) {
      fetchProfileByCode(savedCode);
    } else {
      setLoading(false);
    }
  }, []);

  const fetchProfileByCode = async (code: string) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .or(`code.eq.${code},employee_code.eq.${code}`)
        .single();
      
      if (error || !data) {
        console.warn('Profile fetch by code error:', error);
        localStorage.removeItem('active_employee_code');
        setProfile(null);
      } else {
        setProfile(data);
        // Set a dummy user object to satisfy components checking for "user"
        setUser({ id: data.id, email: `${code}@fsc.local` });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const signIn = async (code: string) => {
    setLoading(true);
    try {
      // 1. Verify employee code exists in profiles
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .or(`code.eq.${code},employee_code.eq.${code}`)
        .single();

      if (profileError || !profileData) {
        throw new Error('كود الموظف غير مسجل في النظام');
      }

      // 2. Save the active code to localStorage (Local Session)
      localStorage.setItem('active_employee_code', code);
      setProfile(profileData);
      setUser({ id: profileData.id, email: `${code}@fsc.local` });
      
    } catch (error: any) {
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const signOut = async () => {
    localStorage.removeItem('active_employee_code');
    setProfile(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, signIn, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}
