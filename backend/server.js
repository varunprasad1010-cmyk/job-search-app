require('node:dns/promises').setServers(['8.8.8.8', '1.1.1.1']);
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// 1. MongoDB Connect
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.log('❌ MongoDB Error:', err.message));

// 2. User Model
const User = mongoose.model('User', new mongoose.Schema({
  name: String,
  email: { type: String, unique: true },
  password: String,
  savedJobs: [{ type: mongoose.Schema.Types.Mixed }]
}));

// 3. Auth Middleware
const auth = async (req, res, next) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) return res.status(401).json({ error: 'No token' });
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id);
    next();
  } catch {
    res.status(401).json({ error: 'Invalid token' });
  }
};

// 4. Home
app.get('/', (req, res) => res.send('✅ Backend Running'));

// 5. Signup
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (await User.findOne({ email })) return res.status(400).json({ error: 'Email already exists' });
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed });
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
    res.json({ token, user: { name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(400).json({ error: 'Invalid credentials' });
    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET);
    res.json({ token, user: { name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 7. Search Jobs (Adzuna)
app.get('/api/jobs', async (req, res) => {
  try {
    const search = req.query.search || 'developer';
    const location = req.query.location || 'in';
    const url = `https://api.adzuna.com/v1/api/jobs/${location}/search/1?app_id=${process.env.ADZUNA_APP_ID}&app_key=${process.env.ADZUNA_APP_KEY}&what=${encodeURIComponent(search)}&results_per_page=20`;
    const response = await axios.get(url);
    res.json(response.data.results);
  } catch {
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

// 8. Save Job
app.post('/api/jobs/save', auth, async (req, res) => {
  const job = req.body;
  if (!req.user.savedJobs.find(j => j.id === job.id)) {
    req.user.savedJobs.push(job);
    await req.user.save();
  }
  res.json({ savedJobs: req.user.savedJobs });
});

// 9. Unsave Job
app.delete('/api/jobs/save/:id', auth, async (req, res) => {
  req.user.savedJobs = req.user.savedJobs.filter(j => j.id !== req.params.id);
  await req.user.save();
  res.json({ savedJobs: req.user.savedJobs });
});

// 10. Get Saved Jobs
app.get('/api/jobs/saved', auth, async (req, res) => {
  res.json(req.user.savedJobs);
});

// Start
const PORT = 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Backend running on http://192.168.1.37:${PORT}`);
});