import { useState, useEffect } from 'react';
import { api } from '../api';
import { LogOut, Plus, CheckCircle, Circle, Trash2, Calendar, Shield, AlertTriangle, Activity, Brain, User, Sparkles } from 'lucide-react';

export default function PatientDashboard({ user, onLogout, navigateTo }) {
    const [profileData, setProfileData] = useState(null);
    const [reminders, setReminders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Reminder creation states
    const [showAddForm, setShowAddForm] = useState(false);
    const [remTitle, setRemTitle] = useState('');
    const [remDesc, setRemDesc] = useState('');
    const [remTime, setRemTime] = useState('');
    const [remRepeat, setRemRepeat] = useState('daily'); // none, daily, weekly
    const [remDays, setRemDays] = useState([]); // indices 0-6 (Sun-Sat)

    const daysOfWeek = [
        { label: 'Sun', value: 0 },
        { label: 'Mon', value: 1 },
        { label: 'Tue', value: 2 },
        { label: 'Wed', value: 3 },
        { label: 'Thu', value: 4 },
        { label: 'Fri', value: 5 },
        { label: 'Sat', value: 6 }
    ];

    const getLocalDateString = () => {
        const d = new Date();
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, '0');
        const day = String(d.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const fetchDashboardData = async () => {
        try {
            setLoading(true);
            const data = await api.getPatientDetails(user.id);
            setProfileData(data);

            const rems = await api.listReminders();
            setReminders(rems);
        } catch (err) {
            setError(err.message || 'Failed to fetch details');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchDashboardData();
    }, [user.id]);

    const handleToggleReminder = async (reminder) => {
        const todayStr = getLocalDateString();
        let updatedDoneDates = [...(reminder.done_dates || [])];

        if (updatedDoneDates.includes(todayStr)) {
            // Uncheck it
            updatedDoneDates = updatedDoneDates.filter(d => d !== todayStr);
        } else {
            // Check it
            updatedDoneDates.push(todayStr);
        }

        try {
            const updated = await api.updateReminder(reminder.id, {
                done_dates: updatedDoneDates
            });

            setReminders(reminders.map(r => r.id === reminder.id ? updated : r));
        } catch (err) {
            alert('Error updating reminder status: ' + err.message);
        }
    };

    const handleDeleteReminder = async (id) => {
        if (!confirm('Are you sure you want to delete this reminder?')) return;
        try {
            await api.deleteReminder(id);
            setReminders(reminders.filter(r => r.id !== id));
        } catch (err) {
            alert('Error deleting reminder: ' + err.message);
        }
    };

    const handleAddReminderSubmit = async (e) => {
        e.preventDefault();
        if (!remTitle || !remTime) {
            alert('Title and Time are required');
            return;
        }

        try {
            const newRem = await api.createReminder({
                title: remTitle,
                description: remDesc,
                time: remTime,
                repeat: remRepeat,
                days: remDays
            });

            setReminders([...reminders, newRem]);
            setRemTitle('');
            setRemDesc('');
            setRemTime('');
            setRemRepeat('daily');
            setRemDays([]);
            setShowAddForm(false);
        } catch (err) {
            alert('Error creating reminder: ' + err.message);
        }
    };

    const handleDayCheckbox = (val) => {
        if (remDays.includes(val)) {
            setRemDays(remDays.filter(d => d !== val));
        } else {
            setRemDays([...remDays, val]);
        }
    };

    // Helper to filter and determine active reminders for today
    const getTodayReminders = () => {
        const today = new Date();
        const todayDayOfWeek = today.getDay(); // 0 is Sunday, 1 is Monday, etc.

        return reminders.filter(r => {
            if (r.repeat === 'none') {
                return true; // Simple list
            }
            if (r.repeat === 'daily') {
                return true;
            }
            if (r.repeat === 'weekly') {
                // If days is array of numbers
                return r.days && r.days.includes(todayDayOfWeek);
            }
            return true;
        });
    };

    if (loading) {
        return (
            <div className="flex-center" style={{ minHeight: '60vh', flexDirection: 'column', gap: '1rem' }}>
                <div style={{ width: '50px', height: '50px', border: '5px solid var(--border-muted)', borderTopColor: 'var(--primary-terracotta)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                <p>Loading your healthy dashboard...</p>
                <style dangerouslySetInnerHTML={{
                    __html: `
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        `}} />
            </div>
        );
    }

    if (error) {
        return (
            <div className="card text-center" style={{ margin: '2rem auto', maxWidth: '600px' }}>
                <AlertTriangle size={48} color="var(--primary-terracotta)" style={{ marginBottom: '1rem' }} />
                <h2>Dashboard Error</h2>
                <p style={{ margin: '1rem 0' }}>{error}</p>
                <button className="btn btn-primary" onClick={fetchDashboardData}>Try Again</button>
            </div>
        );
    }

    const patientProfile = profileData?.profile || {};
    const clinicalInfo = profileData?.medical_info || {};
    const appointmentsList = profileData?.appointments || [];
    const doctorNotesList = profileData?.doctor_notes || [];

    const todayReminders = getTodayReminders();
    const todayStr = getLocalDateString();

    return (
        <div className="fade-in">
            {/* Header bar */}
            <header className="header" style={{ marginBottom: '2rem' }}>
                <div className="logo-section">
                    <Heart fill="var(--primary-terracotta)" color="var(--primary-terracotta)" size={24} />
                    <span className="logo-text">En thagaval/my data</span>
                </div>
                <div className="nav-links">
                    <div className="user-badge">
                        <User size={14} /> Patient Mode: {patientProfile.full_name || user.email}
                    </div>
                    <button className="logout-btn" onClick={onLogout}>
                        <LogOut size={14} style={{ marginRight: '5px', verticalAlign: 'middle' }} /> Sign Out
                    </button>
                </div>
            </header>

            {/* Hero Header Welcome */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', backgroundColor: 'var(--bg-white)', padding: '2rem', borderRadius: '1.5rem', border: '1px solid var(--border-muted)', marginBottom: '2rem', boxShadow: 'var(--shadow-soft)' }}>
                <div>
                    <h1 style={{ marginBottom: '0.4rem', color: 'var(--primary-terracotta)' }}>Hello, {patientProfile.full_name || 'Friend'}!</h1>
                    <p style={{ fontSize: '1.15rem', color: 'var(--text-dark)' }}>We hope you have a warm and joyful day today.</p>
                </div>
                <button
                    className="btn btn-primary"
                    onClick={() => navigateTo('game')}
                    style={{ fontSize: '1.25rem', padding: '1rem 2.5rem', animation: 'pulseSlow 3s infinite', boxShadow: '0 8px 15px rgba(216, 112, 70, 0.2)' }}
                >
                    <Brain size={24} /> Play Match Emojis Game
                </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '2rem' }}>

                {/* Left Side: Profile & Medical */}
                <div style={{ display: 'flex', flexDirectory: 'column', flexDirection: 'column', gap: '2rem' }}>

                    {/* Profile Card */}
                    <div className="card" style={{ marginBottom: 0 }}>
                        <div className="card-title-bar">
                            <h2>My Contact Profile</h2>
                            <User size={24} color="var(--primary-terracotta)" />
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                            <div><strong>Age / Gender:</strong> {patientProfile.age || '—'} years / {patientProfile.gender || '—'}</div>
                            <div><strong>My Phone:</strong> {patientProfile.phone || '—'}</div>
                            <div style={{ borderTop: '1px solid var(--border-muted)', margin: '0.5rem 0' }} />
                            <div><strong>Caregiver Name:</strong> {patientProfile.caregiver_name || '—'}</div>
                            <div><strong>Caregiver Phone:</strong> <span style={{ color: 'var(--primary-terracotta)', fontWeight: 'bold' }}>{patientProfile.caregiver_phone || '—'}</span></div>
                            <div style={{ borderTop: '1px solid var(--border-muted)', margin: '0.5rem 0' }} />
                            <div><strong>Emergency Contact:</strong> {patientProfile.emergency_contact || '—'}</div>
                        </div>
                    </div>

                    {/* Medical Info Card (READ-ONLY) */}
                    <div className="card" style={{ marginBottom: 0 }}>
                        <div className="card-title-bar">
                            <h2>My Health Record</h2>
                            <Activity size={24} color="var(--primary-terracotta)" />
                        </div>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div>
                                <span className={`badge ${clinicalInfo.diagnosis_stage === 'Severe Dementia' ? 'badge-severe' :
                                    clinicalInfo.diagnosis_stage === 'Moderate Dementia' ? 'badge-moderate' : 'badge-mild'
                                    }`}>
                                    {clinicalInfo.diagnosis_stage || 'Mild Stage'} Care Stage
                                </span>
                            </div>

                            <div>
                                <strong>Allergies:</strong>
                                <div style={{ backgroundColor: 'oklch(0.97 0.02 80)', padding: '0.8rem', borderRadius: '0.8rem', marginTop: '0.3rem', border: '1px solid var(--border-muted)', color: String(clinicalInfo.allergies).toLowerCase() !== 'none' ? 'oklch(0.5 0.15 20)' : 'var(--text-dark)' }}>
                                    {clinicalInfo.allergies || 'No known allergies.'}
                                </div>
                            </div>

                            <div>
                                <strong>Prescribed Medications:</strong>
                                <div style={{ backgroundColor: 'oklch(0.97 0.02 80)', padding: '0.8rem', borderRadius: '0.8rem', marginTop: '0.3rem', border: '1px solid var(--border-muted)' }}>
                                    {Array.isArray(clinicalInfo.medications) && clinicalInfo.medications.length > 0 ? (
                                        <ul style={{ paddingLeft: '1.2rem' }}>
                                            {clinicalInfo.medications.map((med, idx) => (
                                                <li key={idx} style={{ marginBottom: '0.3rem' }}>{med}</li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <span>{clinicalInfo.medications || 'No current medications.'}</span>
                                    )}
                                </div>
                            </div>

                            <div>
                                <strong>Doctor Instructions & Advice:</strong>
                                <p style={{ fontStyle: 'italic', backgroundColor: 'var(--accent-sage-light)', padding: '0.8rem', borderRadius: '0.8rem', color: 'var(--accent-sage-dark)', borderLeft: '4px solid var(--accent-sage-dark)' }}>
                                    "{clinicalInfo.notes || 'Rest well, drink plenty of water, and enjoy some physical exercises today!'}"
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* Next Appointments */}
                    <div className="card" style={{ marginBottom: 0 }}>
                        <div className="card-title-bar">
                            <h2>My Appointments</h2>
                            <Calendar size={24} color="var(--primary-terracotta)" />
                        </div>

                        {appointmentsList.length === 0 ? (
                            <p style={{ color: 'var(--text-dark)', opacity: 0.7 }}>No upcoming clinical visits scheduled.</p>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                                {appointmentsList.map((apt) => (
                                    <div key={apt.id} style={{ display: 'flex', gap: '0.8rem', backgroundColor: 'var(--bg-cream)', padding: '0.8rem 1rem', borderRadius: '0.8rem' }}>
                                        <Calendar size={20} color="var(--primary-terracotta)" style={{ flexShrink: 0, marginTop: '2px' }} />
                                        <div>
                                            <strong style={{ color: 'var(--primary-terracotta)' }}>
                                                {new Date(apt.date).toLocaleString([], { dateStyle: 'long', timeStyle: 'short' })}
                                            </strong>
                                            <p style={{ fontSize: '0.95rem', marginTop: '0.2rem' }}>{apt.notes || 'Routine checkup'}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                </div>

                {/* Right Side: Reminders (CRUD) */}
                <div>
                    <div className="card" style={{ height: '100%' }}>

                        <div className="card-title-bar">
                            <h2>Today's Reminders</h2>
                            <button className="btn btn-secondary" style={{ padding: '0.4rem 0.8rem', fontSize: '0.95rem', borderRadius: '0.8rem' }} onClick={() => setShowAddForm(!showAddForm)}>
                                <Plus size={16} /> Add Reminder
                            </button>
                        </div>

                        {showAddForm && (
                            <form onSubmit={handleAddReminderSubmit} className="fade-in" style={{ backgroundColor: 'var(--bg-cream)', padding: '1.2rem', borderRadius: '1rem', marginBottom: '1.5rem', border: '2px solid var(--accent-sage)' }}>
                                <h3 style={{ marginBottom: '1rem' }}>New Health Reminder</h3>

                                <div className="form-group">
                                    <label className="form-label">Reminder Title</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="Take evening pills, Drink water..."
                                        value={remTitle}
                                        onChange={(e) => setRemTitle(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Instruction Details (Optional)</label>
                                    <textarea
                                        className="form-input"
                                        rows={2}
                                        placeholder="Take with food, 2 glasses..."
                                        value={remDesc}
                                        onChange={(e) => setRemDesc(e.target.value)}
                                    />
                                </div>

                                <div className="form-row">
                                    <div className="form-group">
                                        <label className="form-label">Time</label>
                                        <input
                                            type="time"
                                            className="form-input"
                                            value={remTime}
                                            onChange={(e) => setRemTime(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="form-group">
                                        <label className="form-label">Repeat Pattern</label>
                                        <select className="form-select" value={remRepeat} onChange={(e) => setRemRepeat(e.target.value)}>
                                            <option value="none">Once only</option>
                                            <option value="daily">Every day</option>
                                            <option value="weekly">Weekly on...</option>
                                        </select>
                                    </div>
                                </div>

                                {remRepeat === 'weekly' && (
                                    <div className="form-group">
                                        <label className="form-label">Repeat Days</label>
                                        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                            {daysOfWeek.map(day => (
                                                <label key={day.value} style={{ display: 'flex', alignItems: 'center', gap: '2px', backgroundColor: remDays.includes(day.value) ? 'var(--accent-sage-light)' : 'var(--bg-white)', padding: '0.3rem 0.5rem', borderRadius: '6px', cursor: 'pointer', border: '1px solid var(--border-muted)' }}>
                                                    <input
                                                        type="checkbox"
                                                        checked={remDays.includes(day.value)}
                                                        onChange={() => handleDayCheckbox(day.value)}
                                                        style={{ display: 'none' }}
                                                    />
                                                    <span style={{ fontSize: '0.9rem', fontWeight: 700, color: remDays.includes(day.value) ? 'var(--accent-sage-dark)' : 'var(--text-dark)' }}>{day.label}</span>
                                                </label>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
                                    <button type="button" className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '0.95rem' }} onClick={() => setShowAddForm(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary" style={{ padding: '0.5rem 1.2rem', fontSize: '0.95rem' }}>Save Reminder</button>
                                </div>
                            </form>
                        )}

                        {todayReminders.length === 0 ? (
                            <div className="text-center" style={{ padding: '2rem 1rem' }}>
                                <Sparkles size={40} color="var(--accent-sage-dark)" style={{ opacity: 0.6, marginBottom: '0.5rem' }} />
                                <p style={{ fontStyle: 'italic', color: 'var(--text-dark)', opacity: 0.8 }}>No reminders for today! Relax and enjoy your time.</p>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                                {todayReminders.map((rem) => {
                                    const isDone = rem.done_dates && rem.done_dates.includes(todayStr);

                                    return (
                                        <div
                                            key={rem.id}
                                            style={{
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'space-between',
                                                padding: '1.2rem',
                                                borderRadius: '1rem',
                                                backgroundColor: isDone ? 'var(--accent-sage-light)' : 'var(--bg-cream)',
                                                border: '2px solid',
                                                borderColor: isDone ? 'var(--accent-sage)' : 'var(--border-muted)',
                                                boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.01)',
                                                transition: 'var(--transition-smooth)'
                                            }}
                                        >
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', flex: 1, cursor: 'pointer' }} onClick={() => handleToggleReminder(rem)}>
                                                <button
                                                    style={{
                                                        background: 'none',
                                                        border: 'none',
                                                        color: isDone ? 'var(--accent-sage-dark)' : 'var(--primary-terracotta)',
                                                        cursor: 'pointer',
                                                        display: 'flex',
                                                        alignItems: 'center'
                                                    }}
                                                >
                                                    {isDone ? <CheckCircle size={28} fill="currentColor" color="var(--bg-white)" /> : <Circle size={28} />}
                                                </button>
                                                <div>
                                                    <h3 style={{
                                                        margin: 0,
                                                        textDecoration: isDone ? 'line-through' : 'none',
                                                        color: isDone ? 'var(--accent-sage-dark)' : 'var(--text-dark)',
                                                        fontSize: '1.15rem'
                                                    }}>
                                                        {rem.title}
                                                    </h3>
                                                    <p style={{
                                                        margin: '3px 0 0 0',
                                                        fontSize: '0.95rem',
                                                        opacity: 0.8,
                                                        textDecoration: isDone ? 'line-through' : 'none'
                                                    }}>
                                                        ⏰ {rem.time} {rem.repeat !== 'none' ? `(${rem.repeat})` : ''}
                                                        {rem.description && ` — ${rem.description}`}
                                                    </p>
                                                </div>
                                            </div>

                                            <button
                                                onClick={() => handleDeleteReminder(rem.id)}
                                                style={{
                                                    background: 'none',
                                                    border: 'none',
                                                    color: 'oklch(0.6 0.15 20)',
                                                    cursor: 'pointer',
                                                    padding: '0.5rem',
                                                    borderRadius: '8px',
                                                    display: 'flex',
                                                    alignItems: 'center'
                                                }}
                                            >
                                                <Trash2 size={18} />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}

                    </div>
                </div>

            </div>
        </div>
    );
}
