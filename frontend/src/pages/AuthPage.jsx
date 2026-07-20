import { useState } from 'react';
import { api } from '../api';
import { Heart, ShieldCheck, UserCheck } from 'lucide-react';

export default function AuthPage({ onLoginSuccess }) {
    const [isLogin, setIsLogin] = useState(true);
    const [role, setRole] = useState('patient'); // 'doctor' | 'patient'

    // Login Form details
    const [loginEmail, setLoginEmail] = useState('');
    const [loginPassword, setLoginPassword] = useState('');

    // Signup Form details (Doctor Only)
    const [signupEmail, setSignupEmail] = useState('');
    const [signupPassword, setSignupPassword] = useState('');
    const [signupName, setSignupName] = useState('');
    const [signupPhone, setSignupPhone] = useState('');

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLoginSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            if (!loginEmail || !loginPassword) {
                throw new Error('Please enter both email and password');
            }
            const data = await api.login({
                email: loginEmail,
                password: loginPassword,
                role
            });
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            onLoginSuccess(data.user);
        } catch (err) {
            setError(err.message || 'Login failed');
        } finally {
            setLoading(false);
        }
    };

    const handleSignupSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            if (!signupEmail || !signupPassword || !signupName) {
                throw new Error('Email, password, and full name are required');
            }
            const data = await api.signupDoctor({
                email: signupEmail,
                password: signupPassword,
                full_name: signupName,
                phone: signupPhone
            });
            localStorage.setItem('token', data.token);
            localStorage.setItem('user', JSON.stringify(data.user));
            onLoginSuccess(data.user);
        } catch (err) {
            setError(err.message || 'Signup failed');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex-center fade-in" style={{ minHeight: 'calc(100vh - 120px)' }}>
            <div className="card" style={{ maxWidth: '480px', width: '100%', padding: '2.5rem' }}>

                {/* Title Logo */}
                <div className="text-center" style={{ marginBottom: '2rem' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--accent-sage-light)', padding: '1rem', borderRadius: '50%', color: 'var(--primary-terracotta)', marginBottom: '0.8rem' }}>
                        <Heart size={32} strokeWidth={2.5} fill="currentColor" style={{ opacity: 0.85 }} />
                    </div>
                    <h1>En thagaval/my data</h1>
                    <p style={{ fontSize: '1.05rem', color: 'var(--text-dark)', opacity: 0.8 }}>
                        A warm space for mental wellness and family connection.
                    </p>
                </div>

                {error && (
                    <div style={{ backgroundColor: 'oklch(0.9 0.1 20)', color: 'oklch(0.4 0.15 20)', padding: '0.8rem 1.2rem', borderRadius: '0.8rem', marginBottom: '1.2rem', fontSize: '0.95rem', fontWeight: 700, border: '1px solid oklch(0.8 0.15 20)' }}>
                        ⚠️ {error}
                    </div>
                )}

                {isLogin ? (
                    <div>
                        {/* Role Header Selector */}
                        <div style={{ display: 'flex', border: '2px solid var(--border-muted)', borderRadius: '0.8rem', marginBottom: '1.5rem', backgroundColor: 'var(--bg-cream)', overflow: 'hidden', padding: '3px' }}>
                            <button
                                type="button"
                                className="btn"
                                onClick={() => setRole('patient')}
                                style={{
                                    flex: 1,
                                    padding: '0.6rem',
                                    fontSize: '1rem',
                                    borderRadius: '0.6rem',
                                    backgroundColor: role === 'patient' ? 'var(--bg-white)' : 'transparent',
                                    color: role === 'patient' ? 'var(--primary-terracotta)' : 'var(--text-dark)',
                                    boxShadow: role === 'patient' ? '0 4px 6px rgba(0,0,0,0.04)' : 'none',
                                }}
                            >
                                <UserCheck size={18} /> Patient Sign-In
                            </button>
                            <button
                                type="button"
                                className="btn"
                                onClick={() => setRole('doctor')}
                                style={{
                                    flex: 1,
                                    padding: '0.6rem',
                                    fontSize: '1rem',
                                    borderRadius: '0.6rem',
                                    backgroundColor: role === 'doctor' ? 'var(--bg-white)' : 'transparent',
                                    color: role === 'doctor' ? 'var(--primary-terracotta)' : 'var(--text-dark)',
                                    boxShadow: role === 'doctor' ? '0 4px 6px rgba(0,0,0,0.04)' : 'none',
                                }}
                            >
                                <ShieldCheck size={18} /> Doctor Sign-In
                            </button>
                        </div>

                        <form onSubmit={handleLoginSubmit}>
                            <div className="form-group">
                                <label className="form-label">Email Address</label>
                                <input
                                    type="email"
                                    className="form-input"
                                    placeholder="Enter your email"
                                    value={loginEmail}
                                    onChange={(e) => setLoginEmail(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Password</label>
                                <input
                                    type="password"
                                    className="form-input"
                                    placeholder="Enter your password"
                                    value={loginPassword}
                                    onChange={(e) => setLoginPassword(e.target.value)}
                                    required
                                />
                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={loading}
                                style={{ width: '100%', marginTop: '1rem', padding: '1rem' }}
                            >
                                {loading ? 'Signing In...' : `Sign In as ${role === 'doctor' ? 'Doctor' : 'Patient'}`}
                            </button>
                        </form>

                        <div className="text-center" style={{ marginTop: '1.8rem', fontSize: '0.95rem' }}>
                            <span>Are you a Doctor? </span>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsLogin(false);
                                    setRole('doctor');
                                    setError('');
                                }}
                                style={{ background: 'none', border: 'none', color: 'var(--primary-terracotta)', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}
                            >
                                Create a Doctor Account
                            </button>
                        </div>

                        {role === 'patient' && (
                            <div className="text-center" style={{ marginTop: '1rem', color: 'var(--accent-sage-dark)', fontSize: '0.85rem', padding: '0.5rem', backgroundColor: 'var(--accent-sage-light)', borderRadius: '8px' }}>
                                💡 <strong>Patients</strong>: Your account must be created by your Doctor. Once created, sign in here using your email & temporary password.
                            </div>
                        )}
                    </div>
                ) : (
                    <div>
                        <h2 className="text-center" style={{ marginBottom: '1.2rem' }}>Doctor Registration</h2>

                        <form onSubmit={handleSignupSubmit}>
                            <div className="form-group">
                                <label className="form-label">Full Name</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    placeholder="Dr. Jane Doe"
                                    value={signupName}
                                    onChange={(e) => setSignupName(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Email Address</label>
                                <input
                                    type="email"
                                    className="form-input"
                                    placeholder="doctor@hospital.com"
                                    value={signupEmail}
                                    onChange={(e) => setSignupEmail(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Contact Phone</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    placeholder="Optional phone number"
                                    value={signupPhone}
                                    onChange={(e) => setSignupPhone(e.target.value)}
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Password</label>
                                <input
                                    type="password"
                                    className="form-input"
                                    placeholder="Minimum 6 characters"
                                    value={signupPassword}
                                    onChange={(e) => setSignupPassword(e.target.value)}
                                    required
                                />
                            </div>

                            <button
                                type="submit"
                                className="btn btn-primary"
                                disabled={loading}
                                style={{ width: '100%', marginTop: '1rem', padding: '1rem' }}
                            >
                                {loading ? 'Creating Account...' : 'Complete Doctor Registration'}
                            </button>
                        </form>

                        <div className="text-center" style={{ marginTop: '1.8rem', fontSize: '0.95rem' }}>
                            <span>Already have an account? </span>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsLogin(true);
                                    setError('');
                                }}
                                style={{ background: 'none', border: 'none', color: 'var(--primary-terracotta)', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }}
                            >
                                Sign In Instead
                            </button>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
}
