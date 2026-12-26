import { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'https://job-taxi.onrender.com';

export default function App() {
  const [jobs, setJobs] = useState([]);
  const [saved, setSaved] = useState([]);
  const [search, setSearch] = useState('developer');
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [view, setView] = useState('jobs');
  const [showAuth, setShowAuth] = useState(false);
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/api/jobs?search=${search}&location=in`);
      setJobs(res.data);
    } catch {
      alert('Backend is not reachable');
    }
    setLoading(false);
  };

  const fetchSaved = async (tok = token) => {
    if (!tok) return;
    try {
      const res = await axios.get(`${API}/api/jobs/saved`, {
        headers: { Authorization: `Bearer ${tok}` }
      });
      setSaved(res.data);
    } catch {}
  };

  useEffect(() => { fetchJobs(); }, []);
  useEffect(() => { if (token) fetchSaved(); }, [token]);

  const handleAuth = async () => {
    try {
      const url = isSignup ? `${API}/api/auth/signup` : `${API}/api/auth/login`;
      const body = isSignup ? { name, email, password } : { email, password };
      const res = await axios.post(url, body);
      localStorage.setItem('token', res.data.token);
      setToken(res.data.token);
      setShowAuth(false);
      fetchSaved(res.data.token);
      alert('Success!');
    } catch (err) {
      alert(err.response?.data?.error || 'Auth failed');
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setSaved([]);
    setView('jobs');
  };

  const saveJob = async (job) => {
    if (!token) return alert('Please login first');
    try {
      await axios.post(`${API}/api/jobs/save`, job, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchSaved();
      alert('Job saved!');
    } catch {
      alert('Failed to save');
    }
  };

  const unsaveJob = async (id) => {
    try {
      await axios.delete(`${API}/api/jobs/save/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchSaved();
    } catch {}
  };

  const s = styles;

  return (
    <div style={s.page}>
      <div style={s.container}>
        {/* Header */}
        <div style={s.header}>
          <h1 style={s.logo}>Job Search</h1>
          <div>
            {token ? (
              <button style={s.logoutBtn} onClick={logout}>Logout</button>
            ) : (
              <button style={s.loginBtn} onClick={() => setShowAuth(true)}>Login / Signup</button>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div style={s.tabs}>
          <button
            style={view === 'jobs' ? s.tabActive : s.tab}
            onClick={() => setView('jobs')}
          >
            All Jobs
          </button>
          <button
            style={view === 'saved' ? s.tabActive : s.tab}
            onClick={() => {
              if (!token) return alert('Login first');
              setView('saved');
              fetchSaved();
            }}
          >
            Saved Jobs ({saved.length})
          </button>
        </div>

        {/* Search */}
        {view === 'jobs' && (
          <div style={s.searchRow}>
            <input
              style={s.input}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search jobs..."
            />
            <button style={s.searchBtn} onClick={fetchJobs}>Search</button>
          </div>
        )}

        {loading && <p style={{ textAlign: 'center', color: '#666' }}>Loading jobs...</p>}

        {/* Jobs list */}
        {view === 'jobs' && (
          <div>
            {jobs.map((job, i) => (
              <div key={i} style={s.card}>
                <h3 style={s.jobTitle}>{job.title}</h3>
                <p style={s.company}>Company: {job.company?.display_name || 'Not specified'}</p>
                <p style={s.text}>Location: {job.location?.display_name}</p>
                <p style={s.text}>
                  Salary: {job.salary_min
                    ? `₹${Math.round(job.salary_min)} - ₹${Math.round(job.salary_max)}`
                    : 'Not specified'}
                </p>
                {job.description && (
                  <p style={s.desc}>
                    {job.description.replace(/<[^>]+>/g, '').slice(0, 180)}...
                  </p>
                )}
                <div style={s.btnRow}>
                  <a href={job.redirect_url} target="_blank" rel="noreferrer" style={s.applyBtn}>
                    Apply Now
                  </a>
                  <button style={s.saveBtn} onClick={() => saveJob(job)}>Save Job</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Saved */}
        {view === 'saved' && (
          <div>
            {saved.length === 0 && <p style={{ textAlign: 'center', color: '#666' }}>No saved jobs yet.</p>}
            {saved.map((job, i) => (
              <div key={i} style={s.card}>
                <h3 style={s.jobTitle}>{job.title}</h3>
                <p style={s.company}>Company: {job.company?.display_name || 'Not specified'}</p>
                <p style={s.text}>Location: {job.location?.display_name}</p>
                <div style={s.btnRow}>
                  <a href={job.redirect_url} target="_blank" rel="noreferrer" style={s.applyBtn}>
                    Apply Now
                  </a>
                  <button style={s.removeBtn} onClick={() => unsaveJob(job.id)}>Remove</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Auth Modal */}
      {showAuth && (
        <div style={s.overlay}>
          <div style={s.modal}>
            <h2 style={{ marginTop: 0 }}>{isSignup ? 'Sign Up' : 'Login'}</h2>
            {isSignup && (
              <input style={s.modalInput} placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
            )}
            <input style={s.modalInput} placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input style={s.modalInput} placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <button style={s.primaryBtn} onClick={handleAuth}>{isSignup ? 'Sign Up' : 'Login'}</button>
            <p style={s.switchText} onClick={() => setIsSignup(!isSignup)}>
              {isSignup ? 'Already have account? Login' : 'No account? Sign up'}
            </p>
            <button style={s.cancelBtn} onClick={() => setShowAuth(false)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f4f6f9',
    fontFamily: 'Arial, sans-serif',
  },
  container: {
    maxWidth: 900,
    margin: '0 auto',
    padding: 20,
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  logo: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1f2937',
    margin: 0,
  },
  loginBtn: {
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    padding: '10px 18px',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 15,
  },
  logoutBtn: {
    background: '#6b7280',
    color: '#fff',
    border: 'none',
    padding: '10px 18px',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 15,
  },
  tabs: {
    display: 'flex',
    gap: 10,
    marginBottom: 20,
  },
  tab: {
    background: '#e5e7eb',
    border: 'none',
    padding: '10px 16px',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 15,
    color: '#374151',
  },
  tabActive: {
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    padding: '10px 16px',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 15,
  },
  searchRow: {
    display: 'flex',
    gap: 10,
    marginBottom: 20,
  },
  input: {
    flex: 1,
    padding: 12,
    fontSize: 16,
    borderRadius: 8,
    border: '1px solid #cbd5e1',
    outline: 'none',
  },
  searchBtn: {
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    padding: '12px 24px',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 16,
  },
  card: {
    background: '#ffffff',
    padding: 20,
    marginBottom: 15,
    borderRadius: 12,
    boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
  },
  jobTitle: {
    margin: '0 0 8px',
    color: '#1f2937',
    fontSize: 20,
  },
  company: {
    color: '#059669',
    fontWeight: 'bold',
    margin: '0 0 4px',
  },
  text: {
    margin: '2px 0',
    color: '#4b5563',
  },
  desc: {
    marginTop: 10,
    color: '#6b7280',
    fontSize: 14,
    lineHeight: '20px',
  },
  btnRow: {
    display: 'flex',
    gap: 10,
    marginTop: 15,
  },
  applyBtn: {
    background: '#2563eb',
    color: '#fff',
    padding: '10px 18px',
    borderRadius: 8,
    textDecoration: 'none',
    fontSize: 14,
  },
  saveBtn: {
    background: '#10b981',
    color: '#fff',
    border: 'none',
    padding: '10px 18px',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 14,
  },
  removeBtn: {
    background: '#ef4444',
    color: '#fff',
    border: 'none',
    padding: '10px 18px',
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 14,
  },
  overlay: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    background: 'rgba(0,0,0,0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  modal: {
    background: '#fff',
    padding: 30,
    borderRadius: 12,
    width: 320,
  },
  modalInput: {
    width: '100%',
    padding: 10,
    marginBottom: 12,
    borderRadius: 6,
    border: '1px solid #cbd5e1',
    boxSizing: 'border-box',
    fontSize: 15,
  },
  primaryBtn: {
    width: '100%',
    background: '#2563eb',
    color: '#fff',
    border: 'none',
    padding: 12,
    borderRadius: 8,
    cursor: 'pointer',
    fontSize: 16,
  },
  switchText: {
    textAlign: 'center',
    color: '#2563eb',
    cursor: 'pointer',
    marginTop: 12,
    fontSize: 14,
  },
  cancelBtn: {
    width: '100%',
    padding: 10,
    marginTop: 10,
    borderRadius: 8,
    border: '1px solid #cbd5e1',
    background: '#fff',
    cursor: 'pointer',
  },
};