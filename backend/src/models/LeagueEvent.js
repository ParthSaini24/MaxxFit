const mongoose = require('mongoose');

const leagueEventSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  date: {
    type: String,
    required: true // YYYY-MM-DD
  },
  type: {
    type: String,
    enum: ['promotion', 'demotion'],
    required: true
  },
  oldLeagueId: {
    type: String,
    required: true
  },
  newLeagueId: {
    type: String,
    required: true
  },
  xpAtEvent: {
    type: Number,
    required: true
  },
  reason: {
    type: String,
    default: ''
  },
  season: {
    type: Number,
    required: true
  }
}, {
  timestamps: true
});

leagueEventSchema.index({ user: 1, date: 1 });
leagueEventSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('LeagueEvent', leagueEventSchema);
