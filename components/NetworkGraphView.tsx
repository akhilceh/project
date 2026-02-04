
import React, { useMemo, useState, useEffect, useRef } from 'react';
import { BrowserEvent, EventType } from '../types';
import { ChevronLeft, Share2, Globe, Monitor } from './Icons';

interface NetworkGraphViewProps {
  events: BrowserEvent[];
  onBack: () => void;
}

interface Node {
  id: string;
  type: 'internal' | 'external';
  connections: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface Link {
  source: string;
  target: string;
  protocol: string;
  timestamp: Date;
}

const NetworkGraphView: React.FC<NetworkGraphViewProps> = ({ events, onBack }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [nodes, setNodes] = useState<Node[]>([]);
  const [links, setLinks] = useState<Link[]>([]);
  const requestRef = useRef<number>(0);

  const graphData = useMemo(() => {
    const netEvents = events.filter(e => e.type === EventType.NETWORK);
    const nodeMap = new Map<string, { type: 'internal' | 'external', count: number }>();
    const linkArray: Link[] = [];

    netEvents.forEach(e => {
      const src = e.metadata.sourceIp || 'unknown-source';
      const dest = e.metadata.destIp || e.domain || 'unknown-dest';
      const protocol = e.metadata.protocol || 'TCP';

      if (!nodeMap.has(src)) nodeMap.set(src, { type: src.startsWith('10.') || src.startsWith('192.') || src.startsWith('127.') ? 'internal' : 'external', count: 0 });
      if (!nodeMap.has(dest)) nodeMap.set(dest, { type: dest.startsWith('10.') || dest.startsWith('192.') || dest.startsWith('127.') ? 'internal' : 'external', count: 0 });
      
      nodeMap.get(src)!.count++;
      nodeMap.get(dest)!.count++;

      linkArray.push({ source: src, target: dest, protocol, timestamp: e.timestamp });
    });

    const nodeArray: Node[] = Array.from(nodeMap.entries()).map(([id, meta]) => ({
      id,
      type: meta.type,
      connections: meta.count,
      x: Math.random() * 800,
      y: Math.random() * 600,
      vx: 0,
      vy: 0
    }));

    return { nodes: nodeArray, links: linkArray };
  }, [events]);

  useEffect(() => {
    setNodes(graphData.nodes);
    setLinks(graphData.links);
  }, [graphData]);

  // Simple Force Simulation
  useEffect(() => {
    const simulate = () => {
      setNodes(prevNodes => {
        if (prevNodes.length === 0) return prevNodes;
        
        const newNodes = prevNodes.map(n => ({ ...n }));
        const k = 0.05; // Spring constant
        const repulsion = 1000;
        const centerX = 400;
        const centerY = 300;

        // Apply forces
        for (let i = 0; i < newNodes.length; i++) {
          const node = newNodes[i];
          
          // Repulsion from other nodes
          for (let j = 0; j < newNodes.length; j++) {
            if (i === j) continue;
            const other = newNodes[j];
            const dx = node.x - other.x;
            const dy = node.y - other.y;
            const distSq = dx * dx + dy * dy + 0.1;
            const force = repulsion / distSq;
            node.vx += (dx / Math.sqrt(distSq)) * force;
            node.vy += (dy / Math.sqrt(distSq)) * force;
          }

          // Center attraction
          node.vx += (centerX - node.x) * 0.01;
          node.vy += (centerY - node.y) * 0.01;

          // Link attraction
          links.forEach(link => {
            if (link.source === node.id || link.target === node.id) {
              const otherId = link.source === node.id ? link.target : link.source;
              const other = newNodes.find(n => n.id === otherId);
              if (other) {
                const dx = other.x - node.x;
                const dy = other.y - node.y;
                node.vx += dx * k;
                node.vy += dy * k;
              }
            }
          });

          // Damping
          node.vx *= 0.9;
          node.vy *= 0.9;
          
          // Move
          node.x += node.vx;
          node.y += node.vy;

          // Boundaries
          node.x = Math.max(50, Math.min(750, node.x));
          node.y = Math.max(50, Math.min(550, node.y));
        }
        return newNodes;
      });
      requestRef.current = requestAnimationFrame(simulate);
    };

    requestRef.current = requestAnimationFrame(simulate);
    return () => cancelAnimationFrame(requestRef.current);
  }, [links]);

  return (
    <div className="w-full max-w-7xl mx-auto py-6 space-y-6 flex flex-col h-[750px]">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          <Share2 className="w-8 h-8 text-indigo-400" />
          <div>
            <h2 className="text-2xl font-bold text-gray-100">Network Topology Graph</h2>
            <p className="text-sm text-gray-500 font-mono uppercase tracking-widest">Interactive Connection Mapping</p>
          </div>
        </div>
        <button
          onClick={onBack}
          className="px-4 py-2 rounded-md font-mono text-sm font-bold bg-gray-800 border border-gray-700 text-gray-300 hover:bg-gray-700 transition-all flex items-center gap-2"
        >
          <ChevronLeft className="w-4 h-4" /> BACK TO TABLE
        </button>
      </div>

      <div className="flex-grow bg-[#0d0e10] border border-gray-800 rounded-lg relative overflow-hidden shadow-2xl">
        <svg viewBox="0 0 800 600" className="w-full h-full cursor-move">
          <defs>
            <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="20" refY="3.5" orientation="auto">
              <polygon points="0 0, 10 3.5, 0 7" fill="#4f46e5" opacity="0.5" />
            </marker>
          </defs>
          
          {/* Links */}
          {links.map((link, i) => {
            const source = nodes.find(n => n.id === link.source);
            const target = nodes.find(n => n.id === link.target);
            if (!source || !target) return null;
            return (
              <g key={`link-${i}`} className="opacity-30 hover:opacity-100 transition-opacity">
                <line
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  stroke="#4f46e5"
                  strokeWidth="1"
                  markerEnd="url(#arrowhead)"
                />
                <text
                  x={(source.x + target.x) / 2}
                  y={(source.y + target.y) / 2}
                  fill="#818cf8"
                  fontSize="8"
                  textAnchor="middle"
                  className="pointer-events-none font-mono"
                >
                  {link.protocol}
                </text>
              </g>
            );
          })}

          {/* Nodes */}
          {nodes.map(node => (
            <g key={node.id} transform={`translate(${node.x}, ${node.y})`} className="group cursor-pointer">
              <circle
                r={6 + Math.log2(node.connections + 1)}
                className={`${node.type === 'internal' ? 'fill-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.5)]' : 'fill-indigo-500 shadow-[0_0_10px_rgba(99,102,241,0.5)]'}`}
              />
              <circle
                r={10 + Math.log2(node.connections + 1)}
                className="fill-transparent stroke-gray-700 stroke-1 opacity-0 group-hover:opacity-100 transition-opacity"
              />
              <text
                y={15 + Math.log2(node.connections + 1)}
                textAnchor="middle"
                className="fill-gray-400 text-[10px] font-mono opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
              >
                {node.id}
              </text>
              <foreignObject x="-10" y="-10" width="20" height="20" className="pointer-events-none">
                 <div className="flex items-center justify-center w-full h-full">
                    {node.type === 'internal' ? <Monitor className="w-3 h-3 text-black/40" /> : <Globe className="w-3 h-3 text-black/40" />}
                 </div>
              </foreignObject>
            </g>
          ))}
        </svg>

        {/* Legend */}
        <div className="absolute bottom-4 right-4 bg-gray-900/80 backdrop-blur-md border border-gray-700 p-3 rounded shadow-xl space-y-2">
            <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-amber-500"></div>
                <span className="text-[10px] font-mono text-gray-400 uppercase">Internal Endpoint</span>
            </div>
            <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-indigo-500"></div>
                <span className="text-[10px] font-mono text-gray-400 uppercase">External Host</span>
            </div>
            <div className="pt-2 border-t border-gray-700">
                <p className="text-[9px] font-mono text-gray-600">Simulating active topology dynamics...</p>
            </div>
        </div>

        {/* Info Panel */}
        <div className="absolute top-4 right-4 bg-gray-900/80 backdrop-blur-md border border-gray-700 p-3 rounded shadow-xl w-48 hidden md:block">
            <h4 className="text-[10px] font-bold text-indigo-400 uppercase mb-2 border-b border-gray-700 pb-1">Graph Statistics</h4>
            <div className="space-y-1">
                <p className="flex justify-between text-[10px] font-mono"><span className="text-gray-500">NODES:</span> <span className="text-gray-200">{nodes.length}</span></p>
                <p className="flex justify-between text-[10px] font-mono"><span className="text-gray-500">EDGES:</span> <span className="text-gray-200">{links.length}</span></p>
                <p className="flex justify-between text-[10px] font-mono"><span className="text-gray-500">INTERNAL:</span> <span className="text-gray-200">{nodes.filter(n => n.type === 'internal').length}</span></p>
            </div>
        </div>
      </div>
    </div>
  );
};

export default NetworkGraphView;
