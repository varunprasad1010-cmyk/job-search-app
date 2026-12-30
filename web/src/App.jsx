import { useState, useEffect } from 'react';
import axios from 'axios';

const API = 'https://job-taxi.onrender.com';

export default function App() {
  const [jobs, setJobs] = useState([]);
  const [saved, setSaved] = useState([]);
  const [search, setSearch] = useState('developer');
  const [loading, setLoading] = useState(true);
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
      alert('Server is waking up... please try again in 30 seconds');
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
        {/* Header with gradient */}
        <div style={s.header}>
          <h1 style={s.logo}>💼 Job Search</h1>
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
          <button style={view === 'jobs' ? s.tabActive : s.tab} onClick={() => setView('jobs')}>
            🔍 All Jobs
          </button>
          <button
            style={view === 'saved' ? s.tabActive : s.tab}
            onClick={() => {
              if (!token) return alert('Login first');
              setView('saved');
              fetchSaved();
            }}
          >
            ⭐ Saved Jobs ({saved.length})
          </button>
        </div>

        {/* Search */}
        {view === 'jobs' && (
          <div style={s.searchRow}>
            <input
              style={s.input}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search jobs (developer, designer, manager...)"
            />
            <button style={s.searchBtn} onClick={fetchJobs}>Search</button>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div style={s.loadingBox}>
            <div style={s.spinner}></div>
            <p style={s.loadingText}>⏳ Server is waking up... First load takes 30–50 seconds</p>
          </div>
        )}

        {/* Jobs list */}
        {!loading && view === 'jobs' && (
          <div>
            {jobs.map((job, i) => (
              <div key={i} style={s.card}>
                <h3 style={s.jobTitle}>{job.title}</h3>
                <p style={s.company}>🏢 {job.company?.display_name || 'Not specified'}</p>
                <p style={s.text}>📍 {job.location?.display_name}</p>
                <p style={s.text}>
                  💰 {job.salary_min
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
                    Apply Now →
                  </a>
                  <button style={s.saveBtn} onClick={() => saveJob(job)}>⭐ Save Job</button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Saved */}
        {!loading && view === 'saved' && (
          <div>
            {saved.length === 0 && <p style={s.empty}>No saved jobs yet.</p>}
            {saved.map((job, i) => (
              <div key={i} style={s.card}>
                <h3 style={s.jobTitle}>{job.title}</h3>
                <p style={s.company}>🏢 {job.company?.display_name || 'Not specified'}</p>
                <p style={s.text}>📍 {job.location?.display_name}</p>
                <div style={s.btnRow}>
                  <a href={job.redirect_url} target="_blank" rel="noreferrer" style={s.applyBtn}>
                    Apply Now →
                  </a>
                  <button style={s.removeBtn} onClick={() => unsaveJob(job.id)}>🗑 Remove</button>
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
            <h2 style={{ marginTop: 0, textAlign: 'center' }}>
              {isSignup ? 'Create Account' : 'Welcome Back'}
            </h2>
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
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    fontFamily: 'Arial, sans-serif',
    padding: 20,
  },
  container: {
    maxWidth: 900,
    margin: '0 auto',
    background: '#fff',
    borderRadius: 20,
    padding: 30,
    boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    paddingBottom: 20,
    borderBottom: '2px solid #f0f0f0',
  },
  logo: {
    fontSize: 32,
    fontWeight: 'bold',
    background: 'linear-gradient(90deg, #667eea, #764ba2)',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    margin: 0,
  },
  loginBtn: {
    background: 'linear-gradient(135deg, #667eea, #764ba2)',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: 10,
    cursor: 'pointer',
    fontSize: 15,
    fontWeight: 'bold',
  },
  logoutBtn: {
    background: '#6b7280',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: 10,
    cursor: 'pointer',
    fontSize: 15,
  },
  tabs: {
    display: 'flex',
    gap: 10,
    marginBottom: 20,
  },
  tab: {
    background: '#f3f4f6',
    border: 'none',
    padding: '10px 18px',
    borderRadius: 10,
    cursor: 'pointer',
    fontSize: 15,
    color: '#374151',
    fontWeight: '600',
  },
  tabActive: {
    background: 'linear-gradient(135deg, #667eea, #764ba2)',
    color: '#fff',
    border: 'none',
    padding: '10px 18px',
    borderRadius: 10,
    cursor: 'pointer',
    fontSize: 15,
    fontWeight: 'bold',
  },
  searchRow: {
    display: 'flex',
    gap: 10,
    marginBottom: 25,
  },
  input: {
    flex: 1,
    padding: 14,
    fontSize: 16,
    borderRadius: 12,
    border: '2px solid #e5e7eb',
    outline: 'none',
  },
  searchBtn: {
    background: 'linear-gradient(135deg, #667eea, #764ba2)',
    color: '#fff',
    border: 'none',
    padding: '12px 28px',
    borderRadius: 12,
    cursor: 'pointer',
    fontSize: 16,
    fontWeight: 'bold',
  },
  loadingBox: {
    textAlign: 'center',
    padding: 40,
  },
  spinner: {
    width: 50,
    height: 50,
    border: '5px solid #e5e7eb',
    borderTop: '5px solid #667eea',
    borderRadius: '50%',
    margin: '0 auto 15px',
    animation: 'spin 1s linear infinite',
  },
  loadingText: {
    color: '#6b7280',
    fontSize: 15,
  },
  card: {
    background: 'linear-gradient(135deg, #f9fafb, #ffffff)',
    padding: 22,
    marginBottom: 15,
    borderRadius: 16,
    boxShadow: '0 4px 20px rgba(102,126,234,0.1)',
    border: '1px solid #eef2ff',
  },
  jobTitle: {
    margin: '0 0 10px',
    color: '#1f2937',
    fontSize: 22,
    fontWeight: 'bold',
  },
  company: {
    color: '#667eea',
    fontWeight: 'bold',
    margin: '5px 0',
    fontSize: 15,
  },
  text: {
    margin: '4px 0',
    color: '#4b5563',
    fontSize: 14,
  },
  desc: {
    marginTop: 12,
    color: '#6b7280',
    fontSize: 14,
    lineHeight: '22px',
  },
  btnRow: {
    display: 'flex',
    gap: 10,
    marginTop: 18,
  },
  applyBtn: {
    background: 'linear-gradient(135deg, #2563eb, #1e40af)',
    color: '#fff',
    padding: '10px 20px',
    borderRadius: 10,
    textDecoration: 'none',
    fontSize: 14,
    fontWeight: 'bold',
  },
  saveBtn: {
    background: 'linear-gradient(135deg, #10b981, #059669)',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: 10,
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 'bold',
  },
  removeBtn: {
    background: 'linear-gradient(135deg, #ef4444, #dc2626)',
    color: '#fff',
    border: 'none',
    padding: '10px 20px',
    borderRadius: 10,
    cursor: 'pointer',
    fontSize: 14,
    fontWeight: 'bold',
  },
  empty: {
    textAlign: 'center',
    color: '#6b7280',
    fontSize: 16,
    padding: 40,
  },
  overlay: {
    position: 'fixed',
    top: 0, left: 0, right: 0, bottom: 0,
    background: 'rgba(0,0,0,0.6)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 100,
  },
  modal: {
    background: '#fff',
    padding: 35,
    borderRadius: 20,
    width: 340,
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
  },
  modalInput: {
    width: '100%',
    padding: 12,
    marginBottom: 12,
    borderRadius: 10,
    border: '2px solid #e5e7eb',
    boxSizing: 'border-box',
    fontSize: 15,
    outline: 'none',
  },
  primaryBtn: {
    width: '100%',
    background: 'linear-gradient(135deg, #667eea, #764ba2)',
    color: '#fff',
    border: 'none',
    padding: 14,
    borderRadius: 10,
    cursor: 'pointer',
    fontSize: 16,
    fontWeight: 'bold',
  },
  switchText: {
    textAlign: 'center',
    color: '#667eea',
    cursor: 'pointer',
    marginTop: 15,
    fontSize: 14,
    fontWeight: 'bold',
  },
  cancelBtn: {
    width: '100%',
    padding: 10,
    marginTop: 10,
    borderRadius: 10,
    border: '2px solid #e5e7eb',
    background: '#fff',
    cursor: 'pointer',
    fontSize: 14,
  },
};