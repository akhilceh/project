
import React, { useState, useMemo } from 'react';
import { BrowserEvent } from '../types';
import { ChevronUp, ChevronDown } from './Icons';

interface DataTableProps {
  events: BrowserEvent[];
}

type SortKey = keyof BrowserEvent | 'metadata';
type SortDirection = 'asc' | 'desc';

const DataTable: React.FC<DataTableProps> = ({ events }) => {
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: SortDirection } | null>({ key: 'timestamp', direction: 'desc' });

  const sortedEvents = useMemo(() => {
    let sortableEvents = [...events];
    if (sortConfig !== null) {
      sortableEvents.sort((a, b) => {
        const aVal = a[sortConfig.key as keyof BrowserEvent];
        const bVal = b[sortConfig.key as keyof BrowserEvent];
        
        if (aVal < bVal) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aVal > bVal) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    return sortableEvents;
  }, [events, sortConfig]);

  const requestSort = (key: SortKey) => {
    let direction: SortDirection = 'asc';
    if (sortConfig && sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };
  
  const getSortIcon = (key: SortKey) => {
    if (!sortConfig || sortConfig.key !== key) {
        return <span className="opacity-30"><ChevronUp className="w-3 h-3"/><ChevronDown className="w-3 h-3"/></span>;
    }
    return sortConfig.direction === 'asc' ? <ChevronUp className="w-4 h-4 text-cyan-400" /> : <ChevronDown className="w-4 h-4 text-cyan-400" />;
  };

  return (
    <div className="bg-gray-800/50 rounded-lg shadow-xl overflow-hidden backdrop-blur-sm">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-700">
          <thead className="bg-gray-800">
            <tr>
              {['timestamp', 'type', 'domain', 'title', 'details'].map((key) => (
                 <th key={key} scope="col" className="px-6 py-3 text-left text-xs font-medium text-gray-300 uppercase tracking-wider">
                     <button onClick={() => requestSort(key as SortKey)} className="flex items-center gap-2">
                        {key.charAt(0).toUpperCase() + key.slice(1)}
                        {getSortIcon(key as SortKey)}
                     </button>
                 </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-gray-900 divide-y divide-gray-800">
            {sortedEvents.map((event) => (
              <tr key={event.id} className="hover:bg-gray-800/70 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-400">{event.timestamp.toLocaleString()}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-200">{event.type}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-cyan-400">{event.domain}</td>
                <td className="px-6 py-4 text-sm text-gray-200 max-w-xs truncate" title={event.title}>{event.title}</td>
                <td className="px-6 py-4 text-sm text-gray-300 max-w-sm truncate" title={event.details}>{event.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default DataTable;
