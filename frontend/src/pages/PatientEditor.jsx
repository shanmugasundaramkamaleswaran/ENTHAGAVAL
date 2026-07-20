import { useState, useEffect } from 'react';
import { api } from '../api';
import { ChevronLeft, Save, Calendar, Plus, PlusCircle, Trash, User, Activity, FileText, PlusSquare, Trash2, Clock } from 'lucide-react';

export default function PatientEditor({ patientId, onBack }) {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');

    // Profile forms
    const [fullName, setFullName] = useState('');
    const [age, setAge] = useState('');
    const [gender, setGender] = useState('');
    const [phone, setPhone] = useState('');
    const [emergencyContact, setEmergencyContact] = useState('');
    const [caregiverName, setCaregiverName] = useState('');
    const [caregiverPhone, setCaregiverPhone] = useState('');

    // Medical info forms
    const [stage, setStage] = useState('Mild Cognitive Impairment');
    const [medicationsText, setMedicationsText] = useState('');
    const [allergies, setAllergies] = useState('');
    const [notes, setNotes] = useState('');

    // Lists
    const [appointments, setAppointments] = useState([]);
    const [doctorNotes, setDoctorNotes] = useState([]);

    // New item inputs
    const [newNoteText, setNewNoteText] = useState('');
    const [newAptDate, setNewAptDate] = useState('');
    const [newAptNotes, setNewAptNotes] = useState('');

    const fetchPatientDetails = async () => {
        try {
            setLoading(true);
            const data = await api.getPatientDetails(patientId);

            const profile = data.profile || {};
            setFullName(profile.full_name || '');
            setAge(profile.age || '');
            setGender(profile.gender || '');
            setPhone(profile.phone || '');
            setEmergencyContact(profile.emergency_contact || '');
            setCaregiverName(profile.caregiver_name || '');
            setCaregiverPhone(profile.caregiver_phone || '');

            const medical = data.medical_info || {};
            setStage(medical.diagnosis_stage || 'Mild Cognitive Impairment');
            setAllergies(medical.allergies || 'None');
            setNotes(medical.notes || '');

            if (Array.isArray(medical.medications)) {
                setMedicationsText(medical.medications.join('\n'));
            } else {
                setMedicationsText(medical.medications || '');
            }

            setAppointments(data.appointments || []);
            setDoctorNotes(data.doctor_notes || []);

        } catch (err) {
            setError(err.message || 'Failed to retrieve patient logs');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchPatientDetails();
    }, [patientId]);

    const handleSaveDetails = async (e) => {
        e.preventDefault();
        setSaving(true);
        setError('');

        try {
            const medsArray = medicationsText
                ? medicationsText.split('\n').map(m => m.trim()).filter(m => m !== '')
                : [];

            await api.updatePatientDetails(patientId, {
                full_name: fullName,
                age,
                gender,
                phone,
                emergency_contact: emergencyContact,
                caregiver_name: caregiverName,
                caregiver_phone: caregiverPhone,
                diagnosis_stage: stage,
                medications: medsArray,
                allergies,
                notes,
                newNote: newNoteText,
                newAppointment: newAptDate ? { date: newAptDate, notes: newAptNotes } : null
            });

            // Clear input fields
            setNewNoteText('');
            setNewAptDate('');
            setNewAptNotes('');

            // Reload
            await fetchPatientDetails();
            alert('Patient files successfully updated');
        } catch (err) {
            setError(err.message || 'Failed to update patient records');
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteNote = async (noteId) => {
        if (!confirm('Delete this clinical checkup note?')) return;
        try {
            await api.deleteDoctorNote(patientId, noteId);
            setDoctorNotes(doctorNotes.filter(n => n.id !== noteId));
        } catch (err) {
            alert('Failed to delete note: ' + err.message);
        }
    };

    const handleDeleteAppointment = async (aptId) => {
        if (!confirm('Cancel this scheduled appointment?')) return;
        try {
            await api.deleteAppointment(patientId, aptId);
            setAppointments(appointments.filter(a => a.id !== aptId));
        } catch (err) {
            alert('Failed to delete appointment: ' + err.message);
        }
    };

    if (loading) {
        return (
            <div className="flex-center" style={{ minHeight: '50vh' }}>
                <p>Loading patient charts...</p>
            </div>
        );
    }

    return (
        <div className="fade-in">
            {/* Back Button Header */}
            <div style={{ marginBottom: '1.5rem' }}>
                <button className="btn btn-outline" style={{ padding: '0.5rem 1rem', fontSize: '1rem', borderRadius: '0.8rem' }} onClick={onBack}>
                    <ChevronLeft size={16} /> Returns to Patients List
                </button>
            </div>

            {error && (
                <div style={{ backgroundColor: 'oklch(0.9 0.1 20)', color: 'oklch(0.4 0.15 20)', padding: '0.8rem 1.2rem', borderRadius: '0.8rem', marginBottom: '1.2rem', fontWeight: 'bold' }}>
                    ⚠️ {error}
                </div>
            )}

            {/* Editor Layout Split */}
            <form onSubmit={handleSaveDetails}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '2rem' }}>

                    {/* Left Side: Profile & Medical Edit */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2.0rem' }}>

                        {/* Patient profile Section */}
                        <div className="card" style={{ marginBottom: 0 }}>
                            <div className="card-title-bar">
                                <h2>Patient Profile</h2>
                                <User size={22} color="var(--primary-terracotta)" />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Full Name *</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={fullName}
                                    onChange={(e) => setFullName(e.target.value)}
                                    required
                                />
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Age</label>
                                    <input
                                        type="number"
                                        className="form-input"
                                        value={age}
                                        onChange={(e) => setAge(e.target.value)}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Gender</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={gender}
                                        onChange={(e) => setGender(e.target.value)}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Phone</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Emergency Contact Info</label>
                                <input
                                    type="text"
                                    className="form-input"
                                    value={emergencyContact}
                                    onChange={(e) => setEmergencyContact(e.target.value)}
                                    placeholder="Contact name, relationship, phone number"
                                />
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Family Caregiver Name</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={caregiverName}
                                        onChange={(e) => setCaregiverName(e.target.value)}
                                    />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Caregiver Phone</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        value={caregiverPhone}
                                        onChange={(e) => setCaregiverPhone(e.target.value)}
                                    />
                                </div>
                            </div>

                        </div>

                        {/* Medical Info Section */}
                        <div className="card" style={{ marginBottom: 0 }}>
                            <div className="card-title-bar">
                                <h2>Clinical Health Record</h2>
                                <Activity size={22} color="var(--primary-terracotta)" />
                            </div>

                            <div className="form-row">
                                <div className="form-group">
                                    <label className="form-label">Diagnosis / Dementia Stage</label>
                                    <select className="form-select" value={stage} onChange={(e) => setStage(e.target.value)}>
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
                                        value={allergies}
                                        onChange={(e) => setAllergies(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="form-group">
                                <label className="form-label">Prescribed Medications (One per line)</label>
                                <textarea
                                    className="form-input"
                                    rows={4}
                                    value={medicationsText}
                                    onChange={(e) => setMedicationsText(e.target.value)}
                                    placeholder="e.g. Donepezil 5mg Daily"
                                />
                            </div>

                            <div className="form-group">
                                <label className="form-label">Special Advice for Patient Dashboard</label>
                                <textarea
                                    className="form-input"
                                    rows={3}
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Advice to display in patient portal..."
                                />
                            </div>
                        </div>

                    </div>

                    {/* Right Side: Notes log & Appointments Schedule */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

                        {/* Save Button floating card */}
                        <div className="card" style={{ marginBottom: 0, backgroundColor: 'var(--accent-sage-light)', borderColor: 'var(--accent-sage)' }}>
                            <h2>Save Updates</h2>
                            <p style={{ fontSize: '0.95rem', margin: '0.5rem 0 1rem 0' }}>Verify profile and clinical columns match before submitting files.</p>
                            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '1rem' }} disabled={saving}>
                                <Save size={20} /> {saving ? 'Saving Entries...' : 'Commit All Records'}
                            </button>
                        </div>

                        {/* Doctor clinical notes history */}
                        <div className="card" style={{ marginBottom: 0 }}>
                            <div className="card-title-bar">
                                <h2>Clinical Notes Log</h2>
                                <FileText size={22} color="var(--primary-terracotta)" />
                            </div>

                            {/* Add Note field */}
                            <div style={{ backgroundColor: 'var(--bg-cream)', padding: '1rem', borderRadius: '1rem', border: '1px solid var(--border-muted)', marginBottom: '1.25rem' }}>
                                <label className="form-label" style={{ fontSize: '0.95rem' }}>Log New Note</label>
                                <textarea
                                    className="form-input"
                                    rows={2}
                                    value={newNoteText}
                                    onChange={(e) => setNewNoteText(e.target.value)}
                                    placeholder="Type new checkup findings..."
                                />
                            </div>

                            {/* Notes history */}
                            {doctorNotes.length === 0 ? (
                                <p style={{ fontStyle: 'italic', opacity: 0.7 }}>No clinical history logged.</p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', maxHeight: '250px', overflowY: 'auto', paddingRight: '5px' }}>
                                    {doctorNotes.map(note => (
                                        <div key={note.id} style={{ display: 'flex', justifyContent: 'space-between', backgroundColor: 'var(--bg-cream)', padding: '0.8rem', borderRadius: '0.8rem', fontSize: '0.92rem', border: '1px solid var(--border-muted)' }}>
                                            <div>
                                                <div style={{ fontWeight: 'bold', color: 'var(--primary-terracotta)', fontSize: '0.8rem', marginBottom: '0.2rem' }}>
                                                    📅 {new Date(note.created_at).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                                                </div>
                                                <p style={{ margin: 0 }}>{note.note}</p>
                                            </div>
                                            <button type="button" style={{ background: 'none', border: 'none', color: 'var(--primary-terracotta)', cursor: 'pointer', padding: '0.2rem' }} onClick={() => handleDeleteNote(note.id)}>
                                                <Trash size={16} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Appointments */}
                        <div className="card" style={{ marginBottom: 0 }}>
                            <div className="card-title-bar">
                                <h2>Upcoming Appointments</h2>
                                <Calendar size={22} color="var(--primary-terracotta)" />
                            </div>

                            {/* New Appointment field */}
                            <div style={{ backgroundColor: 'var(--bg-cream)', padding: '1rem', borderRadius: '1rem', border: '1px solid var(--border-muted)', marginBottom: '1.25rem' }}>
                                <div className="form-group">
                                    <label className="form-label" style={{ fontSize: '0.95rem' }}>Schedule Next Visit</label>
                                    <input
                                        type="datetime-local"
                                        className="form-input"
                                        value={newAptDate}
                                        onChange={(e) => setNewAptDate(e.target.value)}
                                    />
                                </div>
                                <div className="form-group" style={{ marginBottom: 0 }}>
                                    <label className="form-label" style={{ fontSize: '0.95rem' }}>Appointment Purpose</label>
                                    <input
                                        type="text"
                                        className="form-input"
                                        placeholder="Routine checkup, cognitive test..."
                                        value={newAptNotes}
                                        onChange={(e) => setNewAptNotes(e.target.value)}
                                    />
                                </div>
                            </div>

                            {/* Appointment history */}
                            {appointments.length === 0 ? (
                                <p style={{ fontStyle: 'italic', opacity: 0.7 }}>No upcoming clinical visits.</p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', maxHeight: '250px', overflowY: 'auto', paddingRight: '5px' }}>
                                    {appointments.map(apt => (
                                        <div key={apt.id} style={{ display: 'flex', justifyContent: 'space-between', backgroundColor: 'var(--bg-cream)', padding: '0.8rem', borderRadius: '0.8rem', fontSize: '0.92rem', border: '1px solid var(--border-muted)' }}>
                                            <div>
                                                <div style={{ fontWeight: 'bold', color: 'var(--primary-terracotta)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                    <Clock size={12} /> {new Date(apt.date).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                                                </div>
                                                <p style={{ margin: '0.2rem 0 0 0' }}>{apt.notes || 'Routine checkup'}</p>
                                            </div>
                                            <button type="button" style={{ background: 'none', border: 'none', color: 'var(--primary-terracotta)', cursor: 'pointer', padding: '0.2rem' }} onClick={() => handleDeleteAppointment(apt.id)}>
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                    </div>

                </div>
            </form>
        </div>
    );
}
