
import React, { useMemo } from 'react';
import { BrowserEvent, ResourcePoint, EventType, ViewType } from '../types';
import { Cpu, Globe, Laptop, Smartphone, Monitor, ShieldCheck, Share2, Network } from './Icons';

interface DashboardViewProps {
  events: BrowserEvent[];
  resources: ResourcePoint[];
  onAction?: (view: ViewType) => void;
}

const DashboardView: React.FC<DashboardViewProps> = ({ events, resources, onAction }) => {
  const categories = [
    { id: 'Internet', label: 'Internet', color: 'blue' },
    { id: 'Devices', label: 'My devices', color: 'yellow' },
    { id: 'Local', label: 'Local', color: 'yellow' },
    { id: 'System', label: 'System', color: 'gray' }
  ] as const;

  const stats = useMemo(() => {
    return {
      total: events.length,
      visits: events.filter(e => e.type === EventType.VISIT).length,
      network: events.filter(e => e.type === EventType.NETWORK).length,
      downloads: events.filter(e => e.type === EventType.DOWNLOAD).length,
    };
  }, [events]);

  const timeRange = useMemo(() => {
    if (!events.length) return { min: 0, max: 0 };
    const timestamps = events.map(e => e.timestamp.getTime());
    return { min: Math.min(...timestamps), max: Math.max(...timestamps) };
  }, [events]);

  const getX = (timestamp: Date) => {
    const range = timeRange.max - timeRange.min;
    if (range === 0) return 0;
    return ((timestamp.getTime() - timeRange.min) / range) * 100;
  };

  return (
    <div className="flex flex-col gap-6 w-full h-full pb-10">
      {/* Top Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
         {[
           { label: 'Total Artifacts', value: stats.total, icon: <ShieldCheck className="w-5 h-5 text-emerald-400"/>, color: 'bg-emerald-500/10 border-emerald-500/30' },
           { label: 'Web Sessions', value: stats.visits, icon: <Globe className="w-5 h-5 text-blue-400"/>, color: 'bg-blue-500/10 border-blue-500/30' },
           { label: 'Network Packets', value: stats.network, icon: <Network className="w-5 h-5 text-indigo-400"/>, color: 'bg-indigo-500/10 border-indigo-500/30' },
           { label: 'Data Transfers', value: stats.downloads, icon: <Share2 className="w-5 h-5 text-amber-400"/>, color: 'bg-amber-500/10 border-amber-500/30' },
         ].map((s, i) => (
           <div key={i} className={`p-4 rounded-lg border backdrop-blur-md flex items-center justify-between ${s.color}`}>
              <div>
                <p className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">{s.label}</p>
                <p className="text-2xl font-bold font-mono mt-1">{s.value}</p>
              </div>
              <div className="p-2 bg-black/30 rounded-full">{s.icon}</div>
           </div>
         ))}
      </div>

      <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-320px)] overflow-hidden">
        {/* Left: Forensic Monitor (Resource Usage & Swimlanes) */}
        <div className="flex-grow bg-[#111315] border border-gray-800 rounded-sm overflow-hidden flex flex-col p-5 shadow-2xl">
          <div className="mb-6 space-y-4">
            <div className="flex items-center justify-between">
               <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2">
                 <Cpu className="w-4 h-4 text-amber-500"/> RESOURCE_TELEMETRY
               </h3>
               <div className="flex gap-4 text-[10px] font-mono text-gray-500">
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500"></span> CPU</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500/40"></span> MEM</span>
               </div>
            </div>

            <div className="h-24 bg-black/40 relative overflow-hidden rounded border border-gray-800">
              <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 1000 100">
                <path
                  d={`M 0 100 ${resources.map((r, i) => `L ${(i / (resources.length - 1)) * 1000} ${100 - r.cpu}`).join(' ')} L 1000 100 Z`}
                  fill="rgba(245, 158, 11, 0.15)"
                  stroke="rgba(245, 158, 11, 0.8)"
                  strokeWidth="1"
                />
                <path
                  d={`M 0 100 ${resources.map((r, i) => `L ${(i / (resources.length - 1)) * 1000} ${100 - r.memory}`).join(' ')} L 1000 100 Z`}
                  fill="rgba(245, 158, 11, 0.05)"
                  stroke="rgba(245, 158, 11, 0.3)"
                  strokeWidth="1"
                  strokeDasharray="4 2"
                />
              </svg>
            </div>
          </div>

          <div className="flex-grow overflow-y-auto forensic-scrollbar border border-gray-800 rounded">
            <div className="flex flex-col">
              {categories.map(cat => (
                <div key={cat.id} className="flex border-b border-gray-800/50 hover:bg-white/5 transition-colors">
                  <div className="w-40 bg-black/20 p-2 flex flex-col border-r border-gray-800 shrink-0">
                    <span className="text-[10px] font-bold text-blue-400 uppercase tracking-tighter">{cat.label}</span>
                    <div className="mt-1 opacity-40">
                      {cat.id === 'Internet' && <Globe className="w-3 h-3"/>}
                      {cat.id === 'Devices' && <Monitor className="w-3 h-3"/>}
                      {cat.id === 'Local' && <Laptop className="w-3 h-3"/>}
                      {cat.id === 'System' && <Cpu className="w-3 h-3"/>}
                    </div>
                  </div>
                  <div className="flex-grow relative bg-black/10 min-h-[50px]">
                    {[0, 25, 50, 75, 100].map(p => <div key={p} className="absolute inset-y-0 border-r border-white/5" style={{ left: `${p}%` }} />)}
                    {events.filter(e => e.category === cat.id).map(e => (
                      <div 
                        key={e.id}
                        className="absolute top-1/2 -translate-y-1/2 flex flex-col items-center group/dot z-10"
                        style={{ left: `${getX(e.timestamp)}%` }}
                      >
                        <div className={`w-2 h-2 rounded-full ring-2 ring-black shadow-xl ${
                          cat.color === 'blue' ? 'bg-blue-400' : 'bg-amber-400'
                        } cursor-help group-hover/dot:scale-150 transition-transform`} />
                        
                        <div className="absolute bottom-full mb-2 opacity-0 group-hover/dot:opacity-100 transition-opacity bg-gray-900 p-2 rounded text-[10px] w-40 z-50 pointer-events-none shadow-2xl border border-gray-700">
                          <p className="font-bold text-amber-500 truncate">{e.title}</p>
                          <p className="text-[8px] text-gray-500 mt-1">{e.timestamp.toLocaleTimeString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Actions & Topology Quick Glance */}
        <div className="w-full lg:w-[350px] flex flex-col gap-6 shrink-0">
          <div className="bg-[#111315] border border-gray-800 rounded-sm p-5 shadow-2xl">
            <h3 className="text-[11px] font-bold text-gray-500 uppercase tracking-[0.2em] mb-4">Quick Analysis Actions</h3>
            <div className="grid grid-cols-1 gap-2">
               <button 
                 onClick={() => onAction?.('report')}
                 className="w-full flex items-center justify-between p-3 bg-emerald-600/10 border border-emerald-500/30 rounded hover:bg-emerald-600/20 transition-all text-emerald-400 text-xs font-mono group"
               >
                 <span>GENERATE FORENSIC REPORT</span>
                 <ShieldCheck className="w-4 h-4 group-hover:rotate-12 transition-transform"/>
               </button>
               <button 
                 onClick={() => onAction?.('network-graph')}
                 className="w-full flex items-center justify-between p-3 bg-indigo-600/10 border border-indigo-500/30 rounded hover:bg-indigo-600/20 transition-all text-indigo-400 text-xs font-mono group"
               >
                 <span>RECONSTRUCT TOPOLOGY</span>
                 <Share2 className="w-4 h-4 group-hover:scale-110 transition-transform"/>
               </button>
            </div>
          </div>

          <div className="bg-[#111315] border border-gray-800 rounded-sm p-5 shadow-2xl flex-grow flex flex-col">
            <h3 className="text-[11px] font-bold text-gray-500 uppercase tracking-[0.2em] mb-6">Connection Topology</h3>
            <div className="relative flex-grow min-h-[200px]">
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20">
                <div className="p-3 bg-amber-600 rounded-sm border border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.3)]">
                  <Monitor className="w-6 h-6 text-black" />
                </div>
              </div>
              <svg className="absolute inset-0 w-full h-full pointer-events-none opacity-40">
                {[0, 1, 2, 3, 4].map(i => (
                  <path 
                    key={i}
                    d={`M 175 100 C 220 100, 220 ${20 + i * 15}%, 300 ${20 + i * 15}%`} 
                    stroke="#3b82f6" 
                    fill="none" 
                    strokeWidth="1"
                  />
                ))}
              </svg>
              <div className="absolute top-0 right-0 h-full flex flex-col justify-center space-y-4">
                {[0,1,2].map(i => (
                  <div key={i} className="p-1.5 bg-blue-600/20 rounded-full border border-blue-500/50">
                    <Globe className="w-3 h-3 text-blue-400" />
                  </div>
                ))}
              </div>
            </div>
            <div className="mt-4 pt-4 border-t border-gray-800">
               <p className="text-[10px] font-mono text-gray-600">Forensic status: <span className="text-emerald-500 font-bold">INTEGRITY_VERIFIED</span></p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DashboardView;
