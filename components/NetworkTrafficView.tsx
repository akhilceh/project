
import React, { useMemo, useState, useEffect, useRef } from 'react';
import { BrowserEvent, EventType } from '../types';
import { Network, MapPin, Search, Share2 } from './Icons';

interface NetworkTrafficViewProps {
  events: BrowserEvent[];
  onLocate: (eventId: string) => void;
  onAddEvent?: (event: BrowserEvent) => void;
  onViewGraph?: () => void;
}

const protocols = ['TCP', 'UDP', 'HTTP', 'HTTPS', 'TLSv1.3', 'QUIC', 'DNS', 'ICMP', 'SSH', 'FTP'];
const externalIps = ['172.217.16.142', '140.82.121.4', '151.101.1.69', '185.199.108.153', '8.8.8.8', '1.1.1.1'];

const NetworkTrafficView: React.FC<NetworkTrafficViewProps> = ({ events, onLocate, onAddEvent, onViewGraph }) => {
  const [filterText, setFilterText] = useState('');
  const [isLive, setIsLive] = useState(false);
  const [capturedCount, setCapturedCount] = useState(0);
  const lastEventIdRef = useRef<string | null>(null);

  // Real-time packet simulation
  useEffect(() => {
    let interval: number | undefined;
    if (isLive && onAddEvent) {
      interval = window.setInterval(() => {
        const protocol = protocols[Math.floor(Math.random() * protocols.length)];
        const srcIp = `10.1.10.${100 + Math.floor(Math.random() * 50)}`;
        const destIp = externalIps[Math.floor(Math.random() * externalIps.length)];
        const timestamp = new Date();
        
        const newEvent: BrowserEvent = {
          id: `live_net_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          timestamp,
          type: EventType.NETWORK,
          title: 'Live Packet Captured',
          domain: destIp,
          category: 'Devices',
          details: `${protocol} stream identified from ${srcIp} to external gateway. Payload analysis in progress.`,
          metadata: {
            sourceIp: srcIp,
            destIp: destIp,
            protocol: protocol,
            // Randomly geolocate some external IPs
            location: Math.random() > 0.6 ? `${(40 + Math.random() * 5).toFixed(4)}, ${( -74 + Math.random() * 5).toFixed(4)}` : undefined
          }
        };

        onAddEvent(newEvent);
        setCapturedCount(prev => prev + 1);
        lastEventIdRef.current = newEvent.id;
      }, 3000 + Math.random() * 4000);
    }
    return () => {
      if (interval) window.clearInterval(interval);
    };
  }, [isLive, onAddEvent]);

  const networkEvents = useMemo(() => {
    const baseEvents = events.filter(e => e.type === EventType.NETWORK);
    
    const filtered = baseEvents.filter(event => {
      const src = (event.metadata.sourceIp || '').toLowerCase();
      const dest = (event.metadata.destIp || event.domain || '').toLowerCase();
      const protocol = (event.metadata.protocol || '').toLowerCase();
      const search = filterText.toLowerCase();
      return src.includes(search) || dest.includes(search) || protocol.includes(search);
    });

    return filtered.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
  }, [events, filterText]);

  return (
    <div className="w-full max-w-7xl mx-auto py-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-2">
        <div className="flex items-center gap-4">
          <div className={`p-3 rounded-lg ${isLive ? 'bg-indigo-500/20 text-indigo-400' : 'bg-gray-800 text-gray-500'}`}>
            <Network className={`w-8 h-8 ${isLive ? 'animate-pulse' : ''}`} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-100 flex items-center gap-3">
              Network Traffic Analysis
              {isLive && (
                <span className="flex items-center gap-1.5 px-2 py-0.5 rounded bg-red-950/40 border border-red-500/50 text-red-500 text-[10px] font-mono animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-red-500"></span>
                  LIVE_MONITOR
                </span>
              )}
            </h2>
            <p className="text-sm text-gray-500 font-mono uppercase tracking-widest">
              {isLive ? `Packet stream active :: ${capturedCount} packets intercepted` : 'Static Artifact Reconstruction'}
            </p>
          </div>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={onViewGraph}
            className="px-4 py-2 rounded-md font-mono text-sm font-bold bg-indigo-900/20 border border-indigo-700/50 text-indigo-300 hover:bg-indigo-800/40 transition-all flex items-center gap-2"
          >
            <Share2 className="w-4 h-4" /> VIEW GRAPH
          </button>
          <button
            onClick={() => setIsLive(!isLive)}
            className={`px-4 py-2 rounded-md font-mono text-sm font-bold border transition-all flex items-center gap-2 ${
              isLive 
                ? 'bg-red-600/20 border-red-500 text-red-400 hover:bg-red-600/30' 
                : 'bg-indigo-600/20 border-indigo-500 text-indigo-400 hover:bg-indigo-600/30'
            }`}
          >
            {isLive ? 'STOP MONITOR' : 'START MONITOR'}
          </button>

          <div className="relative w-full md:w-64 group">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-gray-500 group-focus-within:text-indigo-400 transition-colors" />
            </div>
            <input
              type="text"
              placeholder="Filter IP/Protocol..."
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              className="block w-full pl-10 pr-3 py-2 bg-gray-900/50 border border-gray-700 rounded-md leading-5 text-gray-200 placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm font-mono transition-all"
            />
          </div>
        </div>
      </div>

      <div className="bg-gray-800/50 border border-gray-700 rounded-lg overflow-hidden backdrop-blur-sm shadow-2xl relative">
        {isLive && <div className="scan-line"></div>}
        
        <div className="overflow-x-auto forensic-scrollbar">
          <table className="min-w-full divide-y divide-gray-700">
            <thead className="bg-gray-900/50">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-bold text-indigo-400 uppercase tracking-wider font-mono">Timestamp</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-indigo-400 uppercase tracking-wider font-mono">Source</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-indigo-400 uppercase tracking-wider font-mono">Destination</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-indigo-400 uppercase tracking-wider font-mono">Protocol</th>
                <th className="px-6 py-4 text-left text-xs font-bold text-indigo-400 uppercase tracking-wider font-mono">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {networkEvents.length > 0 ? (
                networkEvents.map((event) => (
                  <tr 
                    key={event.id} 
                    className={`hover:bg-indigo-900/10 transition-colors group relative ${
                      event.id === lastEventIdRef.current ? 'bg-indigo-500/10' : ''
                    }`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-[11px] font-mono text-gray-500 group-hover:text-gray-300">
                      {event.timestamp.toISOString().replace('T', ' ').slice(0, 19)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-amber-500/80">
                      {event.metadata.sourceIp || 'Unknown'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-mono text-indigo-400">
                      <div className="flex items-center gap-2">
                        <span>{event.metadata.destIp || event.domain}</span>
                        {event.metadata.location && (
                          <button 
                            onClick={() => onLocate(event.id)}
                            className="p-1 rounded-full bg-amber-500/10 hover:bg-amber-500/20 text-amber-500 border border-amber-500/20 transition-all group/loc"
                            title="View Forensic Location"
                          >
                            <MapPin className="w-3 h-3 group-hover/loc:scale-125 transition-transform" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-xs">
                      <span className="px-2 py-1 rounded-sm bg-indigo-950/50 border border-indigo-700/50 text-indigo-300 font-bold font-mono">
                        {event.metadata.protocol || 'TCP'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-gray-400 font-mono max-w-md truncate">
                      {event.details}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center justify-center text-gray-600 opacity-50">
                      <Network className="w-12 h-12 mb-2" />
                      <p className="text-sm font-mono uppercase tracking-widest">
                        {filterText ? 'No matching network artifacts found' : 'No network artifacts captured'}
                      </p>
                      {filterText && (
                        <button 
                          onClick={() => setFilterText('')}
                          className="mt-2 text-xs text-indigo-400 hover:text-indigo-300 underline font-mono"
                        >
                          Clear Filter
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default NetworkTrafficView;
