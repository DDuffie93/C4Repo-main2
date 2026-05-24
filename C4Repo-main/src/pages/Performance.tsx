import React, { useState, useEffect } from 'react';
import { collection, addDoc, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuth } from '../context/AuthContext';
import { motion, AnimatePresence } from 'motion/react';
import { TrendingUp, TrendingDown, Minus, Weight, Activity, Plus, Info } from 'lucide-react';
import { format, parseISO, subDays } from 'date-fns';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

interface Metric {
  id: string;
  value: number;
  type: string;
  timestamp: string;
}

interface PerformanceEntry {
  id: string;
  exerciseName: string;
  value: number;
  unit: string;
  timestamp: string;
}

const EXERCISES = [
  'Back Squat',
  'Bench Press',
  'Deadlift',
  'Overhead Press',
  'Cleanup & Jerk',
  'Snatch',
  'Front Squat'
];

export default function Performance() {
  const { user, profile } = useAuth();
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [performances, setPerformances] = useState<PerformanceEntry[]>([]);
  const [weightValue, setWeightValue] = useState('');
  const [selectedExercise, setSelectedExercise] = useState(EXERCISES[0]);
  const [performanceValue, setPerformanceValue] = useState('');
  const [activeTab, setActiveTab] = useState<'weight' | 'performance'>('weight');

  useEffect(() => {
    if (!user) return;

    const metricsQuery = query(
      collection(db, 'users', user.uid, 'metrics'),
      orderBy('timestamp', 'asc')
    );
    const unsubMetrics = onSnapshot(metricsQuery, (snap) => {
      setMetrics(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Metric)));
    });

    const perfQuery = query(
      collection(db, 'users', user.uid, 'performance'),
      orderBy('timestamp', 'asc')
    );
    const unsubPerf = onSnapshot(perfQuery, (snap) => {
      setPerformances(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as PerformanceEntry)));
    });

    return () => { unsubMetrics(); unsubPerf(); };
  }, [user]);

  const handleLogWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !weightValue) return;
    try {
      await addDoc(collection(db, 'users', user.uid, 'metrics'), {
        value: Number(weightValue),
        type: 'weight',
        timestamp: new Date().toISOString()
      });
      setWeightValue('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleLogPerformance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !performanceValue) return;
    try {
      await addDoc(collection(db, 'users', user.uid, 'performance'), {
        exerciseId: selectedExercise.toLowerCase().replace(/\s+/g, '-'),
        exerciseName: selectedExercise,
        value: Number(performanceValue),
        unit: 'kg',
        timestamp: new Date().toISOString()
      });
      setPerformanceValue('');
    } catch (err) {
      console.error(err);
    }
  };

  const getTrend = (data: (Metric | PerformanceEntry)[]) => {
    if (data.length < 2) return 'neutral';
    const last = data[data.length - 1].value;
    const prev = data[data.length - 2].value;
    if (last > prev) return 'up';
    if (last < prev) return 'down';
    return 'neutral';
  };

  const weightTrend = getTrend(metrics);
  const exerciseData = performances.filter(p => p.exerciseName === selectedExercise);
  const perfTrend = getTrend(exerciseData);

  const chartData = metrics.map(m => ({
    date: format(parseISO(m.timestamp), 'MMM dd'),
    value: m.value
  }));

  const perfChartData = exerciseData.map(p => ({
    date: format(parseISO(p.timestamp), 'MMM dd'),
    value: p.value
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-6 py-6 md:py-10 space-y-12 md:space-y-16">
      <header className="border-b border-gold/10 pb-10">
        <p className="section-label">Performance Dashboard</p>
        <h1 className="text-4xl md:text-8xl font-black text-white leading-none tracking-tighter uppercase">UNIT <span className="text-primary italic">PROGRESS</span></h1>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_350px] gap-16">
        <div className="space-y-12">
          {/* Main Visualizer */}
          <section className="bg-coach-gray border border-gold/10 p-8">
            <div className="flex items-center justify-between mb-8 border-b border-gold/5 pb-4">
               <div className="flex gap-4">
                 <button 
                  onClick={() => setActiveTab('weight')}
                  className={`text-sm font-black uppercase tracking-widest pb-2 border-b-2 transition-all ${activeTab === 'weight' ? 'text-primary border-primary' : 'text-gold/20 border-transparent hover:text-gold/40'}`}
                 >
                   Body Weight
                 </button>
                 <button 
                  onClick={() => setActiveTab('performance')}
                  className={`text-sm font-black uppercase tracking-widest pb-2 border-b-2 transition-all ${activeTab === 'performance' ? 'text-primary border-primary' : 'text-gold/20 border-transparent hover:text-gold/40'}`}
                 >
                   Lift Performance
                 </button>
               </div>
               <div className="flex items-center gap-2">
                 <div className={`w-3 h-3 rounded-full ${
                   (activeTab === 'weight' ? weightTrend : perfTrend) === 'up' ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.5)]' :
                   (activeTab === 'weight' ? weightTrend : perfTrend) === 'down' ? 'bg-primary shadow-[0_0_10px_rgba(198,40,40,0.5)]' :
                   'bg-gold shadow-[0_0_10px_rgba(245,215,161,0.5)]'
                 }`} />
                 <span className="text-[10px] font-black uppercase text-gold/40 tracking-widest">Trend Indicator</span>
               </div>
            </div>

            <div className="h-[400px] w-full">
               <ResponsiveContainer width="100%" height="100%">
                 {activeTab === 'weight' ? (
                   <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#C62828" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#C62828" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1A1A1A" vertical={false} />
                    <XAxis 
                      dataKey="date" 
                      stroke="#F5D7A140" 
                      fontSize={10} 
                      tickLine={false} 
                      axisLine={false}
                      tick={{fontWeight: 900, textTransform: 'uppercase'}}
                    />
                    <YAxis 
                      stroke="#F5D7A140" 
                      fontSize={10} 
                      tickLine={false} 
                      axisLine={false}
                      tick={{fontWeight: 900}}
                    />
                    <Tooltip 
                      contentStyle={{backgroundColor: '#1A1A1A', border: '1px solid #F5D7A120', borderRadius: 0}}
                      itemStyle={{color: '#C62828', fontWeight: 900, textTransform: 'uppercase', fontSize: '10px'}}
                      labelStyle={{color: '#F5D7A1', fontWeight: 900, fontSize: '10px'}}
                    />
                    <Area type="monotone" dataKey="value" stroke="#C62828" strokeWidth={3} fillOpacity={1} fill="url(#colorVal)" />
                  </AreaChart>
                 ) : (
                   <AreaChart data={perfChartData}>
                    <defs>
                      <linearGradient id="colorPerf" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#F5D7A1" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#F5D7A1" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1A1A1A" vertical={false} />
                    <XAxis 
                      dataKey="date" 
                      stroke="#F5D7A140" 
                      fontSize={10} 
                      tickLine={false} 
                      axisLine={false}
                      tick={{fontWeight: 900, textTransform: 'uppercase'}}
                    />
                    <YAxis 
                      stroke="#F5D7A140" 
                      fontSize={10} 
                      tickLine={false} 
                      axisLine={false}
                      tick={{fontWeight: 900}}
                    />
                    <Tooltip 
                      contentStyle={{backgroundColor: '#1A1A1A', border: '1px solid #F5D7A120', borderRadius: 0}}
                      itemStyle={{color: '#F5D7A1', fontWeight: 900, textTransform: 'uppercase', fontSize: '10px'}}
                      labelStyle={{color: '#C62828', fontWeight: 900, fontSize: '10px'}}
                    />
                    <Area type="monotone" dataKey="value" stroke="#F5D7A1" strokeWidth={3} fillOpacity={1} fill="url(#colorPerf)" />
                  </AreaChart>
                 )}
               </ResponsiveContainer>
            </div>
            
            {activeTab === 'performance' && (
              <div className="mt-8 flex flex-wrap gap-4">
                {EXERCISES.map(ex => (
                  <button 
                    key={ex}
                    onClick={() => setSelectedExercise(ex)}
                    className={`px-4 py-2 text-[10px] font-black uppercase tracking-widest border transition-all ${selectedExercise === ex ? 'bg-primary text-white border-primary' : 'border-gold/10 text-gold/40 hover:border-gold/30 hover:text-gold/60'}`}
                  >
                    {ex}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Records Table */}
          <section className="space-y-6">
            <p className="section-label">Institutional Records</p>
            <div className="overflow-x-auto">
              <table className="w-full text-left bg-coach-gray border border-gold/10">
                <thead className="bg-black/50 border-b border-gold/10">
                  <tr>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-gold/40">Timestamp</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-gold/40">Exercise/Type</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-gold/40">Value</th>
                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-gold/40">Shift</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gold/5">
                  {(activeTab === 'weight' ? [...metrics].reverse() : [...exerciseData].reverse()).slice(0, 10).map((item, idx, arr) => {
                    const prevValue = arr[idx + 1]?.value;
                    const diff = prevValue ? item.value - prevValue : 0;
                    return (
                      <tr key={item.id} className="hover:bg-black/20 transition-colors">
                        <td className="px-6 py-4 text-xs font-bold text-gold/60 uppercase">{format(parseISO(item.timestamp), 'dd MMM yyyy')}</td>
                        <td className="px-6 py-4 text-xs font-black text-white uppercase tracking-tight">{(item as any).exerciseName || 'Body Weight'}</td>
                        <td className="px-6 py-4 text-sm font-black text-white italic">{item.value} {(item as any).unit || 'kg'}</td>
                        <td className="px-6 py-4">
                          {diff !== 0 ? (
                            <div className={`flex items-center gap-1 text-[10px] font-black uppercase tracking-widest ${diff > 0 ? 'text-green-500' : 'text-primary'}`}>
                              {diff > 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                              {Math.abs(diff).toFixed(1)}
                            </div>
                          ) : (
                            <div className="text-gold/20 flex items-center gap-1 text-[10px] font-black uppercase tracking-widest">
                              <Minus size={12} /> 0.0
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {(activeTab === 'weight' ? metrics : exerciseData).length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-6 py-12 text-center text-gold/20 text-[10px] font-black uppercase tracking-widest">No data currently compiled</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Sidebar Controls */}
        <aside className="space-y-8">
          <section className="bg-coach-gray p-8 border border-gold/10 space-y-6">
            <div className="flex items-center gap-3 border-b border-gold/5 pb-4">
              <Weight className="text-primary" size={20} />
              <p className="text-sm font-black uppercase tracking-widest text-white">Log Unit Mass</p>
            </div>
            <form onSubmit={handleLogWeight} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase text-gold/40 mb-1 block">Value (kg)</label>
                <input 
                  type="number" 
                  step="0.1"
                  value={weightValue}
                  onChange={e => setWeightValue(e.target.value)}
                  placeholder="85.5"
                  className="w-full bg-black border border-gold/10 px-4 py-3 text-white focus:outline-none focus:border-primary text-sm font-bold"
                  required
                />
              </div>
              <button type="submit" className="w-full btn-primary py-3 flex items-center justify-center gap-2">
                <Plus size={16} />
                <span>Log Weight</span>
              </button>
            </form>
          </section>

          <section className="bg-coach-gray p-8 border border-gold/10 space-y-6">
            <div className="flex items-center gap-3 border-b border-gold/5 pb-4">
              <Activity className="text-gold" size={20} />
              <p className="text-sm font-black uppercase tracking-widest text-white">Log Performance</p>
            </div>
            <form onSubmit={handleLogPerformance} className="space-y-4">
              <div>
                <label className="text-[10px] font-black uppercase text-gold/40 mb-1 block">Exercise</label>
                <select 
                  value={selectedExercise}
                  onChange={e => setSelectedExercise(e.target.value)}
                  className="w-full bg-black border border-gold/10 px-4 py-3 text-white focus:outline-none focus:border-primary text-xs font-bold uppercase"
                >
                  {EXERCISES.map(ex => <option key={ex}>{ex}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-black uppercase text-gold/40 mb-1 block">Load (kg)</label>
                <input 
                  type="number" 
                  step="0.5"
                  value={performanceValue}
                  onChange={e => setPerformanceValue(e.target.value)}
                  placeholder="100"
                  className="w-full bg-black border border-gold/10 px-4 py-3 text-white focus:outline-none focus:border-primary text-sm font-bold"
                  required
                />
              </div>
              <button type="submit" className="w-full btn-secondary py-3 flex items-center justify-center gap-2">
                <Plus size={16} />
                <span>Log Performance</span>
              </button>
            </form>
          </section>

          <section className="bg-primary/5 p-8 border border-primary/20 text-center">
             <div className="flex justify-center mb-4 text-primary">
               <Info size={48} strokeWidth={1} />
             </div>
             <p className="text-[10px] font-black uppercase text-primary tracking-[0.3em] mb-2">Technical Guidance</p>
             <p className="text-gold/50 text-[11px] font-medium leading-relaxed uppercase">Consistency over intensity. Accurate data promotes effective structural loading. Always prioritize movement quality.</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
