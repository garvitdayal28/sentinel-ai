/**
 * SENTINEL-AI — MitreTag
 * MITRE ATT&CK technique chip with tooltip description.
 */

import { useState } from 'react';
import { ExternalLink } from 'lucide-react';

const MITRE_DB = {
  T1005: { name: 'Data from Local System', tactic: 'Collection' },
  T1039: { name: 'Data from Network Shared Drive', tactic: 'Collection' },
  T1078: { name: 'Valid Accounts', tactic: 'Defense Evasion' },
  'T1078.002': { name: 'Domain Accounts', tactic: 'Defense Evasion' },
  T1052: { name: 'Exfiltration Over Physical Medium', tactic: 'Exfiltration' },
  T1021: { name: 'Remote Services', tactic: 'Lateral Movement' },
  T1048: { name: 'Exfiltration Over Alt Protocol', tactic: 'Exfiltration' },
};

export default function MitreTag({ techniqueId }) {
  const [showTooltip, setShowTooltip] = useState(false);
  const technique = MITRE_DB[techniqueId];

  return (
    <div className="relative inline-block">
      <button
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-500/10 border border-purple-500/20 text-purple-300 text-xs font-mono hover:border-purple-500/40 transition"
      >
        {techniqueId}
        <ExternalLink className="w-3 h-3" />
      </button>

      {showTooltip && technique && (
        <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 bg-[#0f172a] border border-[#334155] rounded-lg p-3 shadow-xl z-50">
          <p className="text-white text-sm font-medium">{technique.name}</p>
          <p className="text-slate-400 text-xs mt-1">Tactic: {technique.tactic}</p>
          <div className="absolute top-full left-1/2 -translate-x-1/2 w-2 h-2 bg-[#0f172a] border-r border-b border-[#334155] rotate-45 -mt-1" />
        </div>
      )}
    </div>
  );
}
