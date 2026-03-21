/**
 * INDRA — Entity Relationship Graph
 * Interactive force-directed network graph for lateral movement investigation.
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { Network, ZoomIn, ZoomOut, Maximize2 } from 'lucide-react';
import ForceGraph2D from 'react-force-graph-2d';

export default function EntityGraph() {
  const containerRef = useRef(null);
  const graphRef = useRef(null);
  const [graphData, setGraphData] = useState({ nodes: [], links: [] });
  const [selectedNode, setSelectedNode] = useState(null);
  const [containerWidth, setContainerWidth] = useState(800);

  useEffect(() => {
    // Generate mock graph data aligned with INDRA PRD
    const nodes = [
      { id: 'EMP001', type: 'user', label: 'Dr. Rajesh Kumar (EMP001)', risk: 0.94 },
      { id: 'EMP005', type: 'user', label: 'Suresh Nair (EMP005)', risk: 0.62 },
      { id: 'RES-001', type: 'system', label: 'Research Database A' },
      { id: 'RES-002', type: 'system', label: 'Customer DB Replica' },
      { id: 'FILE-001', type: 'file', label: 'AI_Core_Architecture.pdf' },
      { id: 'FILE-002', type: 'file', label: 'Export_dump_321.csv' },
      { id: 'IP-001', type: 'ip', label: '192.168.1.100 (Internal)' },
      { id: 'IP-002', type: 'ip', label: '45.22.10.5 (External VPS)' },
    ];

    const links = [
      { source: 'EMP001', target: 'RES-001', value: 15 },
      { source: 'EMP001', target: 'FILE-001', value: 8 },
      { source: 'EMP001', target: 'RES-002', value: 3 },
      { source: 'RES-002', target: 'FILE-002', value: 5 },
      { source: 'EMP001', target: 'IP-001', value: 20 },
      { source: 'EMP001', target: 'IP-002', value: 2 }, // Exfiltration node
      { source: 'EMP005', target: 'RES-002', value: 10 },
      { source: 'EMP005', target: 'IP-001', value: 25 },
    ];

    setGraphData({ nodes, links });

    const handleResize = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.offsetWidth);
      }
    };

    // Initial width
    setTimeout(handleResize, 100);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const getNodeColor = (node) => {
    switch (node.type) {
      case 'user': return node.risk > 0.7 ? '#ef4444' : '#6366f1';   // Indigo (or Red if high risk)
      case 'system': return '#a855f7'; // Purple for systems
      case 'file': return '#14b8a6';   // Teal for files
      case 'ip': return '#f59e0b';     // Amber for network IPs
      default: return '#64748b';
    }
  };

  const handleZoomIn = () => graphRef.current?.zoom(graphRef.current.zoom() * 1.5, 400);
  const handleZoomOut = () => graphRef.current?.zoom(graphRef.current.zoom() / 1.5, 400);
  const handleFit = () => graphRef.current?.zoomToFit(400);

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
            User ↔ System ↔ Network relationship network
          </p>
        </div>
        <div className="flex gap-2">
          <button onClick={handleZoomIn} className="p-2 bg-[#1e293b] border border-[#334155] rounded-lg text-slate-400 hover:text-white transition">
            <ZoomIn className="w-4 h-4" />
          </button>
          <button onClick={handleZoomOut} className="p-2 bg-[#1e293b] border border-[#334155] rounded-lg text-slate-400 hover:text-white transition">
            <ZoomOut className="w-4 h-4" />
          </button>
          <button onClick={handleFit} className="p-2 bg-[#1e293b] border border-[#334155] rounded-lg text-slate-400 hover:text-white transition">
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Graph Container */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div
          ref={containerRef}
          className="lg:col-span-3 bg-[#1e293b] border border-[#334155] rounded-xl overflow-hidden relative"
          style={{ height: '600px' }}
        >
          {graphData.nodes.length > 0 && typeof window !== 'undefined' && (
            <ForceGraph2D
              ref={graphRef}
              graphData={graphData}
              nodeLabel="label"
              nodeColor={getNodeColor}
              nodeRelSize={6}
              linkColor={() => '#475569'}
              linkWidth={1.5}
              onNodeClick={(node) => setSelectedNode(node)}
              width={containerWidth}
              height={600}
              backgroundColor="#1e293b"
            />
          )}
        </div>

        {/* Node Detail Panel */}
        <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5">
          <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wider mb-4">Node Details</h3>
          {selectedNode ? (
            <div className="space-y-3">
              <p className="text-white font-medium">{selectedNode.label}</p>
              <p className="text-slate-400 text-sm">Type: <span className="uppercase text-slate-300">{selectedNode.type}</span></p>
              <p className="text-slate-500 text-xs mt-2">ID: {selectedNode.id}</p>
            </div>
          ) : (
            <p className="text-slate-500 text-sm">Click a node to view details</p>
          )}

          {/* Legend */}
          <div className="mt-6 space-y-2 flex flex-col pt-4 border-t border-[#334155]">
            <h4 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Legend</h4>
            {[
              { type: 'Users', color: '#6366f1' },
              { type: 'High Risk Users', color: '#ef4444' },
              { type: 'Systems', color: '#a855f7' },
              { type: 'Files', color: '#14b8a6' },
              { type: 'IPs/Network', color: '#f59e0b' },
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
