// Firebase registration
import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../services/firebase';
import { Shield, AlertCircle, Building, User } from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';

const Register = () => {
    const [formData, setFormData] = useState({ orgName: '', email: '', password: '', confirmPassword: '' });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleRegister = async (e) => {
        e.preventDefault();
        setError('');
        
        if (formData.password !== formData.confirmPassword) {
            return setError("Passwords do not match.");
        }
        if (formData.password.length < 6) {
            return setError("Password must be at least 6 characters.");
        }

        setLoading(true);
        try {
            // 1. Create User in Firebase Auth
            const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
            const user = userCredential.user;

            // 2. Generate Organization API Key
            const apiKey = `sk_live_${uuidv4().replace(/-/g, '')}`;

            // 3. Save Organization Data to Firestore
            await setDoc(doc(db, "organizations", user.uid), {
                org_id: user.uid,
                org_name: formData.orgName,
                admin_uid: user.uid,
                admin_email: formData.email,
                api_key: apiKey,
                created_at: new Date().toISOString()
            });

            // Route to setup wizard (Onboarding)
            navigate('/onboarding');
        } catch (err) {
            setError(err.message || 'Failed to create account.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#0f172a] flex flex-col justify-center px-6 py-12 lg:px-8 font-sans">
            <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
                <Shield className="mx-auto h-12 w-12 text-indigo-500" />
                <h2 className="mt-6 text-3xl font-bold tracking-tight text-white">Create your Workspace</h2>
                <p className="mt-2 text-sm text-slate-400">Set up INDRA for your organization</p>
            </div>

            <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
                <div className="bg-[#1e293b] px-4 py-8 shadow sm:rounded-xl sm:px-10 border border-slate-700">
                    <form className="space-y-5" onSubmit={handleRegister}>
                        {error && (
                            <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-3 text-red-500 text-sm flex gap-2 items-start">
                                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                                <span>{error}</span>
                            </div>
                        )}
                        <div>
                            <label className="block text-sm font-medium text-slate-300">Organization Name</label>
                            <div className="mt-1 relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <Building className="h-5 w-5 text-slate-500" />
                                </div>
                                <input
                                    type="text" required value={formData.orgName}
                                    onChange={(e) => setFormData({...formData, orgName: e.target.value})}
                                    className="block w-full rounded-md border border-slate-600 bg-slate-800 py-2 pl-10 px-3 text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:text-sm"
                                    placeholder="Acme Corp"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-slate-300">Admin Email</label>
                            <div className="mt-1 relative">
                                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                                    <User className="h-5 w-5 text-slate-500" />
                                </div>
                                <input
                                    type="email" required value={formData.email}
                                    onChange={(e) => setFormData({...formData, email: e.target.value})}
                                    className="block w-full rounded-md border border-slate-600 bg-slate-800 py-2 pl-10 px-3 text-white focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:text-sm"
                                    placeholder="admin@acme.com"
                                />
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-300">Password</label>
                                <input
                                    type="password" required value={formData.password}
                                    onChange={(e) => setFormData({...formData, password: e.target.value})}
                                    className="mt-1 block w-full rounded-md border border-slate-600 bg-slate-800 py-2 px-3 text-white focus:border-indigo-500 focus:outline-none sm:text-sm"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-300">Confirm Password</label>
                                <input
                                    type="password" required value={formData.confirmPassword}
                                    onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                                    className="mt-1 block w-full rounded-md border border-slate-600 bg-slate-800 py-2 px-3 text-white focus:border-indigo-500 focus:outline-none sm:text-sm"
                                />
                            </div>
                        </div>

                        <div>
                            <button
                                type="submit" disabled={loading}
                                className="flex w-full justify-center rounded-md border border-transparent bg-indigo-600 py-2.5 px-4 text-sm font-bold text-white shadow-sm hover:bg-indigo-500 focus:outline-none disabled:opacity-50 transition"
                            >
                                {loading ? 'Creating Workspace...' : 'Register Organization'}
                            </button>
                        </div>
                    </form>
                    
                    <div className="mt-6 text-center text-sm text-slate-400">
                        Already registered?{' '}
                        <Link to="/login" className="font-semibold text-indigo-400 hover:text-indigo-300">
                            Sign in to Console
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Register;
