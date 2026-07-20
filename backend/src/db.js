import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.join(__dirname, '../db.json');

const defaultDb = {
    users: [],       // { id, email, passwordHash }
    profiles: [],     // { id, full_name, age, gender, phone, emergency_contact, caregiver_name, caregiver_phone }
    user_roles: [],   // { user_id, role }
    patients: [],     // { id, patient_user_id, doctor_id, created_at }
    medical_info: [], // { patient_user_id, diagnosis_stage, medications, allergies, notes }
    appointments: [], // { id, patient_user_id, doctor_id, date, notes }
    doctor_notes: [], // { id, patient_user_id, doctor_id, note, created_at }
    reminders: []     // { id, patient_user_id, title, description, time, repeat, days, done_dates, created_at }
};

// Helper: load the database from file
function loadDb() {
    try {
        if (!fs.existsSync(dbPath)) {
            saveDb(defaultDb);
            return JSON.parse(JSON.stringify(defaultDb));
        }
        const data = fs.readFileSync(dbPath, 'utf8');
        return JSON.parse(data);
    } catch (err) {
        console.error('Error loading database, returning default:', err);
        return JSON.parse(JSON.stringify(defaultDb));
    }
}

// Helper: save the database to file
function saveDb(data) {
    try {
        fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf8');
    } catch (err) {
        console.error('Error saving database:', err);
    }
}

const db = {
    // Read operations
    getCollection: (table) => {
        const data = loadDb();
        return data[table] || [];
    },

    getById: (table, id) => {
        const list = db.getCollection(table);
        // Convert to string fallback or check both string and number
        return list.find(item => String(item.id) === String(id) || String(item.user_id) === String(id) || String(item.patient_user_id) === String(id));
    },

    // Generic filters
    find: (table, predicate) => {
        const list = db.getCollection(table);
        return list.filter(predicate);
    },

    findOne: (table, predicate) => {
        const list = db.getCollection(table);
        return list.find(predicate);
    },

    // Write operations
    insert: (table, row) => {
        const dbData = loadDb();
        if (!dbData[table]) {
            dbData[table] = [];
        }

        // Standard auto-increment for numeric id (if not provided)
        if (!row.id && table !== 'profiles' && table !== 'user_roles' && table !== 'medical_info') {
            const ids = dbData[table].map(item => Number(item.id) || 0);
            row.id = ids.length > 0 ? Math.max(...ids) + 1 : 1;
        }

        dbData[table].push(row);
        saveDb(dbData);
        return row;
    },

    update: (table, matchKey, matchVal, newFields) => {
        const dbData = loadDb();
        const list = dbData[table] || [];
        let updatedRow = null;

        dbData[table] = list.map(item => {
            if (String(item[matchKey]) === String(matchVal)) {
                updatedRow = { ...item, ...newFields };
                return updatedRow;
            }
            return item;
        });

        if (updatedRow) {
            saveDb(dbData);
        }
        return updatedRow;
    },

    delete: (table, matchKey, matchVal) => {
        const dbData = loadDb();
        const list = dbData[table] || [];
        const initialLen = list.length;
        dbData[table] = list.filter(item => String(item[matchKey]) !== String(matchVal));

        if (dbData[table].length !== initialLen) {
            saveDb(dbData);
            return true;
        }
        return false;
    }
};

export default db;
