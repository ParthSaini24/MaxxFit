import api from './api';

export const leagueService = {
  getStatus: () => api.get('/league/status'),
  getProgress: () => api.get('/league/progress'),
  getSeason: () => api.get('/league/season'),
  getStats: () => api.get('/league/stats'),
  getLeaderboard: (params) => api.get('/league/leaderboard', { params }),
  getTransactions: (params) => api.get('/league/transactions', { params }),
  getDailySummaries: (params) => api.get('/league/daily-summaries', { params }),
  getEvents: (params) => api.get('/league/events', { params }),
  getHistory: () => api.get('/league/history'),
  dismissIntro: () => api.post('/league/dismiss-intro'),
  manualAdjust: (data) => api.post('/league/manual-adjust', data),
  triggerDailyProcess: (data) => api.post('/league/process-daily', data),
  triggerSeasonReset: (data) => api.post('/league/reset-season', data)
};

export default leagueService;
