const mongoose = require('mongoose');

const SurveyRecordSchema = new mongoose.Schema({
  surveyId: { type: String, required: true }, // e.g., 'PLFS-2024'
  enumeratorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  clusterId: { type: String }, // e.g., FSU code
  timestamp: { type: Date, default: Date.now },
  status: { 
    type: String, 
    enum: ['pending', 'flagged', 'cleared'], 
    default: 'pending' 
  },
  data: { type: mongoose.Schema.Types.Mixed, required: true }, // The dynamic survey payload
  anomalyScore: { type: Number, default: 0 },
  anomaliesDetected: [{
    ruleId: { type: mongoose.Schema.Types.ObjectId, ref: 'ValidationRule' },
    description: String,
    severity: String // e.g., 'high', 'medium', 'low'
  }]
});

module.exports = mongoose.model('SurveyRecord', SurveyRecordSchema);
