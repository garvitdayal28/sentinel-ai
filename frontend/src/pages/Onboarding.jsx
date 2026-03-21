import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../services/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Key, Upload, Settings, CheckCircle } from 'lucide-react';

const Onboarding = () => {
    const [step, setStep] = useState(1);
    const [apiKey, setApiKey] = useState('');
    const [orgName, setOrgName] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        const fetchOrgDetails = async () => {
            if (auth.currentUser) {
                const docRef = doc(db, 'organizations', auth.currentUser.uid);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    setApiKey(docSnap.data().api_key);
                    setOrgName(docSnap.data().org_name);
                }
            } else {
                navigate('/login');
            }
        };
        // Add a small delay for Firebase auth resolution
        setTimeout(fetchOrgDetails, 500);
    }, [navigate]);

    const handleCopy = () => {
        navigator.clipboard.writeText(apiKey);
        alert('API Key copied to clipboard!');
    };

    return (
        <div className="min-h-screen bg-[#0f172a] text-slate-300 p-8 font-sans">
            <div className="max-w-4xl mx-auto mt-12">
                <h1 className="text-3xl font-bold text-white mb-2">Welcome to INDRA, {orgName || 'Workspace'}</h1>
                <p className="text-slate-400 mb-8">Let's get your workspace configured.</p>

                <div className="flex justify-between mb-8 border-b border-slate-700 pb-4">
                    {[1, 2, 3].map(num => (
                        <div key={num} className={`flex items-center gap-2 ${step === num ? 'text-indigo-400 font-bold' : 'text-slate-500'}`}>
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${step > num ? 'border-green-500 bg-green-500 text-white' : step === num ? 'border-indigo-400' : 'border-slate-600'}`}>
                                {step > num ? <CheckCircle size={16} /> : num}
                            </div>
                            <span className="hidden md:inline">
                                {num === 1 ? 'API Keys' : num === 2 ? 'Historical Data' : 'Integration'}
                            </span>
                        </div>
                    ))}
                </div>

                <div className="bg-[#1e293b] p-8 rounded-xl border border-slate-700 shadow-xl">
                    {step === 1 && (
                        <div className="space-y-6">
                            <h2 className="text-xl font-semibold flex items-center gap-2 text-white"><Key className="text-yellow-500" /> Save your production API Key</h2>
                            <p className="text-sm">This key is used to authenticate your organization's event streams. Please store it securely; it will be your primary identifier.</p>
                            <div className="bg-slate-900 border border-slate-700 p-4 rounded-lg flex items-center justify-between">
                                <code className="text-green-400 font-mono text-lg">{apiKey || 'Loading Key...'}</code>
                                <button onClick={handleCopy} className="text-xs bg-slate-700 hover:bg-slate-600 text-white px-3 py-1.5 rounded disabled:opacity-50" disabled={!apiKey}>Copy</button>
                            </div>
                            <div className="flex justify-end mt-8">
                                <button onClick={() => setStep(2)} className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-lg font-medium transition">Next Step</button>
                            </div>
                        </div>
                    )}

                    {step === 2 && (
                        <div className="space-y-6">
                            <h2 className="text-xl font-semibold flex items-center gap-2 text-white"><Upload className="text-blue-500" /> Upload Historical Baselines (Optional)</h2>
                            <p className="text-sm">Upload a CSV or JSON of past network and user logs to pre-train your organization's Isolation Forest model.</p>
                            <div className="border-2 border-dashed border-slate-600 p-12 text-center rounded-xl bg-slate-800/50 hover:bg-slate-800 transition cursor-pointer">
                                <Upload className="mx-auto h-12 w-12 text-slate-500 mb-4" />
                                <span className="text-indigo-400 font-medium hover:text-indigo-300">Click to upload</span> or drag and drop<br/>
                                <span className="text-xs text-slate-500 mt-2 block">CSV, JSON (Max 50MB)</span>
                            </div>
                            <div className="flex justify-between mt-8">
                                <button onClick={() => setStep(1)} className="text-slate-400 hover:text-white px-4 py-2">Back</button>
                                <button onClick={() => setStep(3)} className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-2 rounded-lg font-medium transition">Skip / Next Step</button>
                            </div>
                        </div>
                    )}

                    {step === 3 && (
                        <div className="space-y-6">
                            <h2 className="text-xl font-semibold flex items-center gap-2 text-white"><Settings className="text-purple-500" /> Integrate with your infrastructure</h2>
                            <p className="text-sm">You're ready to start streaming logs. Point your log forwarders (Splunk, Elastic) or custom applications to the INDRA ingestion endpoint.</p>
                            
                            <div className="bg-slate-900 border border-slate-700 p-4 rounded-lg font-mono text-xs text-slate-300">
                                <p className="text-slate-500 mb-2">// WebSocket Endpoint</p>
                                <p>const socket = io('wss://api.indra-security.com');</p>
                                <p>socket.emit('authenticate', &#123; api_key: '{apiKey || '...key...'}' &#125;);</p>
                                <br/>
                                <p className="text-slate-500 mb-2">// HTTP Fallback POST /api/ingest</p>
                                <p>curl -X POST https://api.indra-security.com/api/ingest \</p>
                                <p>&nbsp;&nbsp;-H "X-API-KEY: {apiKey || '...key...'}" \</p>
                                <p>&nbsp;&nbsp;-d '&#123;"events": [...]&#125;'</p>
                            </div>

                            <div className="flex justify-between mt-8 items-center bg-indigo-900/30 border border-indigo-500/30 p-4 rounded-lg">
                                <div>
                                    <h3 className="font-bold text-white mb-1">Testing locally?</h3>
                                    <p className="text-xs text-indigo-300">If you're using the mock portal, paste the API key into the Demo Control Room.</p>
                                </div>
                                <button onClick={() => navigate('/dashboard')} className="bg-indigo-600 hover:bg-indigo-500 text-white px-6 py-3 rounded-xl font-bold transition shadow-lg shrink-0">
                                    Go to Dashboard
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Onboarding;
