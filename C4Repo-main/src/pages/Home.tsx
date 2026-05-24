import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'motion/react';
import { ShieldAlert, ArrowRight } from 'lucide-react';
import { useEffect, useState } from 'react';
import { collection, query, orderBy, limit, onSnapshot, where, collectionGroup } from 'firebase/firestore';
import { db } from '../firebase';
import { format, parseISO } from 'date-fns';

export default function Home() {
  const [latestAnnouncement, setLatestAnnouncement] = useState<any>(null);
  const [sessionCount, setSessionCount] = useState(0);
  const [latestWeight, setLatestWeight] = useState<number | null>(null);
  const [myBookings, setMyBookings] = useState<any[]>([]);
  const { user, profile, isAdmin } = useAuth();

  useEffect(() => {
    const q = query(collection(db, 'announcements'), orderBy('date', 'desc'), limit(1));
    const unsubAn = onSnapshot(q, (snap) => {
      if (!snap.empty) setLatestAnnouncement({ id: snap.docs[0].id, ...snap.docs[0].data() });
    });

    if (user) {
      const wQuery = query(collection(db, 'users', user.uid, 'metrics'), where('type', '==', 'weight'), orderBy('timestamp', 'desc'), limit(1));
      onSnapshot(wQuery, (snap) => {
        if (!snap.empty) setLatestWeight(snap.docs[0].data().value);
      });

      // Find sessions user is booked into
      const bQuery = query(collectionGroup(db, 'bookings'), where('userId', '==', user.uid));
      const unsubBookings = onSnapshot(bQuery, async (snap) => {
        const bookings = snap.docs.map(d => d.data());
        setMyBookings(bookings);
        setSessionCount(bookings.length);
      });

      return () => { unsubAn(); unsubBookings(); };
    }

    return () => unsubAn();
  }, [user]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-12 px-2 md:px-6 py-6 md:py-10 min-h-[calc(100vh-140px)]">
      <div className="space-y-12">
        <section>
          <p className="section-label">Latest Announcement</p>
          {latestAnnouncement ? (
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-coach-gray p-6 md:p-10 border-l-4 border-primary"
            >
              <h2 className="text-3xl md:text-4xl font-black text-white mb-4 leading-none tracking-tighter uppercase">{latestAnnouncement.title}</h2>
              <p className="text-gold/70 text-base md:text-lg leading-relaxed mb-6">
                {latestAnnouncement.body}
              </p>
              <div className="coach-tag">Coach Update</div>
            </motion.div>
          ) : (
            <div className="bg-coach-gray p-6 md:p-10 border-l-4 border-primary text-gold/30 italic">
              No recent updates from the coach.
            </div>
          )}
        </section>

        <section>
          <p className="section-label">Your Dashboard</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <DashboardAction 
              title="Book Session"
              description="Secure your spot in upcoming group classes."
              link="/booking"
            />
            <DashboardAction 
              title="Performance"
              description="Track weight and lift trends with analytics."
              link="/performance"
            />
            <DashboardAction 
              title="Recent News"
              description="Catch up on all training announcements."
              link="/announcements"
            />
          </div>
        </section>

        {myBookings.length > 0 && (
          <section>
            <p className="section-label">Confirmed Bookings</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myBookings.map((booking, idx) => (
                <Link key={idx} to={`/session/${booking.sessionId}`} className="block group">
                  <div className="bg-coach-gray border border-gold/10 p-6 hover:border-primary transition-colors flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-black uppercase text-primary tracking-widest mb-1 italic">Reserved</p>
                      <h4 className="text-xl font-black text-white uppercase tracking-tight group-hover:text-gold transition-colors">{booking.sessionTitle || 'Session Details'}</h4>
                      <p className="text-gold/40 text-[10px] font-black uppercase tracking-widest mt-1">Navigate to coordinate cancellation</p>
                    </div>
                    <ArrowRight size={20} className="text-gold/20 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {isAdmin && (
          <section className="bg-primary/5 border border-primary/20 p-8">
            <div className="flex items-center justify-between gap-6">
              <div>
                <h3 className="text-xl font-black text-primary mb-2">COACH CONTROL PANEL</h3>
                <p className="text-gold/40 text-sm">Manage class schedules and post new updates to your clients.</p>
              </div>
              <Link to="/admin" className="btn-primary flex items-center gap-2 group">
                <span>Enter Panel</span>
                <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
              </Link>
            </div>
          </section>
        )}
      </div>

      <aside className="bg-coach-gray border border-gold/10 p-10 space-y-8 h-fit">
        <div>
          <p className="section-label">Your Profile</p>
          <div className="space-y-8">
            <div className="border-b border-gold/10 pb-6">
              <p className="stat-value">{latestWeight || '--'} <span className="text-sm font-black italic">kg</span></p>
              <p className="text-[11px] uppercase font-black text-gold/40 tracking-widest mt-2">Latest Body Mass</p>
            </div>
            <div className="border-b border-gold/10 pb-6">
              <p className="stat-value">{sessionCount}</p>
              <p className="text-[11px] uppercase font-black text-gold/40 tracking-widest mt-2">Active Bookings</p>
            </div>
          </div>
        </div>

        <div>
          <p className="section-label">System Status</p>
          <div className="coach-tag inline-block mb-4">LIVE: Europe-West2</div>
          <p className="text-[10px] text-gold/30 font-black uppercase tracking-widest">
            Firebase Connected • C4 V2.0
          </p>
        </div>
      </aside>
    </div>
  );
}

function DashboardAction({ title, description, link }: { title: string, description: string, link: string }) {
  return (
    <Link to={link} className="group">
      <div className="card-bold h-full hover:border-gold/30 transition-all duration-300">
        <h3 className="text-2xl font-black text-white mb-2 group-hover:text-primary transition-colors">{title}</h3>
        <p className="text-gold/50 text-sm">{description}</p>
        <div className="mt-6 flex items-center text-primary text-xs font-black uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">
          Open Section <ArrowRight size={14} className="ml-2" />
        </div>
      </div>
    </Link>
  );
}
