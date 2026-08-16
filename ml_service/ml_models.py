import pandas as pd
import numpy as np
from sklearn.ensemble import IsolationForest
from sklearn.preprocessing import StandardScaler
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
import pickle
import os

MODEL_PATH = 'anomaly_model.pkl'
FEATURES = ['age', 'household_size', 'income', 'working_hours']

class SurveyAnomalyDetector:
    def __init__(self):
        self.pipeline = Pipeline([
            ('imputer', SimpleImputer(strategy='median')), # Preprocessing (Feature 5, 7)
            ('scaler', StandardScaler()),
            ('model', IsolationForest(contamination=0.05, random_state=42)) # Isolation Forest (Feature 14)
        ])
        self.is_trained = False

    def train(self, csv_path):
        df = pd.read_csv(csv_path)
        X = df[FEATURES]
        self.pipeline.fit(X)
        self.is_trained = True
        
        # Save model
        with open(MODEL_PATH, 'wb') as f:
            pickle.dump(self.pipeline, f)
        print("Model trained and saved.")

    def load_model(self):
        if os.path.exists(MODEL_PATH):
            with open(MODEL_PATH, 'rb') as f:
                self.pipeline = pickle.load(f)
            self.is_trained = True

    def predict_record(self, record_data):
        if not self.is_trained:
            self.load_model()
            
        if not self.is_trained:
            return {"anomaly_score": 0, "risk_level": "LOW", "reasons": ["Model not trained"]}

        # Convert dict to DataFrame
        df = pd.DataFrame([record_data])
        
        # Ensure all features exist
        for f in FEATURES:
            if f not in df.columns:
                df[f] = np.nan
                
        X = df[FEATURES]
        
        # Get raw decision function score (higher is more normal, lower is more anomalous)
        # Isolation Forest score ranges typically from -0.5 to 0.5. We will normalize to 0-100 risk.
        raw_score = self.pipeline.decision_function(X)[0]
        
        # Map raw score to 0-100 Risk Score (Feature 16)
        # Assuming typical range is [-0.2, 0.2]. Anomalies are negative.
        # So we want negative to map to high risk (100) and positive to low risk (0).
        risk_score = 50 - (raw_score * 250)
        risk_score = max(0, min(100, int(risk_score)))
        
        # Risk Classification (Feature 17)
        if risk_score > 75:
            risk_level = "HIGH"
        elif risk_score > 40:
            risk_level = "MEDIUM"
        else:
            risk_level = "LOW"
            
        # Explainability (Feature 18) - Statistical Anomaly Detection (Feature 15)
        reasons = []
        if risk_level in ["MEDIUM", "HIGH"]:
            # Simple statistical explainability: check which feature is far from the mean
            imputer = self.pipeline.named_steps['imputer']
            scaler = self.pipeline.named_steps['scaler']
            X_imputed = imputer.transform(X)
            X_scaled = scaler.transform(X_imputed)[0]
            
            for idx, feature in enumerate(FEATURES):
                z_score = abs(X_scaled[idx])
                if z_score > 2.5:
                    reasons.append(f"{feature} is statistically anomalous (Z-score > 2.5)")
                    
            if not reasons:
                reasons.append("Complex multi-dimensional anomaly detected by Isolation Forest")

        return {
            "anomaly_score": risk_score,
            "risk_level": risk_level,
            "reasons": reasons,
            "flagged": risk_level == "HIGH"
        }

# Singleton instance
detector = SurveyAnomalyDetector()
