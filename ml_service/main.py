from fastapi import FastAPI, BackgroundTasks
from pydantic import BaseModel
from ml_models import detector

app = FastAPI(title="Survey Data ML Engine")

class SurveyRecord(BaseModel):
    record_id: str
    data: dict

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "ML Analytics Engine", "model_trained": detector.is_trained}

@app.post("/predict")
def predict_anomalies(record: SurveyRecord):
    # Predict anomalies using Isolation Forest & Statistical checks
    result = detector.predict_record(record.data)
    
    return {
        "record_id": record.record_id, 
        "anomaly_score": result["anomaly_score"], # 0-100 scale
        "risk_level": result["risk_level"], # LOW, MEDIUM, HIGH
        "reasons": result["reasons"], # Explainability
        "flagged": result["flagged"]
    }

@app.post("/train")
def trigger_training(background_tasks: BackgroundTasks):
    background_tasks.add_task(detector.train, 'synthetic_plfs.csv')
    return {"status": "Training started in background"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
