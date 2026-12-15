// Business Owner endpoints (design.md section 5): dashboard, score configuration (T-B3), staff accounts.
import { api } from './client';

export const ownerApi = {
  dashboard: () => api.get('/dashboard').then((d) => d.dashboard),
  scoreConfig: () => api.get('/score-config'),
  saveCriteria: (criteria) => api.put('/score-config/criteria', { criteria }).then((d) => d.criteria),
  createPathway: (body) => api.post('/score-config/pathways', body).then((d) => d.pathway),
  updatePathway: (id, body) => api.patch(`/score-config/pathways/${id}`, body).then((d) => d.pathway),
  createStaff: (body) => api.post('/users', body).then((d) => d.user),
};

export const money = (cents) => (cents / 100).toLocaleString(undefined, { style: 'currency', currency: 'USD' });
