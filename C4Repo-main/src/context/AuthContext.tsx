import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
}

interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: 'coach' | 'client';
  requestedRole?: 'coach' | 'client';
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  loading: true,
  isAdmin: false,
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user);
      if (user) {
        const docRef = doc(db, 'users', user.uid);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        } else {
          // New user registration
          const requestedRole = localStorage.getItem('c4_requested_role') || 'client';
          const displayName = localStorage.getItem('c4_display_name') || user.displayName || 'Athlete';
          
          // SECURITY: No one can set themselves as a coach directly.
          // Everyone starts as a client unless it's the super-admin.
          const isSuperAdmin = user.email === 'antony.lockhart@gmail.com';
          const assignedRole = isSuperAdmin ? 'coach' : 'client';

          const newProfile: UserProfile = {
            uid: user.uid,
            name: displayName,
            email: user.email || '',
            role: assignedRole,
            requestedRole: isSuperAdmin ? 'coach' : (requestedRole as 'coach' | 'client'),
          };
          await setDoc(docRef, newProfile);
          setProfile(newProfile);
          
          // Cleanup
          localStorage.removeItem('c4_requested_role');
          localStorage.removeItem('c4_display_name');
        }
      } else {
        setProfile(null);
      }
      setLoading(false);
    });

    return unsubscribe;
  }, []);

  const isAdmin = profile?.role === 'coach' || user?.email === 'antony.lockhart@gmail.com';

  return (
    <AuthContext.Provider value={{ user, profile, loading, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
};
