import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, orderBy, doc, writeBatch, getDoc, increment } from 'firebase/firestore';
import { db, handleFirestoreError } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { Info, Calendar as CalendarIcon, Clock, Users, CheckCircle, XCircle } from 'lucide-react';
import { format, isAfter, parseISO } from 'date-fns';
import { Link } from 'react-router-dom';

interface Session {
  id: string;
  title: string;
  date: string;
  time: string;
  capacity: number;
  attendeeCount: number;
  program?: any[];
}

export default function Booking() {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const { user, profile } = useAuth();

  useEffect(() => {
    const q = query(collection(db, 'sessions'), orderBy('date', 'asc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const sessionList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Session));
      setSessions(sessionList);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleBook = async (session: Session) => {
    if (!user || !profile) return;
    
    try {
      const bookingId = user.uid;
      const sessionRef = doc(db, 'sessions', session.id);
      const bookingRef = doc(db, 'sessions', session.id, 'bookings', bookingId);
      
      const existing = await getDoc(bookingRef);
      const batch = writeBatch(db);

      if (existing.exists()) {
        batch.delete(bookingRef);
        batch.update(sessionRef, { attendeeCount: increment(-1) });
        await batch.commit();
      } else {
        if (session.attendeeCount >= session.capacity) {
          alert("Session is full!");
          return;
        }
        batch.set(bookingRef, {
          userId: user.uid,
          sessionId: session.id,
          userName: profile.name,
          sessionTitle: session.title,
          timestamp: new Date().toISOString()
        });
        batch.update(sessionRef, { attendeeCount: increment(1) });
        await batch.commit();
      }
    } catch (err) {
      handleFirestoreError(err, 'write', `sessions/${session.id}/bookings`);
    }
  };

  if (loading) return <div className="text-gold text-center py-20 font-black uppercase tracking-widest">Loading Schedule...</div>;

  return (
    <div className="px-4 md:px-6 py-6 md:py-10 max-w-7xl mx-auto space-y-10">
      <header>
        <p className="section-label">Available Sessions</p>
        <h1 className="text-4xl md:text-8xl font-black text-white leading-none tracking-tighter uppercase">THE <span className="text-primary italic">SCHEDULE</span></h1>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
        <AnimatePresence>
          {sessions.map((session) => (
            <SessionCard 
              key={session.id} 
              session={session} 
              onBook={() => handleBook(session)}
            />
          ))}
        </AnimatePresence>
        
        {sessions.length === 0 && (
          <div className="col-span-full py-20 text-center bg-coach-gray border border-dashed border-gold/10">
            <p className="text-gold/20 font-black uppercase tracking-[0.3em]">No classes scheduled</p>
          </div>
        )}
      </div>
    </div>
  );
}

function SessionCard({ session, onBook }: { session: Session, onBook: () => any, key?: any }) {
  const [isBooked, setIsBooked] = useState(false);
  const { user } = useAuth();
  
  useEffect(() => {
    if (!user) return;
    const bookingRef = doc(db, 'sessions', session.id, 'bookings', user.uid);
    return onSnapshot(bookingRef, (doc) => {
      setIsBooked(doc.exists());
    });
  }, [user, session.id]);

  const isFull = session.attendeeCount >= session.capacity;
  const sessionDate = parseISO(session.date);
  const isPast = !isAfter(sessionDate, new Date()) && format(sessionDate, 'yyyy-MM-dd') !== format(new Date(), 'yyyy-MM-dd');

  return (
    <motion.div 
      layout
      className={`bg-coach-gray p-6 md:p-8 border-l-4 ${isBooked ? 'border-l-primary shadow-[inset_4px_0_20px_rgba(198,40,40,0.1)]' : 'border-l-gold/20'} flex flex-col justify-between`}
    >
      <div>
        <div className="flex justify-between items-start mb-6">
          <Link to={`/session/${session.id}`} className="flex-1 group">
             <div className="flex items-center gap-2 mb-1">
               <p className="text-primary text-2xl font-black group-hover:text-gold transition-colors">{session.time}</p>
               {session.program && session.program.length > 0 && (
                 <span className="text-[9px] bg-primary/10 text-primary border border-primary/20 px-1 font-black uppercase tracking-widest">
                   Programmed
                 </span>
               )}
             </div>
             <h3 className="text-3xl font-black text-white group-hover:text-gold transition-colors">{session.title}</h3>
          </Link>
          <div className="flex items-center gap-3">
            <Link to={`/session/${session.id}`} className="text-gold/20 hover:text-gold" title="Details">
              <Info size={20} />
            </Link>
            {isBooked && <CheckCircle size={24} className="text-primary" />}
          </div>
        </div>
        
        <div className="space-y-4 mb-8">
          <div className="flex items-center text-gold/60 gap-3 text-sm font-bold uppercase tracking-widest">
            <CalendarIcon size={16} />
            <span>{format(parseISO(session.date), 'PPPP')}</span>
          </div>
          <div className="flex items-center gap-3">
             <div className="flex-1">
              <div className="flex justify-between text-[10px] font-black uppercase tracking-widest mb-1">
                <span className="text-gold/40">Occupancy</span>
                <span className={isFull ? 'text-primary' : 'text-gold'}>{session.attendeeCount} / {session.capacity} booked</span>
              </div>
              <div className="w-full bg-black h-1 rounded-none overflow-hidden">
                <div 
                  className={`h-full transition-all duration-700 ${isFull ? 'bg-primary' : 'bg-gold'}`}
                  style={{ width: `${(session.attendeeCount / session.capacity) * 100}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <button 
          onClick={onBook}
          disabled={isPast || (!isBooked && isFull)}
          className={`flex-1 py-4 px-6 text-xs font-black uppercase tracking-widest transition-all duration-200 border ${
            isBooked 
              ? 'bg-primary/10 text-primary border-primary hover:bg-primary/20' 
              : isPast || isFull
                ? 'bg-transparent text-gold/20 border-gold/10 cursor-not-allowed'
                : 'bg-primary text-white border-primary hover:bg-red-700 shadow-lg shadow-primary/10'
          }`}
        >
          {isBooked ? (
            <span className="flex items-center justify-center gap-2"><XCircle size={14} /> Unbook Session</span>
          ) : isPast ? (
            'Finished'
          ) : isFull ? (
            'Fully Booked'
          ) : (
            'Book This Spot'
          )}
        </button>
        <Link 
          to={`/session/${session.id}`} 
          className="flex-1 py-4 px-6 bg-transparent border border-gold/10 text-gold/40 text-xs font-black uppercase tracking-widest hover:text-gold hover:border-gold/30 text-center flex items-center justify-center transition-all"
        >
          View Members
        </Link>
      </div>
    </motion.div>
  );
}
