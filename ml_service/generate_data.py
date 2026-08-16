import pandas as pd
import numpy as np
import random
import os

def generate_synthetic_plfs_data(num_records=1000, output_file='synthetic_plfs.csv'):
    np.random.seed(42)
    random.seed(42)
    
    # Base data generation
    data = {
        'record_id': [f"PLFS-{i+1:05d}" for i in range(num_records)],
        'enumerator_id': [f"ENUM-{random.randint(1, 10):03d}" for _ in range(num_records)],
        'age': np.random.normal(35, 15, num_records).astype(int), # Mean 35, SD 15
        'household_size': np.random.poisson(4, num_records), # Avg 4
        'income': np.random.lognormal(mean=10, sigma=1, size=num_records).round(2), # Skewed income
        'working_hours': np.random.normal(40, 10, num_records).round(1),
        'employment_status': np.random.choice(['Employed', 'Unemployed', 'Out of Labor Force'], p=[0.5, 0.1, 0.4], size=num_records)
    }
    
    df = pd.DataFrame(data)
    
    # Clip normal data to realistic bounds
    df['age'] = df['age'].clip(0, 100)
    df['working_hours'] = np.where(df['employment_status'] != 'Employed', 0, df['working_hours'])
    df['working_hours'] = df['working_hours'].clip(0, 80)
    df['household_size'] = df['household_size'].clip(1, 15)
    
    # Inject Missing Values (Feature 7)
    missing_indices = np.random.choice(df.index, size=int(num_records * 0.05), replace=False)
    df.loc[missing_indices, 'income'] = np.nan
    
    # Inject Anomalies (Features 8, 9, 10, 11, 12, 14, 15)
    anomaly_indices = np.random.choice(df.index, size=int(num_records * 0.05), replace=False)
    for idx in anomaly_indices:
        anomaly_type = random.choice(['age_high', 'hours_high', 'inconsistent', 'income_extreme'])
        if anomaly_type == 'age_high':
            df.at[idx, 'age'] = random.randint(120, 150)
        elif anomaly_type == 'hours_high':
            df.at[idx, 'working_hours'] = random.randint(120, 168)
            df.at[idx, 'employment_status'] = 'Employed'
        elif anomaly_type == 'inconsistent':
            df.at[idx, 'working_hours'] = 45
            df.at[idx, 'employment_status'] = 'Unemployed'
        elif anomaly_type == 'income_extreme':
            df.at[idx, 'income'] = random.randint(1000000, 5000000)
            
    # Save to CSV
    df.to_csv(output_file, index=False)
    print(f"Generated {num_records} synthetic records with embedded anomalies at {output_file}")

if __name__ == "__main__":
    generate_synthetic_plfs_data()
