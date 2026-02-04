
import React, { useEffect, useRef } from 'react';
import { BrowserEvent, EventType } from '../types';

declare global {
    interface Window {
        Plotly: any;
    }
}

interface InteractiveTimelineProps {
  events: BrowserEvent[];
}

// Fixed: Added missing EventType keys (SYSTEM, OBSERVATION, NETWORK) to the colorMap to resolve type mismatch.
const colorMap: { [key in EventType]: string } = {
  [EventType.VISIT]: '#3b82f6',      // blue-500
  [EventType.DOWNLOAD]: '#22c55e',   // green-500
  [EventType.SEARCH]: '#a855f7',     // purple-500
  [EventType.COOKIE]: '#eab308',      // yellow-500
  [EventType.SYSTEM]: '#0891b2',     // cyan-600
  [EventType.OBSERVATION]: '#ef4444', // red-500
  [EventType.NETWORK]: '#6366f1',     // indigo-500
};

const InteractiveTimeline: React.FC<InteractiveTimelineProps> = ({ events }) => {
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!chartRef.current || typeof window.Plotly === 'undefined' || !events.length) {
      return;
    }

    const traces = Object.values(EventType).map(type => {
      const filteredEvents = events.filter(e => e.type === type);
      return {
        x: filteredEvents.map(e => e.timestamp),
        y: filteredEvents.map(() => type),
        text: filteredEvents.map(e => `<b>${e.title}</b><br>${e.details}<br><i>${e.domain}</i>`),
        mode: 'markers',
        type: 'scatter',
        name: type,
        hoverinfo: 'x+text',
        marker: { 
            color: colorMap[type],
            size: 10,
            symbol: 'circle',
            line: {
                color: 'rgba(255, 255, 255, 0.6)',
                width: 1
            }
        },
      };
    });

    const layout = {
      title: 'Interactive Browser Activity Timeline',
      xaxis: { 
          title: 'Time',
          gridcolor: '#4b5563', // gray-600
          zerolinecolor: '#4b5563',
          linecolor: '#4b5563'
      },
      yaxis: { 
          title: 'Activity Type',
          gridcolor: '#4b5563', // gray-600
          zerolinecolor: '#4b5563',
          linecolor: '#4b5563'
      },
      template: 'plotly_dark',
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: 'rgba(0,0,0,0)',
      font: {
        color: '#d1d5db', // gray-300
        family: 'sans-serif',
      },
      autosize: true,
      hovermode: 'closest',
      dragmode: 'zoom', // Set default drag mode to zoom
      showlegend: true,
      legend: {
          orientation: 'h',
          y: -0.2,
          x: 0.5,
          xanchor: 'center'
      },
      margin: { t: 60, b: 80, l: 120, r: 40 }
    };

    const config = {
        responsive: true,
        displaylogo: false,
        scrollZoom: true, // Enable mouse wheel zoom
        modeBarButtonsToAdd: ['pan2d', 'zoomIn2d', 'zoomOut2d', 'autoScale2d', 'resetScale2d'],
        displayModeBar: true // Ensure the toolbar is visible for pan/zoom toggling
    }

    window.Plotly.newPlot(chartRef.current, traces, layout, config);
    
    // Cleanup on unmount
    return () => {
        if (chartRef.current) {
            window.Plotly.purge(chartRef.current);
        }
    };

  }, [events]);

  return (
    <div className="bg-gray-800/50 rounded-lg shadow-xl overflow-hidden backdrop-blur-sm p-4">
        <div ref={chartRef} style={{ width: '100%', height: '600px' }}></div>
        <p className="text-center text-xs text-gray-500 mt-2">
          Tip: Use the mouse wheel to zoom, click and drag to select an area, or use the toolbar above to pan.
        </p>
    </div>
    );
};

export default InteractiveTimeline;
