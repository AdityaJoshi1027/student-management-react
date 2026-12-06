/**
 * localStorage persistence for student records.
 *
 * IMPORTANT: localStorage is a browser-only key/value store. It holds a string
 * per origin, has no query language, no indexes, no concurrency control and no
 * access control. It is perfectly fine for a Week 2 demo but it is NOT a
 * production database. Anything a user types here lives only in that one browser
 * profile — clearing site data or opening the site in another browser loses it.
 * Week 3 replaces this with MySQL behind a REST API.
 */

const STORAGE_KEY = 'student-management:records:v1';

/**
 * A small, clearly fictional seed set so the dashboard is not empty on first run.
 * The names, roll numbers, emails and phone numbers are invented.
 */
export const SAMPLE_STUDENTS = [
  {
    id: 'sample-1',
    name: 'Aarti Sharma',
    rollNumber: '24SCSE1010001',
    email: 'aarti.sharma@example.com',
    course: 'B.Tech Computer Science',
    semester: 3,
    phone: '9876543210',
  },
  {
    id: 'sample-2',
    name: 'Rohan Verma',
    rollNumber: '24SCSE1010002',
    email: 'rohan.verma@example.com',
    course: 'B.Tech Information Technology',
    semester: 3,
    phone: '',
  },
  {
    id: 'sample-3',
    name: 'Meera Iyer',
    rollNumber: '24BCA1010005',
    email: 'meera.iyer@example.com',
    course: 'BCA',
    semester: 5,
    phone: '+91 91234 56789',
  },
];

/**
 * Read records from localStorage.
 *
 * Malformed or missing data must never crash the app, so every failure path
 * returns a usable array instead of throwing. If the stored value is present but
 * unparseable we fall back to the seed data rather than silently wiping the
 * user's browser storage.
 *
 * @returns {{records: Array, recovered: boolean, error: string|null}}
 */
export function loadStudents() {
  if (typeof localStorage === 'undefined') {
    return { records: SAMPLE_STUDENTS, recovered: false, error: null };
  }

  let raw;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Private-browsing modes can throw on access.
    return { records: SAMPLE_STUDENTS, recovered: false, error: 'Browser storage is unavailable.' };
  }

  if (raw === null) {
    return { records: SAMPLE_STUDENTS, recovered: false, error: null };
  }

  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {
      records: SAMPLE_STUDENTS,
      recovered: true,
      error: 'Saved data could not be read and was replaced with sample records.',
    };
  }

  if (!Array.isArray(parsed)) {
    return {
      records: SAMPLE_STUDENTS,
      recovered: true,
      error: 'Saved data was not a list and was replaced with sample records.',
    };
  }

  // Drop entries that are not objects, then keep only the fields we know about.
  // This tolerates records written by an older version of the app.
  const records = parsed
    .filter((item) => item && typeof item === 'object')
    .map((item) => ({
      id: String(item.id ?? ''),
      name: String(item.name ?? ''),
      rollNumber: String(item.rollNumber ?? ''),
      email: String(item.email ?? ''),
      course: String(item.course ?? ''),
      semester: Number(item.semester) || '',
      phone: String(item.phone ?? ''),
    }))
    .filter((item) => item.id && item.name && item.rollNumber);

  if (records.length !== parsed.length) {
    return {
      records,
      recovered: true,
      error: 'Some saved records were incomplete and have been skipped.',
    };
  }

  return { records, recovered: false, error: null };
}

/**
 * Write records to localStorage.
 * @returns {{ok: boolean, error: string|null}} ok=false when the quota is full
 *          or storage is blocked; the caller shows this to the user.
 */
export function saveStudents(records) {
  if (typeof localStorage === 'undefined') {
    return { ok: false, error: 'Browser storage is unavailable.' };
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    return { ok: true, error: null };
  } catch (error) {
    const quotaExceeded = error && (error.name === 'QuotaExceededError' || error.code === 22);
    return {
      ok: false,
      error: quotaExceeded
        ? 'Browser storage is full. Delete a record and try again.'
        : 'Could not save to browser storage.',
    };
  }
}
