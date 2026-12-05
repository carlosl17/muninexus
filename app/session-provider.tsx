'use client';
import { createContext, useContext, useState, type ReactNode } from 'react';

type User = { login: string; rol: string; sede_id?: string | number; [key: string]: unknown };
type Session = { user: User | null; setUser: (u: User | null) => void; token: string; setToken: (t: string) => void };
const Context = createContext<Session | null>(null);
export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState('');
  return <Context.Provider value={{user,setUser,token,setToken}}>{children}</Context.Provider>;
}
export function useSession() {
  const session = useContext(Context);
  if (!session) throw new Error('SessionProvider no disponible');
  return session;
}
