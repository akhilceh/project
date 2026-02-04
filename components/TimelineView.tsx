
import React from 'react';
import { BrowserEvent, EventType } from '../types';
import { Globe, Download, Search, Cookie, Cpu, Mic } from './Icons';

interface TimelineViewProps {
  events: BrowserEvent[];
}

const EventIcon: React.FC<{ type: EventType }> = ({ type }) => {
  const baseClasses = "h-6 w-6 text-white";
  switch (type) {
    case EventType.VISIT:
      return <Globe className={baseClasses} />;
    case EventType.DOWNLOAD:
      return <Download className={baseClasses} />;
    case EventType.SEARCH:
      return <Search className={baseClasses} />;
    case EventType.COOKIE:
      return <Cookie className={baseClasses} />;
    case EventType.SYSTEM:
      return <Cpu className={baseClasses} />;
    case EventType.OBSERVATION:
      return <Mic className={baseClasses} />;
    default:
      return null;
  }
};

const getIconBgColor = (type: EventType): string => {
    switch(type) {
        case EventType.VISIT: return 'bg-blue-500';
        case EventType.DOWNLOAD: return 'bg-green-500';
        case EventType.SEARCH: return 'bg-purple-500';
        case EventType.COOKIE: return 'bg-yellow-500';
        case EventType.SYSTEM: return 'bg-cyan-600';
        case EventType.OBSERVATION: return 'bg-red-500';
        default: return 'bg-gray-500';
    }
}

const TimelineView: React.FC<TimelineViewProps> = ({ events }) => {
  return (
    <div className="relative pl-8 md:pl-0 py-10">
      {/* Central timeline bar */}
      <div className="absolute left-8 md:left-1/2 w-0.5 h-full bg-gray-800 transform -translate-x-1/2"></div>
      
      <div className="space-y-12">
        {events.map((event, index) => (
          <div key={event.id} className="relative flex items-center md:justify-center group">
            <div className={`
              flex items-center w-full
              ${index % 2 === 0 ? 'md:flex-row-reverse' : 'md:flex-row'}
            `}>

              {/* Event Card */}
              <div className={`
                w-full md:w-5/12
                bg-gray-800/40 backdrop-blur-xl border border-gray-700/50 rounded-xl shadow-2xl p-5 
                transition-all duration-300 group-hover:bg-gray-800/60 group-hover:border-gray-500/50 group-hover:-translate-y-1
              `}>
                <div className="flex justify-between items-start">
                  <div>
                    <p className={`font-bold text-sm tracking-widest uppercase mb-1 ${
                        event.type === EventType.OBSERVATION ? 'text-red-400' : 
                        event.type === EventType.SYSTEM ? 'text-cyan-400' : 'text-gray-300'
                    }`}>
                        {event.type}
                    </p>
                    <p className="text-xs text-gray-500 font-mono">{event.timestamp.toLocaleString()}</p>
                  </div>
                </div>
                <div className="mt-3">
                  <p className="text-sm font-bold text-gray-100 mb-1 break-words leading-tight">{event.title}</p>
                  <p className="text-xs text-gray-400 break-all leading-relaxed">{event.details}</p>
                   {Object.keys(event.metadata).length > 0 && (
                      <div className="mt-4 pt-3 border-t border-gray-700/50 grid grid-cols-1 gap-1">
                        {Object.entries(event.metadata).map(([key, value]) => (
                            <p key={key} className="text-[10px] text-gray-500 font-mono flex gap-2">
                                <span className="text-gray-600 uppercase font-bold">{key}:</span> 
                                <span className="text-gray-400 truncate">{String(value)}</span>
                            </p>
                        ))}
                      </div>
                   )}
                </div>
              </div>

              {/* Spacer */}
              <div className="hidden md:block w-2/12"></div>
            </div>

            {/* Timeline Dot and Icon */}
            <div className={`
                absolute left-8 md:left-1/2 transform -translate-x-1/2 
                z-10 flex items-center justify-center 
                w-10 h-10 rounded-full
                ${getIconBgColor(event.type)}
                ring-8 ring-gray-900 group-hover:scale-110 transition-transform
                shadow-lg
            `}>
                <EventIcon type={event.type} />
            </div>

          </div>
        ))}
      </div>
    </div>
  );
};

export default TimelineView;
