import { useEffect, useMemo, useRef, useState } from 'react';
import StudentForm from './components/StudentForm.jsx';
import StudentTable from './components/StudentTable.jsx';
import ConfirmDialog from './components/ConfirmDialog.jsx';
import Toolbar from './components/Toolbar.jsx';
import {
  emptyStudent,
  normaliseStudent,
  validateStudent,
  createStudentId,
} from './data/model.js';
import { loadStudents, saveStudents } from './data/storage.js';
import './App.css';

/**
 * Application shell: owns all student state and the CRUD handlers.
 *
 * State
 *   records       array        every stored student (the source of truth)
 *   query         string       current search text
 *   formValues    object       the record being created or edited
 *   formErrors    object       field -> message
 *   editingId     string|null  null means the form is in "create" mode
 *   pendingDelete object|null  record awaiting confirmation
 *   notice        object|null  { tone: 'success'|'error', text } for the status bar
 */
export default function App() {
  // Read storage exactly once via a lazy state initialiser. Passing the function
  // (not its result) means React calls it on the first render only, so a refresh
  // or re-render never re-reads localStorage.
  const [initialLoad] = useState(loadStudents);

  const [records, setRecords] = useState(initialLoad.records);
  const [query, setQuery] = useState('');
  const [formValues, setFormValues] = useState(emptyStudent);
  const [formErrors, setFormErrors] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [notice, setNotice] = useState(() =>
    initialLoad.error ? { tone: 'error', text: initialLoad.error } : null
  );
  const [storageWarning, setStorageWarning] = useState(null);

  // Persist on every change. Doing this in an effect (rather than inside each
  // handler) means one code path covers add, edit and delete.
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    const result = saveStudents(records);
    setStorageWarning(result.ok ? null : result.error);
  }, [records]);

  // Clear the status message after a few seconds so it does not linger.
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  /* ----------------------------- derived data ----------------------------- */

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return records;
    return records.filter((student) =>
      [student.name, student.rollNumber, student.email].some((value) =>
        String(value).toLowerCase().includes(needle)
      )
    );
  }, [records, query]);

  const stats = useMemo(() => {
    const courses = new Set(records.map((student) => student.course).filter(Boolean));
    const semesterSum = records.reduce((sum, student) => {
      const value = Number(student.semester);
      return sum + (Number.isFinite(value) ? value : 0);
    }, 0);
    return {
      total: records.length,
      courses: courses.size,
      avgSemester: records.length ? (semesterSum / records.length).toFixed(1) : '—',
    };
  }, [records]);

  /* ------------------------------- handlers ------------------------------- */

  function handleFieldChange(fieldName, value) {
    setFormValues((current) => ({ ...current, [fieldName]: value }));
    // Clear this field's error as soon as the user starts fixing it, so the form
    // stops shouting about a field they are already editing.
    setFormErrors((current) => {
      if (!current[fieldName]) return current;
      const next = { ...current };
      delete next[fieldName];
      return next;
    });
  }

  function handleSubmit(event) {
    event.preventDefault();

    const normalised = normaliseStudent(formValues);
    const errors = validateStudent(normalised, records, editingId);
    setFormErrors(errors);

    if (Object.keys(errors).length > 0) {
      // Move focus to the first invalid control so keyboard users are not stranded.
      const firstField = Object.keys(errors)[0];
      const element = document.getElementById(`field-${firstField}`);
      if (element) element.focus();
      return;
    }

    if (editingId) {
      setRecords((current) =>
        current.map((student) =>
          student.id === editingId ? { ...student, ...normalised } : student
        )
      );
      setNotice({ tone: 'success', text: `${normalised.name} was updated.` });
      setEditingId(null);
    } else {
      const created = { id: createStudentId(), ...normalised };
      setRecords((current) => [created, ...current]);
      setNotice({ tone: 'success', text: `${normalised.name} was registered.` });
    }

    setFormValues(emptyStudent());
    setFormErrors({});
  }

  function handleEdit(student) {
    setEditingId(student.id);
    setFormValues({
      name: student.name,
      rollNumber: student.rollNumber,
      email: student.email,
      course: student.course,
      semester: student.semester,
      phone: student.phone,
    });
    setFormErrors({});
    setNotice(null);
    // Bring the form into view so the user sees what they are editing.
    const form = document.querySelector('.form');
    if (form) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function handleCancelEdit() {
    setEditingId(null);
    setFormValues(emptyStudent());
    setFormErrors({});
  }

  function handleRequestDelete(student) {
    setPendingDelete(student);
  }

  function handleConfirmDelete() {
    if (!pendingDelete) return;
    setRecords((current) => current.filter((student) => student.id !== pendingDelete.id));
    setNotice({ tone: 'success', text: `${pendingDelete.name} was deleted.` });
    // If the deleted record was being edited, leave edit mode.
    if (editingId === pendingDelete.id) {
      handleCancelEdit();
    }
    setPendingDelete(null);
  }

  /* -------------------------------- render -------------------------------- */

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-header__inner">
          <div className="brand">
            <span className="brand__mark" aria-hidden="true">
              SM
            </span>
            <div>
              <h1 className="brand__title">Student Management</h1>
              <p className="brand__subtitle">Registration &amp; records · Week 2</p>
            </div>
          </div>
          <p className="storage-note">
            Data is saved in this browser only
            <span className="storage-note__detail">localStorage, no server</span>
          </p>
        </div>
      </header>

      <main className="app-main">
        <Toolbar
          query={query}
          onQueryChange={setQuery}
          total={stats.total}
          shown={filtered.length}
          courses={stats.courses}
          avgSemester={stats.avgSemester}
        />

        {notice && (
          <p className={`notice notice--${notice.tone}`} role="status">
            {notice.text}
          </p>
        )}

        {storageWarning && (
          <p className="notice notice--error" role="alert">
            {storageWarning}
          </p>
        )}

        <div className="layout">
          <div className="layout__form">
            <StudentForm
              values={formValues}
              errors={formErrors}
              mode={editingId ? 'edit' : 'create'}
              onChange={handleFieldChange}
              onSubmit={handleSubmit}
              onCancel={handleCancelEdit}
            />
          </div>

          <div className="layout__list">
            <StudentTable
              students={filtered}
              totalCount={records.length}
              onEdit={handleEdit}
              onDelete={handleRequestDelete}
            />
          </div>
        </div>
      </main>

      <footer className="app-footer">
        <p>
          React + Vite · records persist in <code>localStorage</code> · not a production
          database
        </p>
      </footer>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this student?"
        message={
          pendingDelete
            ? `${pendingDelete.name} (${pendingDelete.rollNumber}) will be removed from this browser. This cannot be undone.`
            : ''
        }
        confirmLabel="Delete student"
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  );
}
