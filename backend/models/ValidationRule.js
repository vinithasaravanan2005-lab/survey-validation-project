const mongoose = require('mongoose');

const ValidationRuleSchema = new mongoose.Schema({
  name: { type: String, required: true },
  surveyId: { type: String, required: true }, // Applicable survey
  type: { 
    type: String, 
    enum: ['hard', 'soft', 'probabilistic'], 
    required: true 
  },
  condition: { type: String, required: true }, // The expression or ML reference
  errorMessage: { type: String },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
});

module.exports = mongoose.model('ValidationRule', ValidationRuleSchema);
