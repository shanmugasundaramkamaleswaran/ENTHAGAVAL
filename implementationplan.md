Alzheimer's Care App — Plan
A warm, friendly web app where doctors manage patient medical records and patients view their info, set reminders, and play a memory game.

Roles & Auth
Lovable Cloud for backend (auth + database).

Email/password login only. Two roles: doctor and patient.

Roles stored in a dedicated user_roles table with a has_role() security-definer function (never on profiles).

Single /auth page with a role toggle (Doctor / Patient sign-in). Sign-up is doctor-only from that page; patient accounts are created by the doctor (doctor sets patient's email + temporary password, patient uses those to sign in).

Pages
/auth — sign in / doctor sign-up.

/ (patient home, protected) — patient's own dashboard: profile card, medical info, doctor notes/next appointment, today's reminders, and quick link to memory game. Read-only for medical fields; patient can only add/edit reminders.

/doctor (doctor home, protected) — list of the doctor's patients, "Add patient" button, click a patient to open their record editor (basic profile, medical info, notes, appointments).

/game — easy memory match card game (emoji pairs, 4×3 grid, move counter, restart). Client-only, no scoring persistence.

Data Model (Lovable Cloud)
profiles (id → auth.users, full_name, age, gender, phone, emergency_contact, caregiver_name, caregiver_phone)

user_roles (user_id, role: 'doctor' | 'patient') + has_role() function

patients (id, patient_user_id, doctor_id, created_at) — links doctor↔patient

medical_info (patient_user_id, diagnosis_stage, medications jsonb, allergies, notes)

appointments (id, patient_user_id, doctor_id, date, notes)

doctor_notes (id, patient_user_id, doctor_id, note, created_at)

reminders (id, patient_user_id, title, description, time, repeat: 'none'|'daily'|'weekly', days jsonb, done_dates jsonb, created_at) — created only by the patient

RLS:

Patients: SELECT own rows across all tables; INSERT/UPDATE/DELETE only on their own reminders.

Doctors: full CRUD on records for patients they own (via patients link); can create patient auth users through a server function using admin client.

Server functions
createPatient — doctor-only; uses admin client to create auth user, insert into profiles, user_roles (patient), and patients link. Returns the temp credentials to display once.

listMyPatients (doctor) / getMyRecord (patient) — through requireSupabaseAuth.

Memory Game
6 pairs of large friendly emoji cards, flip animation, "You did it!" celebration on completion, restart button. Big tap targets, high contrast text — suitable for elderly users.

Design (Warm & Friendly)Design (Warm & Friendly)

Palette: soft cream background oklch(0.97 0.02 80), warm terracotta primary oklch(0.68 0.14 40), sage accent oklch(0.75 0.08 150), deep brown foreground.

Fonts (via @fontsource): Fraunces for headings (rounded, warm), Nunito for body.

Rounded-2xl cards, generous padding, large 18–20px body text, big buttons, soft shadows. Friendly Lucide icons.

Semantic tokens defined in src/styles.css; no hardcoded colors in components.

Technical notes

TanStack Start routes: /auth, /_authenticated/index (patient home — role-checked), /_authenticated/doctor, /_authenticated/doctor/patients/$id, /game.

Root route redirects based on role after login (doctor → /doctor, patient → /).

Reminders shown for "today" based on repeat rules; patient can check them off (stored per-date in done_dates).