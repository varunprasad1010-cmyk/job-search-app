import { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity,
  FlatList, Linking, ActivityIndicator, SafeAreaView, Alert,
  StatusBar
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API = 'http://192.168.1.37:5000';

export default function App() {
  const [jobs, setJobs] = useState([]);
  const [saved, setSaved] = useState([]);
  const [search, setSearch] = useState('developer');
  const [loading, setLoading] = useState(false);
  const [token, setToken] = useState(null);
  const [view, setView] = useState('jobs');
  const [showAuth, setShowAuth] = useState(false);
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    AsyncStorage.getItem('token').then(t => {
      if (t) { setToken(t); fetchSaved(t); }
    });
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/jobs?search=${search}&location=in`);
      const data = await res.json();
      setJobs(data);
    } catch {
      Alert.alert('Error', 'Failed to fetch jobs');
    }
    setLoading(false);
  };

  const fetchSaved = async (tok) => {
    const t = tok || token;
    if (!t) return;
    try {
      const res = await fetch(`${API}/api/jobs/saved`, {
        headers: { Authorization: `Bearer ${t}` }
      });
      const data = await res.json();
      setSaved(data);
    } catch {}
  };

  const handleAuth = async () => {
    try {
      const url = isSignup ? `${API}/api/auth/signup` : `${API}/api/auth/login`;
      const body = isSignup ? { name, email, password } : { email, password };
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Auth failed');
      await AsyncStorage.setItem('token', data.token);
      setToken(data.token);
      setShowAuth(false);
      fetchSaved(data.token);
      Alert.alert('Success', 'Logged in!');
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  };

  const logout = async () => {
    await AsyncStorage.removeItem('token');
    setToken(null);
    setSaved([]);
    setView('jobs');
  };

  const saveJob = async (job) => {
    if (!token) return Alert.alert('Login required', 'Please login first');
    try {
      await fetch(`${API}/api/jobs/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(job)
      });
      fetchSaved();
      Alert.alert('Saved', 'Job saved!');
    } catch {
      Alert.alert('Error', 'Failed to save');
    }
  };

  const unsaveJob = async (id) => {
    try {
      await fetch(`${API}/api/jobs/save/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });
      fetchSaved();
    } catch {}
  };

  const renderJob = ({ item }) => (
    <View style={styles.card}>
      <Text style={styles.jobTitle}>{item.title}</Text>
      <Text style={styles.company}>Company: {item.company?.display_name || 'Not specified'}</Text>
      <Text style={styles.jobText}>Location: {item.location?.display_name}</Text>
      <Text style={styles.jobText}>
        Salary: {item.salary_min ? `₹${Math.round(item.salary_min)} - ₹${Math.round(item.salary_max)}` : 'Not specified'}
      </Text>
      {item.description && (
        <Text style={styles.description} numberOfLines={3}>
          {item.description.replace(/<[^>]+>/g, '')}
        </Text>
      )}
      <View style={styles.btnRow}>
        <TouchableOpacity style={styles.applyBtn} onPress={() => Linking.openURL(item.redirect_url)}>
          <Text style={styles.btnText}>Apply Now</Text>
        </TouchableOpacity>
        {view === 'jobs' ? (
          <TouchableOpacity style={styles.saveBtn} onPress={() => saveJob(item)}>
            <Text style={styles.btnText}>Save</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={styles.removeBtn} onPress={() => unsaveJob(item.id)}>
            <Text style={styles.btnText}>Remove</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0f172a" />
      <Text style={styles.title}>Job Search</Text>

      <View style={styles.tabs}>
        <TouchableOpacity style={view === 'jobs' ? styles.tabActive : styles.tab} onPress={() => setView('jobs')}>
          <Text style={styles.tabText}>All Jobs</Text>
        </TouchableOpacity>
        <TouchableOpacity style={view === 'saved' ? styles.tabActive : styles.tab} onPress={() => { if (!token) return Alert.alert('Login required'); setView('saved'); fetchSaved(); }}>
          <Text style={styles.tabText}>Saved ({saved.length})</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.tab} onPress={() => token ? logout() : setShowAuth(true)}>
          <Text style={styles.tabText}>{token ? 'Logout' : 'Login'}</Text>
        </TouchableOpacity>
      </View>

      {view === 'jobs' && (
        <View style={styles.searchRow}>
          <TextInput style={styles.input} value={search} onChangeText={setSearch} placeholder="Search jobs..." placeholderTextColor="#94a3b8" />
          <TouchableOpacity style={styles.searchBtn} onPress={fetchJobs}>
            <Text style={styles.btnText}>Search</Text>
          </TouchableOpacity>
        </View>
      )}

      {loading && <ActivityIndicator size="large" color="#3b82f6" />}

      <FlatList
        data={view === 'jobs' ? jobs : saved}
        keyExtractor={(item, index) => index.toString()}
        renderItem={renderJob}
        ListEmptyComponent={<Text style={{ color: '#94a3b8', textAlign: 'center', marginTop: 20 }}>No jobs found</Text>}
      />

      {showAuth && (
        <View style={styles.modal}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>{isSignup ? 'Sign Up' : 'Login'}</Text>
            {isSignup && <TextInput style={styles.modalInput} placeholder="Name" value={name} onChangeText={setName} placeholderTextColor="#94a3b8" />}
            <TextInput style={styles.modalInput} placeholder="Email" value={email} onChangeText={setEmail} placeholderTextColor="#94a3b8" />
            <TextInput style={styles.modalInput} placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} placeholderTextColor="#94a3b8" />
            <TouchableOpacity style={styles.primaryBtn} onPress={handleAuth}>
              <Text style={styles.btnText}>{isSignup ? 'Sign Up' : 'Login'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setIsSignup(!isSignup)}>
              <Text style={styles.switchText}>{isSignup ? 'Already have account? Login' : 'No account? Sign up'}</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setShowAuth(false)}>
              <Text style={styles.cancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0f172a', padding: 16 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#fff', textAlign: 'center', marginVertical: 12 },
  tabs: { flexDirection: 'row', marginBottom: 12, gap: 6 },
  tab: { flex: 1, padding: 10, borderRadius: 8, backgroundColor: '#1e293b', alignItems: 'center' },
  tabActive: { flex: 1, padding: 10, borderRadius: 8, backgroundColor: '#2563eb', alignItems: 'center' },
  tabText: { color: '#fff', fontWeight: 'bold', fontSize: 13 },
  searchRow: { flexDirection: 'row', marginBottom: 12 },
  input: { flex: 1, backgroundColor: '#fff', padding: 10, borderRadius: 8, fontSize: 15 },
  searchBtn: { backgroundColor: '#2563eb', padding: 12, borderRadius: 8, marginLeft: 8, justifyContent: 'center' },
  card: { backgroundColor: '#1e293b', padding: 16, borderRadius: 12, marginBottom: 12, borderWidth: 1, borderColor: '#334155' },
  jobTitle: { fontSize: 18, fontWeight: 'bold', color: '#fff', marginBottom: 6 },
  company: { color: '#34d399', fontSize: 15, marginBottom: 4, fontWeight: '600' },
  jobText: { color: '#cbd5e1', fontSize: 14, marginBottom: 2 },
  description: { color: '#94a3b8', fontSize: 13, marginTop: 8, lineHeight: 18 },
  btnRow: { flexDirection: 'row', marginTop: 12, gap: 8 },
  applyBtn: { flex: 1, backgroundColor: '#2563eb', padding: 10, borderRadius: 8, alignItems: 'center' },
  saveBtn: { flex: 1, backgroundColor: '#10b981', padding: 10, borderRadius: 8, alignItems: 'center' },
  removeBtn: { flex: 1, backgroundColor: '#ef4444', padding: 10, borderRadius: 8, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  modal: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: 20 },
  modalBox: { backgroundColor: '#1e293b', padding: 24, borderRadius: 12 },
  modalTitle: { color: '#fff', fontSize: 22, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  modalInput: { backgroundColor: '#fff', padding: 10, borderRadius: 8, fontSize: 15, marginBottom: 10 },
  primaryBtn: { backgroundColor: '#2563eb', padding: 12, borderRadius: 8, alignItems: 'center' },
  switchText: { color: '#34d399', textAlign: 'center', marginTop: 12 },
  cancelText: { color: '#ef4444', textAlign: 'center', marginTop: 12 },
});