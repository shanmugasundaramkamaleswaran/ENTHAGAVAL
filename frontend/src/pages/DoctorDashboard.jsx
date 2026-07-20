import { useState, useEffect } from 'react';
import { api } from '../api';
import { LogOut, Plus, Search, User, ShieldAlert, Sparkles, AlertTriangle, Key, ExternalLink, Calendar, CheckSquare, Brain } from 'lucide-react';

export default function DoctorDashboard({ user, onLogout, navigateTo }) {
    const [patients, setPatients] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Add Patient Modal/Form States
    const [showAddModal, setShowAddModal] = useState(false);
    const [newEmail, setNewEmail] = useState('');
    const [newTempPassword, setNewTempPassword] = useState('');
    const [newName, setNewName] = useState('');
    const [newAge, setNewAge] = useState('');
    const [newGender, setNewGender] = useState('');
    const [newPhone, setNewPhone] = useState('');
    const [newCaregiverName, setNewCaregiverName] = useState('');
    const [newCaregiverPhone, setNewCaregiverPhone] = useState('');
    const [newEmergency, setNewEmergency] = useState('');

    // Clinical defaults
    const [newStage, setNewStage] = useState('Mild Cognitive Impairment');
    const [newMedications, setNewMedications] = useState('');
    const [newAllergies, setNewAllergies] = useState('');
    const [newNotes, setNewNotes] = useState('');

    // Credentials display state
    const [generatedCredentials, setGeneratedCredentials] = useState(null);

    const fetchPatients = async () => {
        try {
            setLoading(true);
            const list = await api.listPatients();
            setPatients(list);
        } catch (err) {
            setError(err.message || 'Failed to fetch patients list');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPatients();
    }, []);

    const handleGeneratePassword = () => {
        const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%';
        let pass = '';
        for (let i = 0; i < 8; i++) {
            pass += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        setNewTempPassword(pass);
    };

    const handleCreatePatientSubmit = async (e) => {
        e.preventDefault();
        if (!newEmail || !newTempPassword || !newName) {
            alert('Email, password, and full name are required');
            return;
        }

        try {
            // Split medications by newline
            const medsArray = newMedications
                ? newMedications.split('\n').map(m => m.trim()).filter(m => m !== '')
                : [];

            const result = await api.createPatient({
                email: newEmail,
                temporaryPassword: newTempPassword,
                full_name: newName,
                age: newAge,
                gender: newGender,
                phone: newPhone,
                emergency_contact: newEmergency,
                caregiver_name: newCaregiverName,
                caregiver_phone: newCaregiverPhone,
                diagnosis_stage: newStage,
                medications: medsArray,
                allergies: newAllergies || 'None',
                notes: newNotes
            });

            setGeneratedCredentials(result.credentials);

            // Clear inputs
            setNewEmail('');
            setNewTempPassword('');
            setNewName('');
            setNewAge('');
            setNewGender('');
            setNewPhone('');
            setNewCaregiverName('');
            setNewCaregiverPhone('');
            setNewEmergency('');
            setNewStage('Mild Cognitive Impairment');
            setNewMedications('');
            setNewAllergies('');
            setNewNotes('');

            // Refresh list
            fetchPatients();
        } catch (err) {
            alert('Error creating patient: ' + err.message);
        }
    };

    const filteredPatients = patients.filter(p =>
        p.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.medical_info?.diagnosis_stage || '').toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="fade-in">
            {/* Header bar */}
            <header className="header" style={{ marginBottom: '2rem' }}>
                <div className="logo-section">
                    <Heart fill="var(--primary-terracotta)" color="var(--primary-terracotta)" size={24} />
                    <span className="logo-text">En thagaval/my data</span>
                </div>
                <div className="nav-links">
                    <div className="user-badge" style={{ backgroundColor: 'oklch(0.95 0.05 40 / 0.12)', color: 'var(--primary-terracotta)' }}>
                        <User size={14} /> Doctor: {user.full_name}
                    </div>
                    <button className="btn btn-outline" style={{ padding: '0.4rem 1rem', fontSize: '0.95rem', borderRadius: '0.8rem' }} onClick={() => navigateTo('game')}>
                        <Brain size={14} /> Play Game
                    </button>
                    <button className="logout-btn" onClick={onLogout}>
                        <LogOut size={14} style={{ marginRight: '5px', verticalAlign: 'middle' }} /> Sign Out
                    </button>
                </div>
            </header>

            {/* Main Bar Actions */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', marginBottom: '2rem' }}>
                <div>
                    <h1 style={{ margin: 0 }}>Clinical Patient Profiles</h1>
                    <p style={{ color: 'var(--text-dark)', opacity: 0.8 }}>Manage clinical diagnoses, family caregiver contacts, and check appointments.</p>
                </div>

                <button className="btn btn-primary" onClick={() => { setGeneratedCredentials(null); setShowAddModal(true); }}>
                    <Plus size={20} /> Register New Patient
                </button>
            </div>

            {/* Search Input */}
            <div className="search-wrapper">
                <span className="search-icon"><Search size={22} /></span>
                <input
                    type="text"
                    className="search-input"
                    placeholder="Search patients by name or care stage..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>

            {/* Patients List */}
            {loading ? (
                <div className="flex-center" style={{ minHeight: '30vh' }}>
                    <p>Retrieving care profiles...</p>
                </div>
            ) : error ? (
                <div className="card text-center" style={{ margin: '1rem 0' }}>
                    <AlertTriangle color="var(--primary-terracotta)" />
                    <p>{error}</p>
                </div>
            ) : filteredPatients.length === 0 ? (
                <div className="card text-center" style={{ padding: '3rem 1rem' }}>
                    <User size={48} style={{ opacity: 0.3, marginBottom: '1rem' }} />
                    <h3>No patients found</h3>
                    <p style={{ marginTop: '0.5rem', opacity: 0.8 }}>
                        {searchQuery ? 'Try adjusting your search criteria.' : 'Register your first patient using the button above.'}
                    </p>
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
                    {filteredPatients.map(patient => (
                        <div
                            key={patient.id}
                            className="card fade-in"
                            style={{
                                marginBottom: 0,
                                borderLeft: '5px solid var(--accent-sage-dark)',
                                cursor: 'pointer'
                            }}
                            onClick={() => navigateTo(`doctor/patients/${patient.id}`)}
                        >
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.8rem' }}>
                                <h3 style={{ margin: 0, color: 'var(--text-dark)' }}>{patient.full_name}</h3>
                                <span className={`badge ${patient.medical_info?.diagnosis_stage === 'Severe Dementia' ? 'badge-severe' :
                                    patient.medical_info?.diagnosis_stage === 'Moderate Dementia' ? 'badge-moderate' : 'badge-mild'
                                    }`}>
                                    {patient.medical_info?.diagnosis_stage ? patient.medical_info.diagnosis_stage.split(' ')[0] : 'Mild'} Stage
                                </span>
                            </div>

                            <div style={{ fontSize: '0.95rem', display: 'flex', flexDirection: 'column', gap: '0.4rem', color: 'var(--text-dark)', opacity: 0.85 }}>
                                <div><strong>Age/Gender:</strong> {patient.age || '—'} yrs / {patient.gender || '—'}</div>
                                <div><strong>Caregiver:</strong> {patient.medical_info?.notes ? 'Has notes' : 'No clinical notes'}</div>
                                <div><strong>Phone:</strong> {patient.phone || '—'}</div>
                            </div>

                            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.2rem', paddingTop: '0.8rem', borderTop: '1px solid var(--border-muted)', fontSize: '0.9rem', color: 'var(--primary-terracotta)', fontWeight: 700 }}>
                                <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                                    Edit Clinical Record <ExternalLink size={14} />
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Add Patient Modal */}
            {showAddModal && (
                <div className="flex-center" style={{ position: 'fixed', left: 0, top: 0, width: '100%', height: '100%', backgroundColor: 'rgba(50, 40, 30, 0.45)', backdropFilter: 'blur(3px)', zIndex: 100, padding: '1rem', overflowY: 'auto' }}>
                    <div className="card fade-in" style={{ maxWidth: '650px', width: '100%', margin: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem', maxHeight: '90vh', overflowY: 'auto' }}>

                        <div className="card-title-bar" style={{ margin: 0, paddingBottom: '0.5rem' }}>
                            <h2>New Patient Registration</h2>
                            <button style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: 'var(--primary-terracotta)' }} onClick={() => setShowAddModal(false)}>×</button>
                        </div>

                        {/* Display Temporary Credentials */}
                        {generatedCredentials ? (
                            <div style={{ backgroundColor: 'var(--accent-sage-light)', border: '2px solid var(--accent-sage-dark)', padding: '1.5rem', borderRadius: '1rem', color: 'var(--text-dark)' }} className="fade-in">
                                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.8rem', color: 'var(--accent-sage-dark)' }}>
                                    <Key size={24} />
                                    <h3 style={{ margin: 0, color: 'var(--accent-sage-dark)' }}>Account Created Successfully!</h3>
                                </div>
                                <p style={{ marginBottom: '1rem', fontSize: '0.95rem' }}>
                                    Provide these credentials to the patient or caregiver so they can sign in to their dashboard.
                                    <strong> This is only shown once.</strong>
                                </p>
                                <div style={{ backgroundColor: 'var(--bg-white)', padding: '1rem', borderRadius: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', fontFamily: 'monospace', fontSize: '1.1rem', border: '1px dashed var(--border-muted)' }}>
                                    <div><strong>Email:</strong> {generatedCredentials.email}</div>
                                    <div><strong>Temporary Password:</strong> {generatedCredentials.temporaryPassword}</div>
                                </div>
                                <button className="btn btn-primary" style={{ width: '100%', marginTop: '1.2rem' }} onClick={() => { setGeneratedCredentials(null); setShowAddModal(false); }}>
                                    Acknowledge & Close
                                </button>
                            </div>
                        ) : (
                            <form onSubmit={handleCreatePatientSubmit}>
                                {/* Credentials Section */}
                                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', borderBottom: '1px solid var(--border-muted)', paddingBottom: '0.3rem' }}>Account Credentials</h3>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label className="form-label">Patient Email *</label>
                                        <input
                                            type="email"
                                            className="form-input"
                                            placeholder="patient@care.com"
                                            value={newEmail}
                                            onChange={(e) => setNewEmail(e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Temporary Password *</label>
                                        <div style={{ display: 'flex', gap: '0.5rem' }}>
                                            <input
                                                type="text"
                                                className="form-input"
                                                placeholder="Temp password"
                                                value={newTempPassword}
                                                onChange={(e) => setNewTempPassword(e.target.value)}
                                                required
                                            />
                                            <button type="button" className="btn btn-secondary" style={{ padding: '0.5rem 1rem', fontSize: '0.9rem' }} onClick={handleGeneratePassword}>
                                                Gen
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                {/* Profile Section */}
                                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', borderBottom: '1px solid var(--border-muted)', paddingBottom: '0.3rem', marginTop: '0.5rem' }}>Patient Metadata</h3>
                                <div className="form-group">
                                    <label className="form-label">Patient Full Name *</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="John Doe"
                                        value={newName}
                                        onChange={(e) => setNewName(e.target.value)}
                                        required
                                    />
                                </div>

                                <div className="form-row">
                                    <div className="form-group">
                                        <label className="form-label">Age</label>
                                        <input
                                            type="number"
                                            className="form-input"
                                            placeholder="e.g. 78"
                                            value={newAge}
                                            onChange={(e) => setNewAge(e.target.value)}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Gender</label>
                                        <input
                                            type="text"
                                            className="form-input"
                                            placeholder="Male / Female / Other"
                                            value={newGender}
                                            onChange={(e) => setNewGender(e.target.value)}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Patient Phone</label>
                                        <input
                                            type="text"
                                            className="form-input"
                                            placeholder="Contact number"
                                            value={newPhone}
                                            onChange={(e) => setNewPhone(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="form-row">
                                    <div className="form-group">
                                        <label className="form-label">Emergency Contact Info</label>
                                        <input
                                            type="text"
                                            className="form-input"
                                            placeholder="Name, Phone, Relation"
                                            value={newEmergency}
                                            onChange={(e) => setNewEmergency(e.target.value)}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Family Caregiver Name</label>
                                        <input
                                            type="text"
                                            className="form-input"
                                            placeholder="Jane Doe"
                                            value={newCaregiverName}
                                            onChange={(e) => setNewCaregiverName(e.target.value)}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Caregiver Phone</label>
                                        <input
                                            type="text"
                                            className="form-input"
                                            placeholder="Caregiver phone"
                                            value={newCaregiverPhone}
                                            onChange={(e) => setNewCaregiverPhone(e.target.value)}
                                        />
                                    </div>
                                </div>

                                {/* Clinical Section */}
                                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem', borderBottom: '1px solid var(--border-muted)', paddingBottom: '0.3rem', marginTop: '0.5rem' }}>Initial Clinical Assessment</h3>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label className="form-label">Diagnosis/Care Stage</label>
                                        <select className="form-select" value={newStage} onChange={(e) => setNewStage(e.target.value)}>
                                            <option value="Mild Cognitive Impairment">Mild Cognitive Impairment</option>
                                            <option value="Moderate Dementia">Moderate Dementia</option>
                                            <option value="Severe Dementia">Severe Dementia</option>
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label className="form-label">Allergies</label>
                                        <input
                                            type="text"
                                            className="form-input"
                                            placeholder="e.g. Penicillin, None"
                                            value={newAllergies}
                                            onChange={(e) => setNewAllergies(e.target.value)}
                                        />
                                    </div>
                                </div>

                                <div className="form-group">
                                    <label className="form-label">Medications List (One per line)</label>
                                    <textarea
                                        className="form-input"
                                        rows={2}
                                        placeholder="Donepezil 5mg once daily&#10;Memantine 10mg twice daily"
                                        value={newMedications}
                                        onChange={(e) => setNewMedications(e.target.value)}
                                    />
                                </div>

                                <div className="form-group">
                                    <label className="form-label">General Doctor Notes</label>
                                    <textarea
                                        className="form-input"
                                        rows={2}
                                        placeholder="Initial diagnosis, advice, things to remember..."
                                        value={newNotes}
                                        onChange={(e) => setNewNotes(e.target.value)}
                                    />
                                </div>

                                <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1.5rem', borderTop: '2px solid var(--border-muted)', paddingTop: '1rem' }}>
                                    <button type="button" className="btn btn-outline" onClick={() => setShowAddModal(false)}>Cancel</button>
                                    <button type="submit" className="btn btn-primary">Create Patient profile</button>
                                </div>
                            </form>
                        )}

                    </div>
                </div>
            )}
        </div>
    );
}

// Internal Heart Component fallback (if React Lucide fails)
function Heart({ size = 20, fill = 'none', color = 'currentColor', ...props }) {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props}>
            <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
        </svg>
    );
}
