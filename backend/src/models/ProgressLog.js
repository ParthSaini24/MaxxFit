const mongoose = require('mongoose');

const progressLogSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: Date,
    default: Date.now,
    required: true
  },
  weight: {
    type: Number,
    required: true
  },
  measurements: {
    chest: { type: Number },
    waist: { type: Number },
    hips: { type: Number },
    arms: { type: Number },
    thighs: { type: Number }
  },
  photoUrl: {
    type: String
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('ProgressLog', progressLogSchema);
