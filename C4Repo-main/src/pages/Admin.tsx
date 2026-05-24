import React, { useState, useEffect } from 'react';
import { collection, addDoc, onSnapshot, query, orderBy, deleteDoc, doc, updateDoc, where, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Trash2, Calendar as CalendarIcon, Megaphone, Send, Users, ChevronDown, ChevronUp, GripVertical, Info, XCircle } from 'lucide-react';
import { format, parseISO, subDays } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

interface WorkoutBlock {
  name: string;
  type: 'Warmup' | 'Strength' | 'Conditioning' | 'Cooldown';
  details: string;
}

export default function Admin() {
  const { user, isAdmin } = useAuth();
  const [sessions, setSessions] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [coachRequests, setCoachRequests] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  
  const [newSession, setNewSession] = useState({
    title: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    time: '18:00',
    capacity: 10,
    description: ''
  });

  const [program, setProgram] = useState<WorkoutBlock[]>([]);
  const [currentBlock, setCurrentBlock] = useState<WorkoutBlock>({
    name: '',
    type: 'Strength',
    details: ''
  });

  const [newAnnouncement, setNewAnnouncement] = useState({
    title: '',
    body: ''
  });

  const [isSeeding, setIsSeeding] = useState(false);
  const [activeTab, setActiveTab] = useState<'schedule' | 'comms' | 'athletes'>('athletes');
  const [allAthletes, setAllAthletes] = useState<any[]>([]);
  const [selectedAthlete, setSelectedAthlete] = useState<any>(null);
  const [athleteMetrics, setAthleteMetrics] = useState<any[]>([]);
  const [athletePerf, setAthletePerf] = useState<any[]>([]);

  useEffect(() => {
    if (!isAdmin) return;

    const sQuery = query(collection(db, 'sessions'), orderBy('date', 'desc'));
    const aQuery = query(collection(db, 'announcements'), orderBy('date', 'desc'));
    const rQuery = query(collection(db, 'users'), where('role', '==', 'client'), where('requestedRole', '==', 'coach'));

    const unsubS = onSnapshot(sQuery, (snap) => {
      setSessions(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsubA = onSnapshot(aQuery, (snap) => {
      setAnnouncements(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const unsubR = onSnapshot(rQuery, (snap) => {
      setCoachRequests(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const nQuery = query(collection(db, 'notifications'), orderBy('timestamp', 'desc'), limit(20));
    const unsubN = onSnapshot(nQuery, (snap) => {
      setNotifications(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const uQuery = query(collection(db, 'users'), where('role', '==', 'client'));
    const unsubU = onSnapshot(uQuery, (snap) => {
      setAllAthletes(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => { unsubS(); unsubA(); unsubR(); unsubN(); unsubU(); };
  }, [isAdmin]);

  useEffect(() => {
    if (!selectedAthlete) {
      setAthleteMetrics([]);
      setAthletePerf([]);
      return;
    }

    const mQuery = query(collection(db, 'users', selectedAthlete.id, 'metrics'), orderBy('timestamp', 'asc'));
    const unsubM = onSnapshot(mQuery, (snap) => {
      setAthleteMetrics(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    const pQuery = query(collection(db, 'users', selectedAthlete.id, 'performance'), orderBy('timestamp', 'asc'));
    const unsubP = onSnapshot(pQuery, (snap) => {
      setAthletePerf(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => { unsubM(); unsubP(); };
  }, [selectedAthlete]);

  const addBlockToProgram = () => {
    if (!currentBlock.name) return;
    setProgram([...program, currentBlock]);
    setCurrentBlock({ name: '', type: 'Strength', details: '' });
  };

  const removeBlockFromProgram = (index: number) => {
    setProgram(program.filter((_, i) => i !== index));
  };

  const approveCoach = async (userId: string) => {
    try {
      await updateDoc(doc(db, 'users', userId), {
        role: 'coach'
      });
    } catch (err) {
      console.error(err);
    }
  };

  const seedDemoData = async () => {
    if (!isAdmin || isSeeding) return;
    
    setIsSeeding(true);
    try {
      // 1. Add Sessions
      const sessionsData = [
        {
          title: "Morning Strength & Power",
          date: format(new Date(), 'yyyy-MM-dd'),
          time: "06:30",
          capacity: 12,
          attendeeCount: 0,
          description: "Focus on compound movements and explosive power output.",
          coachId: user?.uid,
          program: [
            { name: "Dynamic Warmup", type: "Warmup", details: "Prowler pushes and thoracic rotation." },
            { name: "Back Squat", type: "Strength", details: "5x5 @ 80% 1RM" },
            { name: "Power Cleans", type: "Strength", details: "3x3 heavy singles" }
          ]
        },
        {
          title: "Endurance Conditioning",
          date: format(subDays(new Date(), -1), 'yyyy-MM-dd'),
          time: "18:00",
          capacity: 15,
          attendeeCount: 0,
          description: "Metabolic conditioning to build aerobic capacity and mental toughness.",
          coachId: user?.uid,
          program: [
            { name: "Intervals", type: "Conditioning", details: "400m repeat x 10" },
            { name: "Active Recovery", type: "Cooldown", details: "Band-distracted stretching" }
          ]
        },
        {
          title: "Olympic Lifting Technique",
          date: format(subDays(new Date(), -2), 'yyyy-MM-dd'),
          time: "17:30",
          capacity: 8,
          attendeeCount: 0,
          description: "Technical drilling for Snatch and Clean & Jerk.",
          coachId: user?.uid,
          program: [
            { name: "Snatch Balance", type: "Strength", details: "Focus on speed under bar" },
            { name: "Full Snatch", type: "Strength", details: "8x2 @ 70%" }
          ]
        }
      ];

      for (const s of sessionsData) {
        await addDoc(collection(db, 'sessions'), s);
      }

      // 2. Add Announcements
      const announcementsData = [
        {
          title: "New Rogue Equipment Arrival",
          body: "The new custom GHD machines and additional bumper plates have cleared customs. Expect them in the facility by Wednesday.",
          date: new Date().toISOString(),
          coachId: user?.uid
        },
        {
          title: "Summer Performance Camp",
          body: "Registration for the 8-week summer block is now open. Spots are limited to 20 athletes per slot.",
          date: subDays(new Date(), 2).toISOString(),
          coachId: user?.uid
        }
      ];

      for (const a of announcementsData) {
        await addDoc(collection(db, 'announcements'), a);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSeeding(false);
    }
  };

  const handleAddSession = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'sessions'), {
        ...newSession,
        capacity: Number(newSession.capacity),
        attendeeCount: 0,
        coachId: user?.uid,
        program: program
      });
      setNewSession({ title: '', date: format(new Date(), 'yyyy-MM-dd'), time: '18:00', capacity: 10, description: '' });
      setProgram([]);
    } catch (err) {
      console.error(err);
    }
  };

  const handleAddAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addDoc(collection(db, 'announcements'), {
        ...newAnnouncement,
        date: new Date().toISOString(),
        coachId: user?.uid
      });
      setNewAnnouncement({ title: '', body: '' });
    } catch (err) {
      console.error(err);
    }
  };

  const deleteSession = async (id: string) => {
    if (confirm('Permanently delete this session?')) {
      await deleteDoc(doc(db, 'sessions', id));
    }
  };

  const deleteAnnouncement = async (id: string) => {
    await deleteDoc(doc(db, 'announcements', id));
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-10 space-y-12 md:space-y-16">
      <header className="border-b border-gold/10 pb-10 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
        <div>
          <p className="section-label">Institutional Management</p>
          <h1 className="text-4xl md:text-8xl font-black text-white leading-none tracking-tighter uppercase">COACH <span className="text-primary italic">COMMAND</span></h1>
        </div>
        <button 
          onClick={seedDemoData}
          disabled={isSeeding}
          className={`btn-secondary border-primary/20 text-primary hover:bg-primary/10 hover:text-primary py-2 px-4 text-[10px] sm:self-end ${isSeeding ? 'opacity-50 cursor-not-allowed' : ''}`}
        >
          {isSeeding ? 'Deploying...' : 'Seed Demo Data'}
        </button>
      </header>

      {/* Tabs */}
      <div className="flex gap-8 border-b border-gold/5 pb-4">
        <button 
          onClick={() => setActiveTab('schedule')}
          className={`text-sm font-black uppercase tracking-widest pb-4 border-b-2 transition-all ${activeTab === 'schedule' ? 'text-primary border-primary' : 'text-gold/20 border-transparent hover:text-gold/40'}`}
        >
          Schedule Builder
        </button>
        <button 
          onClick={() => setActiveTab('athletes')}
          className={`text-sm font-black uppercase tracking-widest pb-4 border-b-2 transition-all ${activeTab === 'athletes' ? 'text-primary border-primary' : 'text-gold/20 border-transparent hover:text-gold/40'}`}
        >
          Athletes
        </button>
        <button 
          onClick={() => setActiveTab('comms')}
          className={`text-sm font-black uppercase tracking-widest pb-4 border-b-2 transition-all ${activeTab === 'comms' ? 'text-primary border-primary' : 'text-gold/20 border-transparent hover:text-gold/40'}`}
        >
          Communications
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-16">
        <div className="space-y-12">
          <AnimatePresence mode="wait">
            {activeTab === 'schedule' ? (
              <motion.div 
                key="schedule"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-12"
              >
                {/* Sessions Management */}
                <section className="space-y-10">
                  <div className="flex items-center gap-3">
                    <CalendarIcon className="text-primary" size={24} />
                    <h2 className="text-3xl font-black text-white uppercase tracking-tighter">Schedule Builder</h2>
                  </div>

                  <form onSubmit={handleAddSession} className="bg-coach-gray p-8 border border-gold/10 space-y-8">
                    <div className="space-y-6">
                      <p className="section-label">Session Basics</p>
                      <div>
                        <label className="section-label block mb-2">Internal Title</label>
                        <input 
                          type="text" 
                          value={newSession.title}
                          onChange={e => setNewSession({...newSession, title: e.target.value})}
                          className="w-full bg-black border border-gold/10 px-4 py-3 text-white focus:outline-none focus:border-primary text-sm font-bold uppercase tracking-widest"
                          placeholder="High Intensity Power"
                          required
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-6">
                        <div>
                          <label className="section-label block mb-2">Target Date</label>
                          <input 
                            type="date" 
                            value={newSession.date}
                            onChange={e => setNewSession({...newSession, date: e.target.value})}
                            className="w-full bg-black border border-gold/10 px-4 py-3 text-white focus:outline-none focus:border-primary text-sm"
                            required
                          />
                        </div>
                        <div>
                          <label className="section-label block mb-2">Launch Time</label>
                          <input 
                            type="time" 
                            value={newSession.time}
                            onChange={e => setNewSession({...newSession, time: e.target.value})}
                            className="w-full bg-black border border-gold/10 px-4 py-3 text-white focus:outline-none focus:border-primary text-sm"
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label className="section-label block mb-2">Unit Capacity</label>
                        <input 
                          type="number" 
                          value={newSession.capacity}
                          onChange={e => setNewSession({...newSession, capacity: Number(e.target.value)})}
                          className="w-full bg-black border border-gold/10 px-4 py-3 text-white focus:outline-none focus:border-primary text-sm"
                          required
                        />
                      </div>
                      <div>
                        <label className="section-label block mb-2">Session Overview</label>
                        <textarea 
                          value={newSession.description}
                          onChange={e => setNewSession({...newSession, description: e.target.value})}
                          className="w-full bg-black border border-gold/10 px-4 py-3 text-white focus:outline-none focus:border-primary text-sm min-h-[80px]"
                          placeholder="General goals for this session..."
                        />
                      </div>
                    </div>

                    <div className="space-y-6 pt-6 border-t border-gold/5">
                      <p className="section-label">Program Builder</p>
                      
                      <div className="space-y-4">
                        <AnimatePresence>
                          {program.map((block, idx) => (
                            <motion.div 
                              key={idx}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: 10 }}
                              className="bg-black border border-gold/10 p-4 flex items-center justify-between group"
                            >
                              <div className="flex items-center gap-4">
                                <div className="w-1 bg-primary h-8" />
                                <div>
                                  <p className="text-[10px] font-black uppercase text-primary mb-0.5">{block.type}</p>
                                  <p className="text-sm font-bold text-white uppercase tracking-tight">{block.name}</p>
                                </div>
                              </div>
                              <button 
                                type="button" 
                                onClick={() => removeBlockFromProgram(idx)}
                                className="text-gold/20 hover:text-primary transition-colors"
                              >
                                <Trash2 size={16} />
                              </button>
                            </motion.div>
                          ))}
                        </AnimatePresence>

                        <div className="bg-primary/5 border border-primary/20 p-6 space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <label className="text-[10px] uppercase font-black text-gold/40 mb-1 block">Block Type</label>
                              <select 
                                value={currentBlock.type}
                                onChange={e => setCurrentBlock({...currentBlock, type: e.target.value as any})}
                                className="w-full bg-black border border-gold/10 px-3 py-2 text-white focus:outline-none focus:border-primary text-xs font-bold uppercase"
                              >
                                <option>Warmup</option>
                                <option>Strength</option>
                                <option>Conditioning</option>
                                <option>Cooldown</option>
                              </select>
                            </div>
                            <div>
                              <label className="text-[10px] uppercase font-black text-gold/40 mb-1 block">Exercise/Name</label>
                              <input 
                                type="text" 
                                value={currentBlock.name}
                                onChange={e => setCurrentBlock({...currentBlock, name: e.target.value})}
                                className="w-full bg-black border border-gold/10 px-3 py-2 text-white focus:outline-none focus:border-primary text-xs uppercase"
                                placeholder="e.g. Back Squat"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="text-[10px] uppercase font-black text-gold/40 mb-1 block">Details (Sets/Reps/Prescription)</label>
                            <textarea 
                              value={currentBlock.details}
                              onChange={e => setCurrentBlock({...currentBlock, details: e.target.value})}
                              className="w-full bg-black border border-gold/10 px-3 py-2 text-white focus:outline-none focus:border-primary text-xs min-h-[60px]"
                              placeholder="e.g. 5x5 @ 80% 1RM. Rest 3 mins."
                            />
                          </div>
                          <button 
                            type="button" 
                            onClick={addBlockToProgram}
                            className="w-full py-2 bg-primary/20 text-primary border border-primary/40 text-[10px] uppercase font-black tracking-widest hover:bg-primary/30 transition-all"
                          >
                            Add Block to Program
                          </button>
                        </div>
                      </div>
                    </div>

                    <button type="submit" className="w-full btn-primary flex items-center justify-center gap-3 py-4 text-sm font-black tracking-[0.1em]">
                      <Plus size={20} />
                      <span>Finalize & Deploy Session</span>
                    </button>
                  </form>

                  <div className="space-y-6">
                    <p className="section-label">Active Deployments</p>
                    {sessions.map(session => (
                      <div key={session.id} className="bg-coach-gray border-l-2 border-primary p-6 flex justify-between items-center group">
                        <div>
                          <p className="text-primary text-xs font-black uppercase tracking-widest mb-1">{session.time}</p>
                          <h4 className="text-xl font-black text-white group-hover:text-gold transition-colors uppercase tracking-tight">{session.title}</h4>
                          <div className="flex items-center gap-4 mt-2">
                              <span className="text-gold/40 text-[10px] font-black uppercase tracking-widest flex items-center gap-1">
                                <Users size={12} /> {session.attendeeCount} / {session.capacity} Units
                              </span>
                              <span className="text-gold/40 text-[10px] font-black uppercase tracking-widest">
                                {format(new Date(session.date), 'dd MMM')}
                              </span>
                              {session.program?.length > 0 && (
                                <span className="text-primary/60 text-[10px] font-black uppercase tracking-widest border border-primary/20 px-1">
                                  {session.program.length} Blocks
                                </span>
                              )}
                          </div>
                        </div>
                        <button onClick={() => deleteSession(session.id)} className="text-gold/20 hover:text-primary transition-colors p-2">
                          <Trash2 size={20} />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              </motion.div>
            ) : activeTab === 'athletes' ? (
              <motion.div 
                key="athletes"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-12"
              >
                <section className="space-y-10">
                  <div className="flex items-center gap-3">
                    <Users className="text-primary" size={24} />
                    <h2 className="text-3xl font-black text-white uppercase tracking-tighter">Athlete Personnel</h2>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <p className="section-label">Active Roster</p>
                      <div className="bg-coach-gray border border-gold/10 divide-y divide-gold/5 max-h-[600px] overflow-y-auto">
                        {allAthletes.map(athlete => (
                          <button 
                            key={athlete.id}
                            onClick={() => setSelectedAthlete(athlete)}
                            className={`w-full text-left p-6 hover:bg-white/5 transition-all flex items-center justify-between group ${selectedAthlete?.id === athlete.id ? 'bg-primary/10 border-l-4 border-primary' : ''}`}
                          >
                            <div>
                              <p className="text-xl font-black text-white uppercase tracking-tight group-hover:text-gold transition-colors">{athlete.name}</p>
                              <p className="text-gold/40 text-[10px] font-black uppercase tracking-widest mt-1">{athlete.email}</p>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="text-[10px] font-black uppercase text-gold/20 tracking-widest">{athlete.requestedRole === 'coach' ? 'Coach Applicant' : 'Athlete'}</span>
                              <ChevronDown size={16} className={`text-gold/10 group-hover:text-primary transition-transform ${selectedAthlete?.id === athlete.id ? 'rotate-180' : ''}`} />
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-6">
                      <p className="section-label">Progress Report</p>
                      {selectedAthlete ? (
                        <div className="bg-coach-gray border border-gold/10 p-8 space-y-8">
                          <div className="border-b border-gold/10 pb-6">
                            <h3 className="text-2xl font-black text-white uppercase tracking-tight mb-2">{selectedAthlete.name}</h3>
                            <p className="text-gold/40 text-[10px] font-black uppercase tracking-widest">UID: {selectedAthlete.id}</p>
                          </div>

                          <div className="space-y-4">
                            <p className="section-label text-primary">Biometric Data (Weight)</p>
                            <div className="h-[200px] w-full">
                              <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={athleteMetrics.filter(m => m.type === 'weight').map(m => ({ date: format(parseISO(m.timestamp), 'dd/MM'), value: m.value }))}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="#1A1A1A" vertical={false} />
                                  <XAxis dataKey="date" stroke="#F5D7A120" fontSize={8} tick={{fontWeight: 900}} />
                                  <YAxis stroke="#F5D7A120" fontSize={8} domain={['auto', 'auto']} tick={{fontWeight: 900}} />
                                  <Tooltip 
                                    contentStyle={{backgroundColor: '#1A1A1A', border: '1px solid #F5D7A120', borderRadius: 0}}
                                    itemStyle={{color: '#C62828', fontSize: '10px', fontWeight: 900}}
                                  />
                                  <Area type="monotone" dataKey="value" stroke="#C62828" fill="#C62828" fillOpacity={0.1} strokeWidth={2} />
                                </AreaChart>
                              </ResponsiveContainer>
                            </div>
                          </div>

                          <div className="space-y-4 pt-8 border-t border-gold/5">
                            <p className="section-label text-gold">Lift Consistency</p>
                            <div className="h-[200px] w-full">
                              <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={athletePerf.map(p => ({ date: format(parseISO(p.timestamp), 'dd/MM'), value: p.value, name: p.exerciseName }))}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="#1A1A1A" vertical={false} />
                                  <XAxis dataKey="date" stroke="#F5D7A120" fontSize={8} tick={{fontWeight: 900}} />
                                  <YAxis stroke="#F5D7A120" fontSize={8} domain={['auto', 'auto']} tick={{fontWeight: 900}} />
                                  <Tooltip 
                                    contentStyle={{backgroundColor: '#1A1A1A', border: '1px solid #F5D7A120', borderRadius: 0}}
                                    itemStyle={{color: '#F5D7A1', fontSize: '10px', fontWeight: 900}}
                                  />
                                  <Line type="stepAfter" dataKey="value" stroke="#F5D7A1" strokeWidth={2} dot={false} />
                                </LineChart>
                              </ResponsiveContainer>
                            </div>
                          </div>

                          <div className="bg-black/40 p-4 border border-gold/5">
                            <p className="text-[10px] text-gold/30 font-black uppercase tracking-widest leading-relaxed">
                              Real-time synchronization active. Progress metrics are compiled from athlete's individual training logs.
                            </p>
                          </div>

                          <div className="space-y-4 pt-8 border-t border-gold/5">
                            <p className="section-label">Raw Performance Logs</p>
                            <div className="overflow-x-auto">
                              <table className="w-full text-left text-[10px] font-black uppercase tracking-widest">
                                <thead className="text-gold/20 border-b border-gold/5">
                                  <tr>
                                    <th className="pb-2">Date</th>
                                    <th className="pb-2">Event</th>
                                    <th className="pb-2 text-right">Value</th>
                                  </tr>
                                </thead>
                                <tbody className="text-white divide-y divide-gold/5">
                                  {[...athletePerf].reverse().slice(0, 10).map((p, idx) => (
                                    <tr key={idx} className="group hover:bg-white/5 transition-colors">
                                      <td className="py-3 text-gold/40">{format(parseISO(p.timestamp), 'dd MMM yy')}</td>
                                      <td className="py-3">{p.exerciseName}</td>
                                      <td className="py-3 text-right text-primary">{p.value} {p.unit || 'kg'}</td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="bg-coach-gray border border-gold/10 p-12 text-center">
                          <Users className="mx-auto text-gold/10 mb-4" size={48} strokeWidth={1} />
                          <p className="text-[10px] font-black uppercase text-gold/20 tracking-widest">Select an athlete to interrogate data</p>
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              </motion.div>
            ) : (
              <motion.div 
                key="comms"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-12"
              >
                {/* Announcements Management */}
                <section className="space-y-10">
                  <div className="flex items-center gap-3">
                    <Megaphone className="text-primary" size={24} />
                    <h2 className="text-3xl font-black text-white uppercase tracking-tighter">Communications</h2>
                  </div>

                  <form onSubmit={handleAddAnnouncement} className="bg-coach-gray p-8 border border-gold/10 space-y-6">
                    <div>
                      <label className="section-label block mb-2">Subject Line</label>
                      <input 
                        type="text" 
                        value={newAnnouncement.title}
                        onChange={e => setNewAnnouncement({...newAnnouncement, title: e.target.value})}
                        className="w-full bg-black border border-gold/10 px-4 py-3 text-white focus:outline-none focus:border-primary text-sm font-bold uppercase tracking-widest"
                        placeholder="Training Phase Update"
                        required
                      />
                    </div>
                    <div>
                      <label className="section-label block mb-2">Message Intelligence</label>
                      <textarea 
                        value={newAnnouncement.body}
                        onChange={e => setNewAnnouncement({...newAnnouncement, body: e.target.value})}
                        className="w-full bg-black border border-gold/10 px-4 py-3 text-white focus:outline-none focus:border-primary h-32 text-sm leading-relaxed"
                        placeholder="Enter briefing details..."
                        required
                      />
                    </div>
                    <button type="submit" className="w-full btn-secondary flex items-center justify-center gap-3 py-4 group font-black tracking-[0.1em]">
                      <Send size={18} className="group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                      <span>Broadcast News</span>
                    </button>
                  </form>

                  <div className="space-y-6">
                    <p className="section-label">Broadcast History</p>
                    {announcements.map(ann => (
                      <div key={ann.id} className="bg-coach-gray border-l-2 border-gold/20 p-6 flex justify-between items-center group">
                        <div className="flex-1 mr-4">
                          <h4 className="text-lg font-black text-white group-hover:text-gold transition-colors uppercase tracking-tight line-clamp-1">{ann.title}</h4>
                          <p className="text-gold/40 text-[10px] font-black uppercase tracking-widest mt-1">{format(new Date(ann.date), 'PPPP')}</p>
                          <p className="text-gold/60 text-xs mt-3 line-clamp-2 leading-relaxed">{ann.body}</p>
                        </div>
                        <button onClick={() => deleteAnnouncement(ann.id)} className="text-gold/20 hover:text-primary transition-colors p-2 flex-shrink-0">
                          <Trash2 size={20} />
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Sidebar */}
        <aside className="space-y-12">
          {notifications.length > 0 && (
            <section className="bg-coach-gray border border-gold/10 overflow-hidden">
              <div className="bg-black/40 px-6 py-4 border-b border-gold/10 flex items-center justify-between">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-primary italic">Intelligence Feed</p>
              </div>
              <div className="divide-y divide-gold/5 max-h-[400px] overflow-y-auto">
                {notifications.map(notif => (
                  <div key={notif.id} className="p-4 flex items-center justify-between group hover:bg-white/5 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                      <div>
                        <p className="text-xs font-bold text-white uppercase tracking-tight leading-tight">{notif.message}</p>
                        <p className="text-[9px] text-gold/30 font-black uppercase tracking-widest mt-0.5">{format(parseISO(notif.timestamp), 'HH:mm')} • {notif.type}</p>
                      </div>
                    </div>
                    <button 
                      onClick={async () => await deleteDoc(doc(db, 'notifications', notif.id))}
                      className="text-gold/10 hover:text-primary transition-colors opacity-0 group-hover:opacity-100 p-2"
                    >
                      <XCircle size={14} />
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {coachRequests.length > 0 && (
            <section className="space-y-6">
              <p className="section-label text-primary">Personnel Requests</p>
              <div className="space-y-4">
                {coachRequests.map(req => (
                  <div key={req.id} className="bg-coach-gray p-6 border border-primary/20 flex flex-col gap-4">
                    <div>
                      <h4 className="text-lg font-black text-white uppercase tracking-tight mb-1">{req.name}</h4>
                      <p className="text-gold/40 text-[10px] font-black uppercase tracking-widest">{req.email}</p>
                    </div>
                    <button 
                      onClick={() => approveCoach(req.id)}
                      className="w-full btn-primary py-2 text-[9px] font-black tracking-[0.2em]"
                    >
                      APPROVE
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          <div className="bg-primary/5 p-8 border border-primary/10">
            <h4 className="text-[10px] font-black uppercase text-primary tracking-[0.3em] mb-4">Command Status</h4>
            <div className="space-y-4">
              <StatusRow label="Active Units" value={sessions.length.toString()} />
              <StatusRow label="Personnel" value={coachRequests.length.toString()} />
              <StatusRow label="Threat Feed" value={notifications.length.toString()} />
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

function StatusRow({ label, value }: { label: string, value: string }) {
  return (
    <div className="flex justify-between items-center text-[10px] uppercase font-black tracking-widest">
      <span className="text-gold/40">{label}</span>
      <span className="text-white">{value}</span>
    </div>
  );
}
