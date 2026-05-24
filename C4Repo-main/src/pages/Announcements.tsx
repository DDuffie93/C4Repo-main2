import { useState, useEffect } from 'react';
import { collection, query, onSnapshot, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { motion } from 'motion/react';
import { Megaphone, Calendar } from 'lucide-react';
import { format, parseISO } from 'date-fns';

interface Announcement {
  id: string;
  title: string;
  body: string;
  date: string;
}

export default function Announcements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, 'announcements'), orderBy('date', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setAnnouncements(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Announcement)));
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) return <div className="text-gold text-center py-20 font-black uppercase tracking-widest">Loading news feed...</div>;

  return (
    <div className="max-w-4xl mx-auto px-6 py-10 space-y-12">
      <header className="border-b border-gold/10 pb-8">
        <p className="section-label">Coach Updates</p>
        <h1 className="text-6xl md:text-8xl font-black text-white leading-none tracking-tighter uppercase">THE <span className="text-primary italic">FEED</span></h1>
      </header>

      <div className="space-y-10">
        {announcements.map((ann, index) => (
          <motion.div 
            key={ann.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-coach-gray p-10 border-l-4 border-primary"
          >
            <div className="flex items-center gap-3 text-gold/40 mb-6 text-[10px] font-black uppercase tracking-[0.2em]">
              <Calendar size={14} className="text-primary" />
              <span>{format(parseISO(ann.date), 'PPPP')}</span>
            </div>
            
            <h2 className="text-4xl font-black text-white mb-6 uppercase leading-tight tracking-tighter">
              {ann.title}
            </h2>
            
            <div className="text-gold/60 text-lg leading-relaxed whitespace-pre-wrap font-medium">
              {ann.body}
            </div>
            
            <div className="mt-8 flex items-center gap-4">
               <div className="coach-tag">Official Update</div>
               <div className="h-[1px] flex-1 bg-gold/5"></div>
            </div>
          </motion.div>
        ))}

        {announcements.length === 0 && (
          <div className="text-center py-20 bg-coach-gray border border-dashed border-gold/10">
             <Megaphone size={48} className="mx-auto text-gold/10 mb-4" />
             <p className="text-gold/20 font-black uppercase tracking-[0.3em]">No updates at this time</p>
          </div>
        )}
      </div>
    </div>
  );
}
