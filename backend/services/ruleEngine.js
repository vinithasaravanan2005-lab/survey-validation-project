const ValidationRule = require('../models/ValidationRule');

/**
 * Validates a survey record against all active hard and soft rules.
 * @param {Object} surveyData The dynamic payload of the survey
 * @param {Array} rules Array of ValidationRule objects
 * @returns {Array} Array of detected anomalies
 */
function getActiveRules() {
  // In a real app, this queries MongoDB ValidationRule collection.
  // We provide the comprehensive requested checks here.
  return [
    { _id: '1', name: 'Age check', type: 'hard', condition: '${age} < 0 || ${age} > 120', errorMessage: 'Invalid age detected' },
    { _id: '2', name: 'Income missing', type: 'hard', condition: '${income} == null', errorMessage: 'Missing income value' },
    { _id: '3', name: 'Working hours check', type: 'hard', condition: '${working_hours} < 0 || ${working_hours} > 100', errorMessage: 'Unrealistic working hours' },
    { _id: '4', name: 'Household size check', type: 'hard', condition: '${household_size} < 1 || ${household_size} > 30', errorMessage: 'Unrealistic household size' },
    { _id: '5', name: 'Employment consistency', type: 'hard', condition: '${employment_status} == "Unemployed" && ${working_hours} > 0', errorMessage: 'Unemployed but has working hours' }
  ];
}

/**
 * Validates a survey record against all active hard and soft rules.
 * @param {Object} surveyData The dynamic payload of the survey
 * @returns {Array} Array of detected anomalies
 */
function evaluateRules(surveyData) {
  const anomalies = [];
  const rules = getActiveRules();

  for (const rule of rules) {
    if (rule.type === 'hard' || rule.type === 'soft') {
      try {
        let conditionExpression = rule.condition;
        
        // Replace all ${var} with surveyData.var checking for null
        for (const key in surveyData) {
            const regex = new RegExp(`\\$\\{${key}\\}`, 'g');
            let val = surveyData[key];
            if (val === null || val === undefined || Number.isNaN(val)) val = 'null';
            else if (typeof val === 'string') val = `"${val}"`;
            conditionExpression = conditionExpression.replace(regex, val);
        }
        
        // Clean up remaining unreplaced vars
        conditionExpression = conditionExpression.replace(/\$\{([^}]+)\}/g, 'null');

        const isViolated = eval(conditionExpression);

        if (isViolated) {
          anomalies.push({
            ruleId: rule._id,
            description: rule.errorMessage || `Violated rule: ${rule.name}`,
            severity: rule.type === 'hard' ? 'high' : 'medium'
          });
        }
      } catch (err) {
        console.error(`Error evaluating rule ${rule.name}:`, err);
      }
    }
  }

  return anomalies;
}

module.exports = {
  evaluateRules
};
