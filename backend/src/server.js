import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from './db.js';

const app = express();
const PORT = process.env.PORT || 5001;
const JWT_SECRET = 'memory-care-secret-key-12345';

app.use(cors());
app.use(express.json());

// Public health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date() });
});

// Middleware: Authenticate JWT Token
function authenticateToken(req, res, next) {
    const authHeader = req.headers['authorization'];
    // Expect format Bearer <token>
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Authentication token required' });
    }

    jwt.verify(token, JWT_SECRET, (err, decoded) => {
        if (err) {
            return res.status(403).json({ error: 'Invalid or expired token' });
        }

        req.user = decoded; // { id, email, role }
        next();
    });
}

// Middleware: Require specific role
function requireRole(role) {
    return (req, res, next) => {
        if (!req.user || req.user.role !== role) {
            return res.status(403).json({ error: `Access denied. Requires '${role}' role.` });
        }
        next();
    };
}

// -------------------------------------------------------------
// Authentication Endpoints
// -------------------------------------------------------------

// Sign up endpoint - Doctor Only (as patients are created by doctors)
app.post('/api/auth/signup-doctor', (req, res) => {
    try {
        const { email, password, full_name, phone } = req.body;

        if (!email || !password || !full_name) {
            return res.status(400).json({ error: 'Email, password, and full name are required' });
        }

        const existingUser = db.findOne('users', u => u.email.toLowerCase() === email.toLowerCase());
        if (existingUser) {
            return res.status(400).json({ error: 'Email already exists' });
        }

        // Hash password
        const salt = bcrypt.genSaltSync(10);
        const passwordHash = bcrypt.hashSync(password, salt);

        // Insert user
        const user = db.insert('users', { email: email.toLowerCase(), passwordHash });

        // Insert user role (doctor)
        db.insert('user_roles', { user_id: user.id, role: 'doctor' });

        // Insert profile
        db.insert('profiles', {
            id: user.id,
            full_name,
            phone: phone || '',
            age: '',
            gender: '',
            emergency_contact: '',
            caregiver_name: '',
            caregiver_phone: ''
        });

        const token = jwt.sign({ id: user.id, email: user.email, role: 'doctor' }, JWT_SECRET, { expiresIn: '7d' });

        res.status(201).json({
            token,
            user: {
                id: user.id,
                email: user.email,
                role: 'doctor',
                full_name
            }
        });
    } catch (error) {
        console.error('Signup error:', error);
        res.status(500).json({ error: 'Internal server error during signup' });
    }
});

