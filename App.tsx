
import React, { useState, useCallback } from 'react';
import { BrowserEvent, EventType, ResourcePoint, ViewType } from './types';
import { parseBrowserArtifacts } from './services/mockParser';
import { exportToCsv, exportToJson } from './utils/helpers';
import FileUpload from './components/FileUpload';
import TimelineView from './components/TimelineView';
import DataTable from './components/DataTable';
import Header from './components/Header';
import InteractiveTimeline from './components/InteractiveTimeline';
import LiveAnalyst from './components/LiveAnalyst';
import LocationIntel from './components/LocationIntel';
import NetworkTrafficView from './components/NetworkTrafficView';
import NetworkGraphView from './components/NetworkGraphView';
import DashboardView from './components/DashboardView';
import ReportView from './components/ReportView';
import { FileText, GanttChartSquare, Download, LineChart, Mic, LayoutDashboard, MapPin, Network, Share2, ShieldCheck } from './components/Icons';

const App: React.FC = () => {
  const [events, setEvents] = useState<BrowserEvent[] | null>(null);
  const [resources, setResources] = useState<ResourcePoint[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = useState<ViewType>('dashboard');
  const [focusedEventId, setFocusedEventId] = useState<string | null>(null);

  const addEvent = useCallback((event: BrowserEvent) => {
    setEvents(prev => prev ? [event, ...prev] : [event]);
  }, []);

  const collectLiveContext = useCallback(async () => {
    const contextEvent: BrowserEvent = {
      id: `sys_${Date.now()}`,
      timestamp: new Date(),
      type: EventType.SYSTEM,
      title: 'Forensic System Context Captured',
      domain: 'localhost',
      category: 'System',
      details: 'Automated live environment capture initiated.',
      metadata: {
        userAgent: navigator.userAgent,
        ipAddress: '192.168.1.' + Math.floor(Math.random() * 255),
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          contextEvent.metadata.location = `${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`;
          addEvent(contextEvent);
        },
        () => {
          addEvent(contextEvent);
        }
      );
    } else {
      addEvent(contextEvent);
    }
  }, [addEvent]);

  const handleProcessFiles = useCallback(async (files: FileList) => {
    if (files.length === 0) return;
    setIsLoading(true);
    setError(null);
    try {
      const { events: parsedEvents, resources: resData } = await parseBrowserArtifacts(files);
      const sortedEvents = parsedEvents.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
      setEvents(sortedEvents);
      setResources(resData);
      await collectLiveContext();
    } catch (err) {
      setError('Failed to process browser artifacts.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [collectLiveContext]);
  
  const handleReset = () => {
    setEvents(null);
    setResources([]);
    setError(null);
    setIsLoading(false);
    setFocusedEventId(null);
  };

  const addLiveObservation = (observation: string) => {
    const newEvent: BrowserEvent = {
      id: `obs_${Date.now()}`,
      timestamp: new Date(),
      type: EventType.OBSERVATION,
      title: 'Analyst Observation',
      domain: 'Investigation',
      category: 'System',
      details: observation,
      metadata: { analystNote: 'Captured via Live Audio Analyst' }
    };
    addEvent(newEvent);
  };

  const handleLocateEvent = (eventId: string) => {
    setFocusedEventId(eventId);
    setView('location');
  };

  const renderContent = () => {
    if (isLoading) {
      return (
        <div className="flex flex-col items-center justify-center h-full py-20">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-cyan-400"></div>
          <p className="mt-4 text-lg text-gray-300">Reconstructing forensic artifacts...</p>
        </div>
      );
    }

    if (error) {
       return (
        <div className="flex flex-col items-center justify-center h-full text-center py-20">
            <p className="text-red-400 text-lg">{error}</p>
            <button onClick={handleReset} className="mt-4 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white font-semibold rounded-md">Try Again</button>
        </div>
       );
    }
    
    if (!events) {
      return <FileUpload onProcess={handleProcessFiles} />;
    }

    const renderActiveView = () => {
        switch (view) {
            case 'dashboard': return <DashboardView events={events} resources={resources} onAction={(v) => setView(v)} />;
            case 'timeline': return <TimelineView events={events} />;
            case 'table': return <DataTable events={events} />;
            case 'interactive': return <InteractiveTimeline events={events} />;
            case 'live': return <LiveAnalyst events={events} onObservation={addLiveObservation} />;
            case 'location': return <LocationIntel events={events} initialFocusedId={focusedEventId} />;
            case 'network': return <NetworkTrafficView events={events} onLocate={handleLocateEvent} onAddEvent={addEvent} onViewGraph={() => setView('network-graph')} />;
            case 'network-graph': return <NetworkGraphView events={events} onBack={() => setView('network')} />;
            case 'report': return <ReportView events={events} />;
            default: return <DashboardView events={events} resources={resources} onAction={(v) => setView(v)} />;
        }
    }

    return (
      <div className="w-full max-w-[1600px] mx-auto px-4 pb-20">
        <div className="my-6 flex flex-wrap justify-between items-center gap-4 sticky top-0 z-50 bg-gray-900/80 backdrop-blur-md p-2 rounded-xl border border-gray-800">
          <div className="flex flex-wrap items-center bg-gray-800/80 rounded-lg p-1 border border-gray-700">
            <button onClick={() => { setView('dashboard'); setFocusedEventId(null); }} className={`px-4 py-2 text-sm font-medium rounded-md flex items-center gap-2 ${view === 'dashboard' ? 'bg-yellow-600 text-white shadow-lg shadow-yellow-900/20' : 'text-gray-300 hover:bg-gray-700'}`}>
              <LayoutDashboard className="w-5 h-5" /> Dashboard
            </button>
            <button onClick={() => { setView('timeline'); setFocusedEventId(null); }} className={`px-4 py-2 text-sm font-medium rounded-md flex items-center gap-2 ${view === 'timeline' ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-900/20' : 'text-gray-300 hover:bg-gray-700'}`}>
              <GanttChartSquare className="w-5 h-5" /> Timeline
            </button>
            <button onClick={() => { setView('table'); setFocusedEventId(null); }} className={`px-4 py-2 text-sm font-medium rounded-md flex items-center gap-2 ${view === 'table' ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-900/20' : 'text-gray-300 hover:bg-gray-700'}`}>
              <FileText className="w-5 h-5" /> Table
            </button>
            <button onClick={() => { setView('interactive'); setFocusedEventId(null); }} className={`px-4 py-2 text-sm font-medium rounded-md flex items-center gap-2 ${view === 'interactive' ? 'bg-cyan-600 text-white shadow-lg shadow-cyan-900/20' : 'text-gray-300 hover:bg-gray-700'}`}>
              <LineChart className="w-5 h-5" /> Interactive
            </button>
            <button onClick={() => { setView('location'); setFocusedEventId(null); }} className={`px-4 py-2 text-sm font-medium rounded-md flex items-center gap-2 ${view === 'location' ? 'bg-amber-600 text-white shadow-lg shadow-amber-900/20' : 'text-gray-300 hover:bg-gray-700'}`}>
              <MapPin className="w-5 h-5" /> Location
            </button>
            <button onClick={() => { setView('network'); setFocusedEventId(null); }} className={`px-4 py-2 text-sm font-medium rounded-md flex items-center gap-2 ${view === 'network' || view === 'network-graph' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/20' : 'text-gray-300 hover:bg-gray-700'}`}>
              <Network className="w-5 h-5" /> Network
            </button>
            <button onClick={() => { setView('live'); setFocusedEventId(null); }} className={`px-4 py-2 text-sm font-medium rounded-md flex items-center gap-2 ${view === 'live' ? 'bg-red-600 text-white shadow-lg shadow-red-900/20' : 'text-gray-300 hover:bg-gray-700'}`}>
              <Mic className="w-5 h-5" /> Live Analyst
            </button>
            <button onClick={() => { setView('report'); setFocusedEventId(null); }} className={`px-4 py-2 text-sm font-medium rounded-md flex items-center gap-2 ${view === 'report' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-900/20' : 'text-gray-300 hover:bg-gray-700'}`}>
              <ShieldCheck className="w-5 h-5" /> Report
            </button>
          </div>
           <div className="flex items-center space-x-2">
             <button onClick={() => exportToCsv(events)} className="px-3 py-2 text-sm bg-gray-700 hover:bg-gray-600 rounded-md flex items-center gap-2 transition-colors"><Download className="w-4 h-4" /> CSV</button>
             <button onClick={handleReset} className="px-3 py-2 text-sm bg-red-900/50 text-red-200 hover:bg-red-800 rounded-md border border-red-700/50">Reset</button>
           </div>
        </div>
        {renderActiveView()}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100 font-sans selection:bg-yellow-500/30">
      <Header />
      <main className="flex-grow flex flex-col items-center justify-center p-2">
        {renderContent()}
      </main>
    </div>
  );
};

export default App;
