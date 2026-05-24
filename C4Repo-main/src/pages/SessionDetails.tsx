import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, onSnapshot, collection, query, writeBatch, increment, addDoc } from 'firebase/firestore';
import { db, handleFirestoreError } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { motion } from 'motion/react';
import { Calendar, Clock, ArrowLeft, UserCircle, XCircle, CheckCircle } from 'lucide-react';
import { format, parseISO } from 'date-fns';

interface Attendee {
  id: string;
  userName: string;
  userId: string;
}

export default function SessionDetails() {
  const { id } = useParams();
  const [session, setSession] = useState<any>(null);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);
  const { user, profile } = useAuth();

  const isBooked = attendees.some(a => a.userId === user?.uid);

  useEffect(() => {
    if (!id) return;

    const sessionRef = doc(db, 'sessions', id);
    const unsubSession = onSnapshot(sessionRef, (doc) => {
      if (doc.exists()) {
        setSession({ id: doc.id, ...doc.data() });
      }
      setLoading(false);
    });

    const bookingsQuery = query(collection(db, 'sessions', id, 'bookings'));
    const unsubBookings = onSnapshot(bookingsQuery, (snap) => {
      setAttendees(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Attendee)));
    });

    return () => { unsubSession(); unsubBookings(); };
  }, [id]);

  const handleCancelBooking = async () => {
    if (!user || !session || !profile) return;
    if (!window.confirm("Are you sure you want to cancel this booking?")) return;

    setCancelling(true);
    try {
      const batch = writeBatch(db);
      
      // 1. Remove the booking
      const bookingRef = doc(db, 'sessions', session.id, 'bookings', user.uid);
      batch.delete(bookingRef);

      // 2. Decrement session attendeeCount
      const sessionRef = doc(db, 'sessions', session.id);
      batch.update(sessionRef, {
        attendeeCount: increment(-1)
      });

      // 3. Create a notification for the coach
      const notificationRef = collection(db, 'notifications');
      await addDoc(notificationRef, {
        userId: user.uid,
        userName: profile.name,
        type: 'cancellation',
        message: `${profile.name} cancelled their booking for ${session.title}`,
        sessionId: session.id,
        sessionTitle: session.title,
        timestamp: new Date().toISOString()
      });

      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, 'write', `sessions/${session.id}/bookings/${user.uid}`);
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <div className="text-gold text-center py-20 font-black uppercase tracking-widest">Retrieving Session...</div>;
  if (!session) return <div className="text-center py-20"><ArrowLeft className="inline mr-2" /> Session not found. <Link to="/booking" className="text-gold uppercase font-black underline">Go back</Link></div>;

  return (
    <div className="max-w-6xl mx-auto px-6 py-10 space-y-12">
      <Link to="/booking" className="inline-flex items-center gap-2 text-gold/40 hover:text-gold transition-colors text-xs font-black uppercase tracking-widest">
        <ArrowLeft size={16} />
        <span>Return to Schedule</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-12 items-start">
        <div className="space-y-12">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-coach-gray p-10 border-l-4 border-primary"
          >
            <p className="section-label">Session Intelligence</p>
            <h1 className="text-5xl md:text-7xl font-black text-white mb-8 tracking-tighter uppercase leading-none">{session.title}</h1>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-10">
              <div className="flex items-center gap-4">
                <Calendar size={24} className="text-primary" />
                <div>
                  <p className="text-[10px] text-gold/40 uppercase font-black tracking-[0.2em] mb-1">Target Date</p>
                  <p className="text-xl text-white font-bold tracking-tight">{format(parseISO(session.date), 'PPPP')}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <Clock size={24} className="text-primary" />
                <div>
                  <p className="text-[10px] text-gold/40 uppercase font-black tracking-[0.2em] mb-1">Time Slot</p>
                  <p className="text-xl text-white font-bold tracking-tight">{session.time}</p>
                </div>
              </div>
            </div>
          </motion.div>

          <section>
            <p className="section-label">Session Program</p>
            {session.program && session.program.length > 0 ? (
              <div className="space-y-6">
                {session.program.map((block: any, idx: number) => (
                  <div key={idx} className="bg-coach-gray border border-gold/10 overflow-hidden">
                    <div className="bg-black/40 px-6 py-3 border-b border-gold/5 flex items-center justify-between">
                       <span className={`text-[10px] font-black uppercase tracking-[0.2em] px-2 py-0.5 border ${
                         block.type === 'Warmup' ? 'border-blue-500/50 text-blue-400' :
                         block.type === 'Strength' ? 'border-primary/50 text-primary' :
                         block.type === 'Conditioning' ? 'border-gold/50 text-gold' :
                         'border-zinc-500/50 text-zinc-400'
                       }`}>
                         {block.type}
                       </span>
                       <span className="text-gold/20 text-[10px] font-black uppercase">Block {idx + 1}</span>
                    </div>
                    <div className="p-8">
                       <h4 className="text-2xl font-black text-white uppercase tracking-tight mb-4">{block.name}</h4>
                       <p className="text-gold/60 text-lg leading-relaxed whitespace-pre-wrap font-medium">
                         {block.details}
                       </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-coach-gray border border-gold/10 p-10">
                <p className="text-gold/70 text-lg leading-relaxed font-medium">
                  {session.description || "Our group coaching sessions prioritize high-intensity compound movements and structural performance. Expect technical scrutiny and progressive loading."}
                </p>
                <div className="mt-8 flex items-center gap-6">
                   <div className="coach-tag">Intensity: Advanced</div>
                   <div className="coach-tag">Equipment: Required</div>
                </div>
              </div>
            )}
          </section>
        </div>

        <aside className="space-y-8 h-fit">
          {isBooked && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-primary/5 border border-primary p-8 space-y-4"
            >
              <div className="flex items-center gap-3 text-primary mb-2">
                <CheckCircle size={20} />
                <p className="text-xs font-black uppercase tracking-widest leading-none">Booking Confirmed</p>
              </div>
              <p className="text-gold/60 text-[11px] font-medium leading-relaxed uppercase">
                You are registered for this session. Your performance data will be compiled post-training.
              </p>
              <button
                onClick={handleCancelBooking}
                disabled={cancelling}
                className="w-full btn-primary bg-primary/20 hover:bg-primary text-primary hover:text-white border-primary py-3 flex items-center justify-center gap-2 group"
              >
                <XCircle size={16} className="group-hover:rotate-90 transition-transform duration-300" />
                <span>{cancelling ? 'Processing...' : 'Cancel Booking'}</span>
              </button>
            </motion.div>
          )}

          <section>
            <p className="section-label">Attendee List</p>
            <div className="bg-coach-gray border border-gold/10 p-10">
              <div className="flex items-center justify-between mb-8 border-b border-gold/10 pb-4">
                <p className="stat-value">{attendees.length}</p>
                <div className="text-right">
                   <p className="text-[10px] font-black uppercase text-gold/40 tracking-widest leading-none">Limit</p>
                   <p className="text-white font-black text-lg">{session.capacity}</p>
                </div>
              </div>

              <div className="space-y-4">
                {attendees.map(attendee => (
                  <div key={attendee.id} className="flex items-center gap-4 group">
                    <div className="w-8 h-8 rounded-full bg-gold text-black flex items-center justify-center font-black text-[10px]">
                      {attendee.userName.substring(0, 2).toUpperCase()}
                    </div>
                    <span className="text-gold/80 font-bold uppercase text-sm tracking-tight group-hover:text-white transition-colors">
                      {attendee.userName} {attendee.userId === profile?.uid ? <span className="bg-primary/20 text-primary px-1.5 py-0.5 ml-2 font-black text-[9px] border border-primary/30">YOU</span> : ''}
                    </span>
                  </div>
                ))}
                {attendees.length === 0 && (
                  <p className="text-gold/20 text-[11px] font-black uppercase tracking-[0.2em] text-center py-8 border border-dashed border-gold/10">No bookings yet</p>
                )}
              </div>
            </div>
          </section>

          <section className="bg-primary/5 p-8 border border-primary/20 text-center">
             <p className="text-[10px] font-black uppercase text-primary tracking-[0.3em] mb-2">Member Notice</p>
             <p className="text-gold/50 text-[11px] font-medium leading-relaxed uppercase">Arrive 10 minutes prior for warm-up. No-shows impact team performance.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