// Login endpoint (verify credentials & role toggle)
app.post('/api/auth/login', (req, res) => {
    try {
        const { email, password, role } = req.body; // role: 'doctor' | 'patient'

        if (!email || !password || !role) {
            return res.status(400).json({ error: 'Email, password, and role are required' });
        }

        const user = db.findOne('users', u => u.email.toLowerCase() === email.toLowerCase());
        if (!user) {
            return res.status(400).json({ error: 'Invalid email or password' });
        }

        const passwordMatch = bcrypt.compareSync(password, user.passwordHash);
        if (!passwordMatch) {
            return res.status(400).json({ error: 'Invalid email or password' });
        }

        // Verify role mapping
        const userRole = db.findOne('user_roles', ur => ur.user_id === user.id);
        if (!userRole || userRole.role !== role) {
            return res.status(403).json({ error: `Unauthorized. You do not possess the role of ${role}.` });
        }

        const profile = db.getById('profiles', user.id) || {};

        const token = jwt.sign({ id: user.id, email: user.email, role }, JWT_SECRET, { expiresIn: '7d' });

        res.json({
            token,
            user: {
                id: user.id,
                email: user.email,
                role,
                full_name: profile.full_name || email
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Internal server error during login' });
    }
});

// -------------------------------------------------------------
// Doctor Patient Management Endpoints (Doctor Only)
// -------------------------------------------------------------

// Add Patient (Doctor creates auth user + profile + role + patient link)
app.post('/api/patients/create', authenticateToken, requireRole('doctor'), (req, res) => {
    try {
        const doctorId = req.user.id;
        const {
            email,
            temporaryPassword,
            full_name,
            age,
            gender,
            phone,
            emergency_contact,
            caregiver_name,
            caregiver_phone,
            diagnosis_stage,
            medications, // Array or string
            allergies,
            notes
        } = req.body;

        if (!email || !temporaryPassword || !full_name) {
            return res.status(400).json({ error: 'Email, temporary password, and full name are required' });
        }

        // Check email uniqueness
        const existingUser = db.findOne('users', u => u.email.toLowerCase() === email.toLowerCase());
        if (existingUser) {
            return res.status(400).json({ error: 'A user with this email address already exists' });
        }

        // Hash temporary password
        const salt = bcrypt.genSaltSync(10);
        const passwordHash = bcrypt.hashSync(temporaryPassword, salt);

        // Create user
        const newUser = db.insert('users', { email: email.toLowerCase(), passwordHash });

        // Assign 'patient' role
        db.insert('user_roles', { user_id: newUser.id, role: 'patient' });

        // Create patient profile
        db.insert('profiles', {
            id: newUser.id,
            full_name,
            age: age || '',
            gender: gender || '',
            phone: phone || '',
            emergency_contact: emergency_contact || '',
            caregiver_name: caregiver_name || '',
            caregiver_phone: caregiver_phone || ''
        });

        // Create doctor-patient linkage
        db.insert('patients', {
            patient_user_id: newUser.id,
            doctor_id: doctorId,
            created_at: new Date().toISOString()
        });

        // Initialize medical info
        db.insert('medical_info', {
            patient_user_id: newUser.id,
            diagnosis_stage: diagnosis_stage || 'Mild Cognitive Impairment',
            medications: medications || [],
            allergies: allergies || '',
            notes: notes || ''
        });

        res.status(201).json({
            message: 'Patient user account successfully created',
            credentials: {
                email: email.toLowerCase(),
                temporaryPassword
            }
        });

    } catch (error) {
        console.error('Create patient error:', error);
        res.status(500).json({ error: 'Failed to create patient user and records' });
    }
});

// Get List of My Patients
app.get('/api/patients', authenticateToken, requireRole('doctor'), (req, res) => {
    try {
        const doctorId = req.user.id;
        const linkages = db.find('patients', p => p.doctor_id === doctorId);

        const patientDetails = linkages.map(link => {
            const patientId = link.patient_user_id;
            const profile = db.getById('profiles', patientId) || {};
            const medical = db.getFlat = db.findOne('medical_info', m => m.patient_user_id === patientId) || {};

            return {
                id: patientId,
                full_name: profile.full_name || '',
                age: profile.age || '',
                gender: profile.gender || '',
                phone: profile.phone || '',
                created_at: link.created_at,
                medical_info: medical
            };
        });

        res.json(patientDetails);
    } catch (error) {
        console.error('List patients error:', error);
        res.status(500).json({ error: 'Failed to fetch patients list' });
    }
});

// -------------------------------------------------------------
// Clinical Records Endpoints (Dual access: Doctor write, Patient read-only)
// -------------------------------------------------------------

// Get details for a single patient record
app.get('/api/patients/:id', authenticateToken, (req, res) => {
    try {
        const patientId = Number(req.params.id) || req.params.id;

        // Auth Check:
        // If client is patient: must request their own ID
        if (req.user.role === 'patient' && String(req.user.id) !== String(patientId)) {
            return res.status(403).json({ error: 'Access denied: You can only access your own profile' });
        }
        // If client is doctor: must verify they manage this patient
        if (req.user.role === 'doctor') {
            const linkage = db.findOne('patients', p => String(p.patient_user_id) === String(patientId) && String(p.doctor_id) === String(req.user.id));
            if (!linkage) {
                return res.status(403).json({ error: 'Access denied: Patient is not under your care' });
            }
        }

        const profile = db.getById('profiles', patientId) || {};
        const medicalInfo = db.findOne('medical_info', m => String(m.patient_user_id) === String(patientId)) || {};
        const appointments = db.find('appointments', a => String(a.patient_user_id) === String(patientId));
        const doctorNotes = db.find('doctor_notes', n => String(n.patient_user_id) === String(patientId));

        res.json({
            id: patientId,
            profile,
            medical_info: medicalInfo,
            appointments,
            doctor_notes: doctorNotes
        });

    } catch (error) {
        console.error('Get patient details error:', error);
        res.status(500).json({ error: 'Failed to fetch patient details' });
    }
});

// Update patient clinical record / edit patient metrics (Doctor only)
app.put('/api/patients/:id', authenticateToken, requireRole('doctor'), (req, res) => {
    try {
        const patientId = Number(req.params.id) || req.params.id;
        const doctorId = req.user.id;

        // Verify linkage
        const linkage = db.findOne('patients', p => String(p.patient_user_id) === String(patientId) && String(p.doctor_id) === String(doctorId));
        if (!linkage) {
            return res.status(403).json({ error: 'Access denied: Patient is not under your care' });
        }

        const {
            full_name, age, gender, phone, emergency_contact, caregiver_name, caregiver_phone, // profile fields
            diagnosis_stage, medications, allergies, notes,                                    // medical_info fields
            newNote,                                                                           // Optional note creation
            newAppointment                                                                     // { date, notes }
        } = req.body;

        // Update Profile
        db.update('profiles', 'id', patientId, {
            full_name, age, gender, phone, emergency_contact, caregiver_name, caregiver_phone
        });

        // Update Medical Info
        db.update('medical_info', 'patient_user_id', patientId, {
            diagnosis_stage, medications, allergies, notes
        });

        // Insert new Doctor Note if provided
        if (newNote && newNote.trim() !== '') {
            db.insert('doctor_notes', {
                patient_user_id: patientId,
                doctor_id: doctorId,
                note: newNote.trim(),
                created_at: new Date().toISOString()
            });
        }

        // Insert new Appointment if provided
        if (newAppointment && newAppointment.date) {
            db.insert('appointments', {
                patient_user_id: patientId,
                doctor_id: doctorId,
                date: newAppointment.date,
                notes: newAppointment.notes || ''
            });
        }

        res.json({ message: 'Patient clinical details successfully updated' });

    } catch (error) {
        console.error('Update patient details error:', error);
        res.status(500).json({ error: 'Failed to update patient records' });
    }
});

// Delete doctor note (Doctor only, convenient for clinical dashboard)
app.delete('/api/patients/:patient_id/notes/:note_id', authenticateToken, requireRole('doctor'), (req, res) => {
    try {
        const { patient_id, note_id } = req.params;
        const doctorId = req.user.id;

        const linkage = db.findOne('patients', p => String(p.patient_user_id) === String(patient_id) && String(p.doctor_id) === String(doctorId));
        if (!linkage) {
            return res.status(403).json({ error: 'Access denied' });
        }

        db.delete('doctor_notes', 'id', note_id);
        res.json({ message: 'Doctor note deleted' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete note' });
    }
});

// Delete appointment (Doctor only)
app.delete('/api/patients/:patient_id/appointments/:apt_id', authenticateToken, requireRole('doctor'), (req, res) => {
    try {
        const { patient_id, apt_id } = req.params;
        const doctorId = req.user.id;

        const linkage = db.findOne('patients', p => String(p.patient_user_id) === String(patient_id) && String(p.doctor_id) === String(doctorId));
        if (!linkage) {
            return res.status(403).json({ error: 'Access denied' });
        }

        db.delete('appointments', 'id', apt_id);
        res.json({ message: 'Appointment deleted' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete appointment' });
    }
});

// -------------------------------------------------------------
// Reminders Endpoints (Patient-only CRUD, Doctor read-only)
// -------------------------------------------------------------

// Get reminders
app.get('/api/reminders', authenticateToken, (req, res) => {
    try {
        let patientId = req.user.id;

        if (req.user.role === 'doctor') {
            const queryPatientId = req.query.patient_id;
            if (!queryPatientId) {
                return res.status(400).json({ error: 'patient_id parameter required for doctor query' });
            }
            // Verify doctor link
            const linkage = db.findOne('patients', p => String(p.patient_user_id) === String(queryPatientId) && String(p.doctor_id) === String(req.user.id));
            if (!linkage) {
                return res.status(403).json({ error: 'Access denied to this patient details' });
            }
            patientId = queryPatientId;
        }

        const remindersList = db.find('reminders', r => String(r.patient_user_id) === String(patientId));
        res.json(remindersList);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch reminders' });
    }
});

// Create reminder (Patient only)
app.post('/api/reminders', authenticateToken, requireRole('patient'), (req, res) => {
    try {
        const patientId = req.user.id;
        const { title, description, time, repeat, days } = req.body;

        if (!title || !time) {
            return res.status(400).json({ error: 'Title and time are required' });
        }

        const newReminder = db.insert('reminders', {
            patient_user_id: patientId,
            title,
            description: description || '',
            time, // HH:MM
            repeat: repeat || 'none', // none, daily, weekly
            days: days || [], // Days of the week index (0-6) or abbreviations for weekly repeat
            done_dates: [], // Date strings "YYYY-MM-DD" when patient checked it complete
            created_at: new Date().toISOString()
        });

        res.status(201).json(newReminder);
    } catch (error) {
        console.error('Create reminder error:', error);
        res.status(500).json({ error: 'Failed to create reminder' });
    }
});

// Update reminder (e.g. check/uncheck as done or modify details, Patient only)
app.put('/api/reminders/:id', authenticateToken, requireRole('patient'), (req, res) => {
    try {
        const reminderId = Number(req.params.id) || req.params.id;
        const patientId = req.user.id;

        const reminder = db.findOne('reminders', r => String(r.id) === String(reminderId) && String(r.patient_user_id) === String(patientId));
        if (!reminder) {
            return res.status(404).json({ error: 'Reminder not found or access denied' });
        }

        const { title, description, time, repeat, days, done_dates } = req.body;

        const updated = db.update('reminders', 'id', reminderId, {
            title: title !== undefined ? title : reminder.title,
            description: description !== undefined ? description : reminder.description,
            time: time !== undefined ? time : reminder.time,
            repeat: repeat !== undefined ? repeat : reminder.repeat,
            days: days !== undefined ? days : reminder.days,
            done_dates: done_dates !== undefined ? done_dates : reminder.done_dates
        });

        res.json(updated);
    } catch (error) {
        console.error('Update reminder error:', error);
        res.status(500).json({ error: 'Failed to update reminder' });
    }
});

// Delete reminder (Patient only)
app.delete('/api/reminders/:id', authenticateToken, requireRole('patient'), (req, res) => {
    try {
        const reminderId = Number(req.params.id) || req.params.id;
        const patientId = req.user.id;

        // Direct fetch to verify ownership
        const reminder = db.findOne('reminders', r => String(r.id) === String(reminderId) && String(r.patient_user_id) === String(patientId));
        if (!reminder) {
            return res.status(404).json({ error: 'Reminder not found or access denied' });
        }

        db.delete('reminders', 'id', reminderId);
        res.json({ message: 'Reminder successfully removed' });
    } catch (error) {
        res.status(500).json({ error: 'Failed to delete reminder' });
    }
});

// Start listening
app.listen(PORT, () => {
    console.log(`En thagaval/my data backend running http://localhost:${PORT}`);
});
