/**
 * SENTINEL-AI — UserEventLog
 * Paginated table of recent user events.
 */

import { useState, useEffect } from 'react';
import { formatTimestamp } from '../../utils/formatters';
import { formatBytes } from '../../utils/formatters';

export default function UserEventLog({ userId }) {
  const [events, setEvents] = useState([]);
  const [page, setPage] = useState(1);
  const perPage = 10;

  useEffect(() => {
    // TODO: Fetch user events from API
    setEvents([
      { timestamp: new Date().toISOString(), event_type: 'login', resource_id: '-', action: 'login', data_volume_bytes: 0 },
      { timestamp: new Date(Date.now() - 300000).toISOString(), event_type: 'file_access', resource_id: 'RES-0042', action: 'read', data_volume_bytes: 150000 },
      { timestamp: new Date(Date.now() - 600000).toISOString(), event_type: 'db_query', resource_id: 'RES-0101', action: 'read', data_volume_bytes: 32000 },
      { timestamp: new Date(Date.now() - 900000).toISOString(), event_type: 'file_access', resource_id: 'RES-0067', action: 'write', data_volume_bytes: 2400000 },
    ]);
  }, [userId]);

  const totalPages = Math.ceil(events.length / perPage);
  const pageEvents = events.slice((page - 1) * perPage, page * perPage);

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-slate-400 border-b border-[#334155]">
              <th className="text-left py-2.5 px-3 font-medium">Time</th>
              <th className="text-left py-2.5 px-3 font-medium">Event</th>
              <th className="text-left py-2.5 px-3 font-medium">Resource</th>
              <th className="text-left py-2.5 px-3 font-medium">Action</th>
              <th className="text-right py-2.5 px-3 font-medium">Volume</th>
            </tr>
          </thead>
          <tbody>
            {pageEvents.map((event, i) => (
              <tr key={i} className="border-b border-[#334155]/30 hover:bg-[#334155]/20 transition-colors">
                <td className="py-2.5 px-3 text-slate-300">{formatTimestamp(event.timestamp)}</td>
                <td className="py-2.5 px-3">
                  <span className="px-2 py-0.5 bg-[#334155] rounded text-xs text-slate-300">
                    {event.event_type}
                  </span>
                </td>
                <td className="py-2.5 px-3 text-slate-400 font-mono text-xs">{event.resource_id}</td>
                <td className="py-2.5 px-3 text-slate-400">{event.action}</td>
                <td className="py-2.5 px-3 text-right text-slate-400">{formatBytes(event.data_volume_bytes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-xs text-slate-500">
            Page {page} of {totalPages}
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="px-3 py-1 bg-[#334155] rounded text-xs text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#475569] transition"
            >
              Previous
            </button>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="px-3 py-1 bg-[#334155] rounded text-xs text-slate-300 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#475569] transition"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
