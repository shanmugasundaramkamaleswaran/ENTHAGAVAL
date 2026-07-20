const API_BASE_URL = 'http://localhost:5001/api';

// Get local token helper
const getHeaders = () => {
    const token = localStorage.getItem('token');
    const headers = {
        'Content-Type': 'application/json',
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
};

// API Fetch Helper
async function request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const config = {
        ...options,
        headers: {
            ...getHeaders(),
            ...(options.headers || {}),
        },
    };

    if (config.body && typeof config.body === 'object') {
        config.body = JSON.stringify(config.body);
    }

    const response = await fetch(url, config);
    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.error || 'Something went wrong');
    }

    return data;
}

export const api = {
    // Auth Operations
    signupDoctor: (payload) => request('/auth/signup-doctor', { method: 'POST', body: payload }),
    login: (payload) => request('/auth/login', { method: 'POST', body: payload }),

    // Patients Operations (Doctor)
    createPatient: (payload) => request('/patients/create', { method: 'POST', body: payload }),
    listPatients: () => request('/patients'),

    // Patient Clinical Detail (Doctor/Patient)
    getPatientDetails: (id) => request(`/patients/${id}`),
    updatePatientDetails: (id, payload) => request(`/patients/${id}`, { method: 'PUT', body: payload }),
    deleteDoctorNote: (patientId, noteId) => request(`/patients/${patientId}/notes/${noteId}`, { method: 'DELETE' }),
    deleteAppointment: (patientId, aptId) => request(`/patients/${patientId}/appointments/${aptId}`, { method: 'DELETE' }),

    // Reminders Operations (Patient)
    listReminders: (patientId) => {
        const qs = patientId ? `?patient_id=${patientId}` : '';
        return request(`/reminders${qs}`);
    },
    createReminder: (payload) => request('/reminders', { method: 'POST', body: payload }),
    updateReminder: (id, payload) => request(`/reminders/${id}`, { method: 'PUT', body: payload }),
    deleteReminder: (id) => request(`/reminders/${id}`, { method: 'DELETE' }),
};
