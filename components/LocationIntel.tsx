
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { GoogleGenAI } from "@google/genai";
import { BrowserEvent, EventType } from '../types';
import { MapPin, Navigation, ShieldAlert, Globe } from './Icons';

declare const L: any;

interface LocationIntelProps {
  events: BrowserEvent[];
  initialFocusedId?: string | null;
}

interface GroundingLink {
  uri: string;
  title: string;
}

interface IntelResult {
  text: string;
  links: GroundingLink[];
}

type MapMode = 'cluster' | 'heatmap';

const LocationIntel: React.FC<LocationIntelProps> = ({ events, initialFocusedId }) => {
  const [loading, setLoading] = useState(false);
  const [intelResults, setIntelResults] = useState<{ [id: string]: IntelResult }>({});
  const [mapMode, setMapMode] = useState<MapMode>('cluster');
  const mapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const layerGroupRef = useRef<any>(null);
  const heatmapLayerRef = useRef<any>(null);

  const locationEvents = useMemo(() => events.filter(e => e.metadata.location), [events]);

  // Initialize Map
  useEffect(() => {
    if (!mapContainerRef.current) return;

    if (!mapRef.current) {
      mapRef.current = L.map(mapContainerRef.current, {
        zoomControl: false,
        attributionControl: false
      }).setView([20, 0], 2);

      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
        maxZoom: 19
      }).addTo(mapRef.current);

      L.control.zoom({ position: 'bottomright' }).addTo(mapRef.current);
    }

    return () => {
      // We don't necessarily want to destroy the map on every render, 
      // but if the component unmounts, cleaning up is good.
    };
  }, []);

  // Sync Layers with Data and Mode
  useEffect(() => {
    if (!mapRef.current) return;

    // Clear existing layers
    if (layerGroupRef.current) mapRef.current.removeLayer(layerGroupRef.current);
    if (heatmapLayerRef.current) mapRef.current.removeLayer(heatmapLayerRef.current);

    if (mapMode === 'cluster') {
      const markers = L.markerClusterGroup({
        showCoverageOnHover: false,
        spiderfyOnMaxZoom: true,
        disableClusteringAtZoom: 16
      });

      locationEvents.forEach(event => {
        const [lat, lng] = event.metadata.location!.split(',').map(s => parseFloat(s.trim()));
        const marker = L.marker([lat, lng], {
          icon: L.divIcon({
            className: 'custom-div-icon',
            html: `<div style="background-color: #f59e0b; width: 12px; height: 12px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 10px #f59e0b;"></div>`,
            iconSize: [12, 12],
            iconAnchor: [6, 6]
          })
        });

        marker.bindPopup(`
          <div class="p-2 font-mono text-[11px]">
            <p class="font-bold text-amber-500 uppercase mb-1">${event.type}</p>
            <p class="text-gray-200 mb-1">${event.title}</p>
            <p class="text-gray-500">${event.timestamp.toLocaleString()}</p>
            <p class="mt-2 text-cyan-400 truncate">${event.domain}</p>
          </div>
        `);

        markers.addLayer(marker);
      });

      layerGroupRef.current = markers;
      mapRef.current.addLayer(markers);
    } else {
      const heatPoints = locationEvents.map(event => {
        const [lat, lng] = event.metadata.location!.split(',').map(s => parseFloat(s.trim()));
        return [lat, lng, 0.5]; // Intensity
      });

      heatmapLayerRef.current = L.heatLayer(heatPoints, {
        radius: 25,
        blur: 15,
        maxZoom: 10,
        gradient: { 0.4: 'blue', 0.65: 'lime', 1: 'red' }
      }).addTo(mapRef.current);
    }

    // Auto-center if focusing
    if (initialFocusedId) {
      const targetEvent = events.find(e => e.id === initialFocusedId);
      if (targetEvent && targetEvent.metadata.location) {
        const [lat, lng] = targetEvent.metadata.location.split(',').map(s => parseFloat(s.trim()));
        mapRef.current.setView([lat, lng], 14, { animate: true });
        // Find and open popup if in cluster mode
        if (mapMode === 'cluster' && layerGroupRef.current) {
            // Slight delay to allow clustering logic to settle
            setTimeout(() => {
                layerGroupRef.current.eachLayer((layer: any) => {
                    if (layer.getLatLng().lat === lat && layer.getLatLng().lng === lng) {
                        layer.openPopup();
                    }
                });
            }, 100);
        }
      }
    } else if (locationEvents.length > 0 && !initialFocusedId) {
        // Just fit bounds
        const group = new L.featureGroup(locationEvents.map(e => {
            const [lat, lng] = e.metadata.location!.split(',').map(s => parseFloat(s.trim()));
            return L.marker([lat, lng]);
        }));
        mapRef.current.fitBounds(group.getBounds(), { padding: [50, 50] });
    }
  }, [locationEvents, mapMode, initialFocusedId]);

  useEffect(() => {
    if (initialFocusedId) {
      const targetEvent = events.find(e => e.id === initialFocusedId);
      if (targetEvent && targetEvent.metadata.location && !intelResults[initialFocusedId]) {
        analyzeLocation(targetEvent);
      }
    }
  }, [initialFocusedId, events]);

  const analyzeLocation = async (event: BrowserEvent) => {
    if (!event.metadata.location) return;
    
    setLoading(true);
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    
    try {
      const latLngArr = event.metadata.location.split(',').map(s => parseFloat(s.trim()));
      const lat = latLngArr[0];
      const lng = latLngArr[1];

      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: `Analyze the coordinates ${event.metadata.location} for a digital forensic investigation. Identify the specific address, type of premises (residential, business, government), and potential significance based on the vicinity. Return the analysis as Markdown.`,
        config: {
          tools: [{ googleMaps: {} }],
          toolConfig: {
            retrievalConfig: {
              latLng: { latitude: lat, longitude: lng }
            }
          }
        },
      });

      const text = response.text || "No descriptive data returned.";
      const links: GroundingLink[] = [];

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      chunks.forEach((chunk: any) => {
        if (chunk.maps) {
          links.push({
            uri: chunk.maps.uri,
            title: chunk.maps.title || "View on Map"
          });
        }
      });

      setIntelResults(prev => ({
        ...prev,
        [event.id]: { text, links }
      }));

    } catch (err) {
      console.error("Maps Grounding Error:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto py-6 space-y-6">
      <div className="flex flex-col md:flex-row gap-6 h-[700px]">
        {/* Left Panel: Map & List */}
        <div className="flex-grow flex flex-col gap-4 min-w-0">
          <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden relative shadow-2xl flex-grow">
            {/* Map Container */}
            <div ref={mapContainerRef} className="w-full h-full z-0" />
            
            {/* Map Controls Overlay */}
            <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
               <div className="bg-gray-900/90 backdrop-blur-md border border-gray-700 p-1 rounded-md flex shadow-xl">
                  <button 
                    onClick={() => setMapMode('cluster')}
                    className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded transition-colors ${mapMode === 'cluster' ? 'bg-amber-600 text-black' : 'text-gray-400 hover:text-white'}`}
                  >
                    Clustered
                  </button>
                  <button 
                    onClick={() => setMapMode('heatmap')}
                    className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-widest rounded transition-colors ${mapMode === 'heatmap' ? 'bg-amber-600 text-black' : 'text-gray-400 hover:text-white'}`}
                  >
                    Heatmap
                  </button>
               </div>
            </div>

            <div className="absolute bottom-4 left-4 z-10 bg-gray-900/80 backdrop-blur-sm border border-gray-800 px-3 py-1.5 rounded-full text-[10px] font-mono text-gray-400 flex items-center gap-2">
               <div className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></div>
               MAP_ENGINE_ONLINE :: LATENCY_LOW
            </div>
          </div>

          <div className="h-48 bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex flex-col shadow-xl">
            <div className="bg-gray-800/50 border-b border-gray-700 px-4 py-2 flex items-center justify-between">
               <h3 className="text-xs font-bold text-amber-500 uppercase tracking-widest flex items-center gap-2">
                 <MapPin className="w-3 h-3" /> Artifact List
               </h3>
               <span className="text-[10px] font-mono text-gray-500">{locationEvents.length} TOTAL POINTS</span>
            </div>
            <div className="flex-grow overflow-y-auto forensic-scrollbar p-2 space-y-1">
               {locationEvents.map(e => (
                 <button 
                    key={e.id}
                    onClick={() => {
                        const [lat, lng] = e.metadata.location!.split(',').map(s => parseFloat(s.trim()));
                        mapRef.current.setView([lat, lng], 15, { animate: true });
                        analyzeLocation(e);
                    }}
                    className={`w-full text-left p-2 rounded flex items-center justify-between group hover:bg-gray-800 transition-colors border ${initialFocusedId === e.id ? 'border-amber-500/50 bg-amber-500/5' : 'border-transparent'}`}
                 >
                    <div className="min-w-0">
                      <p className="text-[10px] text-gray-500 font-mono mb-0.5">{e.timestamp.toLocaleTimeString()}</p>
                      <p className="text-xs text-gray-200 truncate font-semibold">{e.title}</p>
                    </div>
                    <span className="text-[9px] font-mono text-amber-600 opacity-0 group-hover:opacity-100 transition-opacity">GO_TO_TARGET</span>
                 </button>
               ))}
               {locationEvents.length === 0 && (
                 <p className="text-center text-gray-600 py-10 font-mono text-[10px] uppercase tracking-widest">No Geo-Spacial Metadata Found</p>
               )}
            </div>
          </div>
        </div>

        {/* Right Panel: Intelligence Results */}
        <div className="w-full md:w-[400px] flex flex-col gap-4 shrink-0">
          <div className="bg-gray-900 border border-gray-800 rounded-lg overflow-hidden flex flex-col shadow-xl flex-grow">
            <div className="bg-gray-800/50 border-b border-gray-700 px-4 py-3 flex items-center gap-2">
               <Globe className="w-4 h-4 text-blue-400" />
               <h3 className="text-sm font-bold text-gray-200 uppercase tracking-widest">Vicinity Intelligence</h3>
            </div>
            
            <div className="flex-grow overflow-y-auto forensic-scrollbar p-4 space-y-6">
               {Object.entries(intelResults).length === 0 && !loading && (
                 <div className="h-full flex flex-col items-center justify-center text-center opacity-40">
                   <ShieldAlert className="w-12 h-12 mb-4" />
                   <p className="text-xs font-mono uppercase tracking-[0.2em]">Ready for Analysis</p>
                   <p className="text-[9px] font-mono mt-2 px-6">Select an artifact to perform deep spatial intelligence acquisition.</p>
                 </div>
               )}

               {loading && (
                 <div className="flex flex-col items-center justify-center h-48">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-amber-500"></div>
                    <p className="mt-4 text-[10px] font-mono text-amber-500 uppercase tracking-widest animate-pulse">Scanning Coordinates...</p>
                 </div>
               )}

               {Object.entries(intelResults).map(([id, result]) => (
                 <div key={id} className="border-b border-gray-800 pb-6 last:border-0 animate-in fade-in slide-in-from-right-2 duration-500">
                    <div className="flex items-center justify-between mb-3">
                       <span className="text-[9px] bg-amber-900/30 text-amber-500 px-2 py-0.5 border border-amber-800/50 font-bold font-mono">
                         ID: ${id.slice(-8)}
                       </span>
                    </div>
                    
                    <div className="prose prose-invert prose-sm max-w-none text-gray-400 text-xs leading-relaxed font-mono">
                       {result.text}
                    </div>

                    {result.links.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {result.links.map((link, idx) => (
                          <a 
                            key={idx}
                            href={link.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="bg-blue-900/20 hover:bg-blue-900/40 text-blue-400 border border-blue-800/50 px-3 py-1 rounded-sm text-[9px] font-mono flex items-center gap-2 transition-all"
                          >
                            <Globe className="w-3 h-3" />
                            EXTERNAL_MAP_REF
                          </a>
                        ))}
                      </div>
                    )}
                 </div>
               ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LocationIntel;
