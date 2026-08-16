import axios from 'axios';
const BASE = 'http://127.0.0.1:5000/api';

export const api = {
  health: () => axios.get(`${BASE}/health`),
  dashboard: () => axios.get(`${BASE}/dashboard`),
  ingest: (record_id, data) => axios.post(`${BASE}/ingest`, { record_id, data }),
  uploadCSV: (file) => {
    const form = new FormData();
    form.append('file', file);
    return axios.post(`${BASE}/upload-csv`, form, { headers: { 'Content-Type': 'multipart/form-data' } });
  },
  exportCSV: () => window.open(`${BASE}/export`, '_blank'),
  sampleCSV: () => window.open(`${BASE}/sample-csv`, '_blank'),
};
