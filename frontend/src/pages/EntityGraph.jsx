/**
 * INDRA â€” Entity Relationship Graph
 * Interactive force-directed network graph for lateral movement investigation.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Network, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';

export default function EntityGraph() {
  const containerRef = useRef(null);
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [selectedNode, setSelectedNode] = useState(null);

  useEffect(() => {
    // TODO: Fetch entity graph data from API
    // Generate mock data for demo
    const nodes = [
      { id: 'USR-0006', type: 'user', label: 'Employee_6', risk: 0.87 },
      { id: 'USR-0010', type: 'user', label: 'Employee_10', risk: 0.45 },
      { id: 'USR-0015', type: 'user', label: 'Employee_15', risk: 0.62 },
      { id: 'SRV-001', type: 'system', label: 'File Server A' },
      { id: 'SRV-002', type: 'system', label: 'Database Server' },
      { id: 'SRV-003', type: 'system', label: 'HR System' },
      { id: 'FILE-001', type: 'file', label: 'classified_project.pdf' },
      { id: 'FILE-002', type: 'file', label: 'payroll_data.xlsx' },
    ];

    const links = [
      { source: 'USR-0006', target: 'SRV-001', value: 15 },
      { source: 'USR-0006', target: 'FILE-001', value: 8 },
      { source: 'USR-0006', target: 'SRV-003', value: 3 },
      { source: 'USR-0010', target: 'SRV-002', value: 10 },
      { source: 'USR-0010', target: 'SRV-001', value: 5 },
      { source: 'USR-0015', target: 'SRV-003', value: 12 },
      { source: 'USR-0015', target: 'FILE-002', value: 6 },
    ];

    setGraphData({ nodes, links });
  }, []);

  const getNodeColor = (node) => {
    switch (node.type) {
      case 'user': return '#6366f1';   // Indigo for users
      case 'system': return '#a855f7'; // Purple for systems
      case 'file': return '#14b8a6';   // Teal for files
      default: return '#64748b';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Network className="w-6 h-6 text-indigo-400" />
            Entity Relationship Graph
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            User â†” System â†” File relationship network
          </p>
        </div>
        <div className="flex gap-2">
          <button className="p-2 bg-[#1e293b] border border-[#334155] rounded-lg text-slate-400 hover:text-white transition">
            <ZoomIn className="w-4 h-4" />
          </button>
          <button className="p-2 bg-[#1e293b] border border-[#334155] rounded-lg text-slate-400 hover:text-white transition">
            <ZoomOut className="w-4 h-4" />
          </button>
          <button className="p-2 bg-[#1e293b] border border-[#334155] rounded-lg text-slate-400 hover:text-white transition">
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Graph Container */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div
          ref={containerRef}
          className="lg:col-span-3 bg-[#1e293b] border border-[#334155] rounded-xl overflow-hidden"
          style={{ height: '600px' }}
        >
          {/* TODO: Render react-force-graph-2d here */}
          <div className="flex items-center justify-center h-full text-slate-500">
            <div className="text-center">
              <Network className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Force-directed graph renders here</p>
              <p className="text-xs mt-1">
                {graphData.nodes.length} nodes Â· {graphData.links.length} connections
              </p>
            </div>
          </div>
        </div>

        {/* Node Detail Panel */}
        <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Node Details</h3>
          {selectedNode ? (
            <div className="space-y-3">
              <p className="text-white font-medium">{selectedNode.label}</p>
              <p className="text-slate-400 text-sm">Type: {selectedNode.type}</p>
            </div>
          ) : (
            <p className="text-slate-500 text-sm">Click a node to view details</p>
          )}

          {/* Legend */}
          <div className="mt-6 space-y-2">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Legend</h4>
            {[
              { type: 'Users', color: '#6366f1' },
              { type: 'Systems', color: '#a855f7' },
              { type: 'Files', color: '#14b8a6' },
            ].map(({ type, color }) => (
              <div key={type} className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                <span className="text-slate-300 text-sm">{type}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
