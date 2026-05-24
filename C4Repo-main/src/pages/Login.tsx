import React, { useState } from 'react';
import { signInWithPopup, GoogleAuthProvider, signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase';
import { motion } from 'motion/react';
import { LogIn, UserPlus } from 'lucide-react';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [requestedRole, setRequestedRole] = useState<'client' | 'coach'>('client');
  const [name, setName] = useState('');
  const [error, setError] = useState('');

  const handleGoogleSignIn = async () => {
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      if (isRegistering) {
        if (!name) {
          setError("Name is required for registration");
          return;
        }
        // During registration, we'll store the requested role in localStorage temporarily
        // so the AuthContext can pick it up when it creates the profile.
        localStorage.setItem('c4_requested_role', requestedRole);
        localStorage.setItem('c4_display_name', name);
        await createUserWithEmailAndPassword(auth, email, password);
      } else {
        await signInWithEmailAndPassword(auth, email, password);
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center container mx-auto px-4">
      <motion.div 
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-coach-gray border border-gold/10 p-6 md:p-12 shadow-2xl"
      >
        <div className="text-center mb-12">
           <h1 className="logo-text mb-4">
            <span className="text-primary">C4</span> <span className="text-gold">Coaching</span>
          </h1>
          <p className="text-[11px] uppercase font-black text-gold/40 tracking-[0.2em]">Professional Athletic Management</p>
        </div>

        {error && (
          <div className="bg-primary/10 border border-primary text-primary p-4 mb-8 text-xs font-black uppercase tracking-widest">
            {error}
          </div>
        )}

        <form onSubmit={handleEmailAuth} className="space-y-6 mb-8">
          {isRegistering && (
            <div>
              <label className="section-label block mb-2">Display Name</label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full bg-black border border-gold/10 px-4 py-3 text-white focus:outline-none focus:border-primary transition-colors text-sm"
                placeholder="John Doe"
                required
              />
            </div>
          )}
          <div>
            <label className="section-label block mb-2">Email Address</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-black border border-gold/10 px-4 py-3 text-white focus:outline-none focus:border-primary transition-colors text-sm"
              placeholder="coach@example.com"
              required
            />
          </div>
          <div>
            <label className="section-label block mb-2">Password</label>
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-black border border-gold/10 px-4 py-3 text-white focus:outline-none focus:border-primary transition-colors text-sm"
              placeholder="••••••••"
              required
            />
          </div>

          {isRegistering && (
            <div>
              <label className="section-label block mb-2">Account Type</label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setRequestedRole('client')}
                  className={`py-3 text-[10px] font-black uppercase tracking-widest border transition-all ${requestedRole === 'client' ? 'bg-gold text-black border-gold' : 'border-gold/20 text-gold/40'}`}
                >
                  Client
                </button>
                <button
                  type="button"
                  onClick={() => setRequestedRole('coach')}
                  className={`py-3 text-[10px] font-black uppercase tracking-widest border transition-all ${requestedRole === 'coach' ? 'bg-primary text-white border-primary' : 'border-gold/20 text-gold/40'}`}
                >
                  Coach
                </button>
              </div>
              {requestedRole === 'coach' && (
                <p className="mt-2 text-[9px] text-primary/60 font-medium uppercase tracking-tight">Note: Coach access requires manual approval by an admin.</p>
              )}
            </div>
          )}
          
          <button type="submit" className="w-full btn-primary py-4 flex items-center justify-center space-x-3 group">
            {isRegistering ? <UserPlus size={18} /> : <LogIn size={18} />}
            <span>{isRegistering ? 'Create Account' : 'Sign In'}</span>
          </button>
        </form>

        <div className="relative mb-8 text-center">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gold/5"></div>
          </div>
          <span className="relative bg-coach-gray px-4 text-[10px] font-black uppercase tracking-widest text-gold/20">Third Party Auth</span>
        </div>

        <button 
          onClick={handleGoogleSignIn}
          className="w-full bg-white text-black py-4 font-black uppercase tracking-widest text-xs flex items-center justify-center space-x-3 hover:bg-gold transition-colors"
        >
          <img src="https://www.google.com/favicon.ico" alt="Google" className="w-4 h-4" />
          <span>Continue with Google</span>
        </button>

        <div className="mt-12 pt-8 border-t border-gold/10 text-center">
          <p className="text-[11px] font-black uppercase tracking-widest text-gold/30">
            {isRegistering ? 'Already a member?' : "New to the platform?"}{' '}
            <button 
              onClick={() => setIsRegistering(!isRegistering)}
              className="text-primary hover:text-gold transition-colors ml-2"
            >
              {isRegistering ? 'Sign In Now' : 'Join C4 Today'}
            </button>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
