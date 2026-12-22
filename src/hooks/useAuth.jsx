import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [sessionExpired, setSessionExpired] = useState(false);
  const hadSessionRef = useRef(false);
  const intentionalLogoutRef = useRef(false);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return undefined;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null);
      if (data.session) hadSessionRef.current = true;
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession ?? null);
      if (nextSession) {
        hadSessionRef.current = true;
        setSessionExpired(false);
      } else if (event === 'SIGNED_OUT' && hadSessionRef.current && !intentionalLogoutRef.current) {
        setSessionExpired(true);
        hadSessionRef.current = false;
      }
      if (event === 'SIGNED_OUT') {
        intentionalLogoutRef.current = false;
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const signIn = async (email, password) => {
    if (!supabase) throw new Error('Supabase is not configured. Check your .env file.');
    setSessionExpired(false);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  };

  const signOut = async () => {
    if (!supabase) return;
    intentionalLogoutRef.current = true;
    hadSessionRef.current = false;
    await supabase.auth.signOut();
    setSession(null);
  };

  const clearExpiredFlag = () => setSessionExpired(false);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        loading,
        sessionExpired,
        clearExpiredFlag,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
