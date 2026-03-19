# SENTINEL-AI — Product Requirements Document
**Security ENforcement and Threat Intelligence Network with Layered AI**

Version: 1.0
Status: Active Development
Target: Cybersecurity & Ethical Hacking Hackathon
Primary Audience: Organizations of National Importance (ISRO, BARC, DRDO, Defence establishments)

---

## Table of Contents

1. Product Overview
2. Problem Statement
3. Target Users
4. Threat Model — Personas
5. System Architecture
6. Data Sources
7. Data Engineering Pipeline (Cleaning + Feature Engineering)
8. ML Detection Engine
9. Alert & Response Engine
10. Dashboard & Frontend
11. Database Design
12. Tech Stack & Project Folder Structure
13. Feature Inventory
14. Phased Build Plan
15. Privacy & Compliance
16. Non-Functional Requirements
17. Assumptions & Constraints

---

## 1. Product Overview

SENTINEL-AI is an AI-driven insider threat detection system designed for organizations handling sensitive national data. It continuously monitors structured activity data — login records, system access patterns, communication metadata, physical access logs — and uses a layered machine learning pipeline to detect anomalous behavior, assign risk scores, and surface actionable alerts through a real-time interactive dashboard.

The system is built to be general-purpose and organization-agnostic, with configuration options that allow any organization — from a corporate enterprise to a national research lab — to onboard their data sources and define their own clearance tiers, risk thresholds, and response playbooks.

---

## 2. Problem Statement

Modern organizations, especially those of national importance, face a critical and growing security risk from insider threats — malicious employees, negligent staff, and compromised accounts. Traditional rule-based security systems generate excessive false positives, miss subtle behavioral anomalies, and cannot adapt to evolving attack patterns. There is a need for an intelligent system that:

- Analyzes raw log data in real time and at scale
- Builds individualized behavioral baselines per employee
- Detects deviations from those baselines using machine learning
- Maps detected behaviors to known threat frameworks (MITRE ATT&CK)
- Surfaces explainable, actionable alerts to security analysts
- Reduces false positives through contextual understanding

---

## 3. Target Users

### Primary Users

**SOC Analyst (Security Operations Center)**
The day-to-day operator of the dashboard. Reviews alerts, investigates user timelines, confirms or dismisses threats, and triggers response playbooks. Needs a fast, clean interface with enough context to make decisions without switching tools.

**Security Officer / CISO**
Reviews aggregate threat trends, organization-wide risk posture, and high-severity escalations. Needs summary views and exportable reports.

**System Administrator**
Configures data source integrations, manages user roster and clearance levels, sets thresholds, and manages role-based access to the dashboard itself.

### Secondary Users

**Incident Response Team**
Receives escalated critical alerts with full evidence packages for forensic investigation.

---

## 4. Threat Model — Personas

The system is designed to detect three distinct insider threat archetypes. All features, models, and alerts map back to at least one of these.

### Persona 1 — The Malicious Insider
An employee who intentionally exfiltrates or sabotages sensitive data.

Detection signals: bulk file downloads at unusual hours, access to classified projects outside their clearance scope, printing sensitive documents near resignation date, connecting unauthorized USB devices, forwarding large volumes of email to external addresses.

### Persona 2 — The Negligent Insider
An employee who accidentally creates a security risk through poor hygiene.

Detection signals: repeated failed login attempts, use of unauthorized devices, misconfigured access controls on shared resources, sharing credentials, accessing production systems without authorization.

### Persona 3 — The Compromised Insider
A legitimate user whose credentials or device have been taken over by an external attacker. Critical for orgs like DRDO and ISRO which are targeted by state-sponsored APT groups.

Detection signals: impossible travel (login from two geographically distant locations within a short window), concurrent sessions from multiple IPs, behavioral drift from established baseline (access patterns change suddenly), login from a new device or unknown location.

---

## 5. System Architecture

The system is organized into five sequential layers. Data flows from ingestion through processing, detection, alerting, and back into retraining via analyst feedback.

```
Layer 1 — Data Ingestion
  Raw logs from login systems, file servers, network telemetry, physical access

Layer 2 — Data Engineering Pipeline
  Normalization → Feature Engineering → Baseline Building → Risk Signal Extraction

Layer 3 — AI Detection Engine
  Tier 1 (Real-Time): Isolation Forest
  Tier 2 (Deep Analysis): Autoencoder, DBSCAN, XGBoost, LSTM (Phase 2)

Layer 4 — Alert & Response Engine
  Severity routing → SHAP explainability → Playbook engine → Dashboard delivery

Layer 5 — Feedback & Retraining Loop
  Analyst confirms/dismisses → labels dataset → retraining pipeline → updated model
```

---

## 6. Data Sources

### 6.1 Login Records
- Fields: user_id, timestamp, source_ip, geolocation, device_id, auth_method (password/MFA/biometric), success/failure flag, VPN flag
- Sources: Active Directory, SSO provider, VPN gateway logs

### 6.2 System Access Logs
- Fields: user_id, timestamp, resource_id, resource_type (file/database/application/network), action (read/write/delete/execute), data_volume_bytes
- Sources: File server audit logs, database query logs, application access logs

### 6.3 Communication Metadata
- Fields: user_id, timestamp, recipient_count, attachment_size_bytes, external_domain_flag, message_frequency
- Note: Content is never stored or analyzed. Headers and metadata only. This is a legal and privacy constraint.
- Sources: Email gateway logs, internal messaging platform logs

### 6.4 Physical Access Logs
- Fields: user_id, timestamp, zone_id, zone_clearance_level, badge_result, biometric_result
- Sources: Badge reader systems, biometric access systems, CCTV event triggers

### 6.5 Endpoint Telemetry
- Fields: user_id, timestamp, device_id, usb_connected (bool), process_list_hash, software_installed
- Sources: Endpoint Detection & Response (EDR) agent

### 6.6 HR Contextual Data
- Fields: user_id, department, clearance_level, project_assignments, employment_status, recent_performance_flag, resignation_notice (bool)
- Note: This is the most powerful risk amplifier. An employee with a resignation notice who begins bulk downloads is a critical priority.

---

## 7. Data Engineering Pipeline

### 7.1 Log Normalization
All incoming logs from different sources are parsed into a unified schema. Timestamps are converted to UTC. IP addresses are enriched with geolocation. User IDs are resolved to canonical identifiers. Null values and malformed records are flagged and handled.

### 7.2 Data Cleaning

This step runs immediately after normalization, before any feature engineering. Raw log data from real systems (and from the synthetic generator during the demo) will contain noise, inconsistencies, and structural problems that must be resolved before ML models can consume the data. All cleaning is implemented using `pandas` with helper functions in a dedicated `data_cleaner.py` module.

**Step 1 — Duplicate removal**
Log pipelines can emit the same event twice due to network retries or buffering. Duplicates are identified by hashing the combination of (user_id, timestamp, resource_id, event_type) and dropping any row whose hash has already been seen in the current ingestion window. `pandas.DataFrame.drop_duplicates()` on these four columns handles this.

**Step 2 — Missing value handling**
Different fields have different strategies depending on whether absence is meaningful:
- `geolocation`: if missing, impute from the previous known location for the same user. If no prior location exists, fill with the organization's registered city. Never drop the row — a missing geolocation is not a reason to discard an event.
- `data_volume_bytes`: if missing on a read-type event, impute with the user's median read volume from the past 7 days. If missing on a write event, flag as unknown rather than imputing — a write with unknown size is itself a weak signal.
- `device_id`: if missing, treat as `UNKNOWN_DEVICE` (a string constant). This is intentionally preserved as a feature value rather than dropped because unknown device is a risk signal.
- `auth_method`: if missing, default to `PASSWORD`. Missing auth method in the log usually means the system didn't record it, not that authentication didn't happen.
- `badge_result` / `biometric_result`: if missing, treat as `NO_RECORD`. Do not assume success.

**Step 3 — Timestamp validation and normalization**
All timestamps are parsed with `pandas.to_datetime()` with `errors='coerce'` — events with unparseable timestamps become `NaT` and are dropped with a warning log. All valid timestamps are converted to UTC using `tz_localize` or `tz_convert`. Events with timestamps more than 24 hours in the future (clock skew on the source system) are flagged but kept. Events with timestamps more than 90 days in the past are dropped from the real-time pipeline (they belong to batch reprocessing, not live scoring).

**Step 4 — Categorical encoding**
ML models require numeric inputs. Categorical fields are encoded as follows:
- `event_type` (login / file_access / db_query / network / physical): Label encoded with a fixed mapping defined in `constants.py` so encoding is consistent across training and inference.
- `resource_type` (file / database / application / network): Same fixed label encoding.
- `auth_method` (password / MFA / biometric / SSO): Ordinal encoding — biometric = 3, MFA = 2, SSO = 1, password = 0. Higher = stronger auth. This captures the security hierarchy of authentication methods.
- `department`: One-hot encoded using `pandas.get_dummies()` for use in DBSCAN peer clustering. Not used in event-level features to avoid dimensionality issues in Tier 1.
- Boolean flags (`is_vpn`, `usb_connected`, `resignation_notice`): Already binary (0/1), no encoding needed.

**Step 5 — Feature scaling**
Isolation Forest and the Autoencoder both require scaled inputs. Unscaled features cause models to over-weight high-magnitude fields like `data_volume_bytes` (which can be in millions) versus `hour_of_day` (0–23).
- `sklearn.preprocessing.StandardScaler` is applied to all continuous features for Isolation Forest (z-score normalization: mean 0, std 1).
- `sklearn.preprocessing.MinMaxScaler` is applied to Autoencoder inputs (normalizes to 0–1 range, which is more appropriate for the sigmoid-like behavior of reconstruction-based models).
- Scalers are fit on the training (baseline) data only. They are saved with `joblib` alongside the model files and applied at inference time — never re-fit on incoming live data.

**Step 6 — Class imbalance handling**
This applies only to XGBoost training (Phase 2), which requires labeled data. Normal events will vastly outnumber confirmed anomalous ones, typically 50:1 or worse. Two strategies are applied:
- `scale_pos_weight` parameter in XGBoost is set to `(number of normal samples / number of anomaly samples)` to rebalance the loss function.
- `imbalanced-learn` library's `SMOTE` (Synthetic Minority Oversampling Technique) is optionally applied to the training set to generate synthetic anomaly examples. This is configured as an opt-in step in the retraining pipeline.

**Step 7 — Outlier handling in raw data**
This is distinct from anomaly detection. Before training the baseline models, extreme values caused by data entry errors or sensor faults need to be capped.
- `data_volume_bytes`: cap at the 99th percentile of the user's historical distribution. A 1TB file access is almost certainly a sensor error, not a threat — it would poison the baseline.
- `session_duration_minutes`: cap at 16 hours (reasonable maximum for a working day).
- `failed_auth_attempts`: cap at 100 per day. Above this is almost certainly a system error or test script, not human behavior.
- Capping (Winsorization) is used rather than dropping, because the event itself happened and should contribute to the record.

**Output of cleaning step:** A clean, fully-typed, scaled pandas DataFrame with no nulls in required fields, consistent categorical encodings, and no structural anomalies. This DataFrame is what gets passed to the feature engineering step.

### 7.3 Feature Engineering
Raw events are transformed into structured features for ML consumption. Features are engineered at two levels:

**Event-level features (for Tier 1 real-time detection):**
- Hour of day, day of week
- Is new device (boolean)
- Is new IP (boolean)
- Is outside normal working hours (boolean)
- Data volume for this event
- Resource type accessed
- Distance from last login location (km)
- Time since last login (minutes)

**Session/daily aggregate features (for Tier 2 deep analysis):**
- Total files accessed in session
- Unique resource types accessed
- Number of failed auth attempts today
- Clearance level mismatch count (accessed resources above clearance)
- Deviation from baseline login time (hours)
- Peer group similarity score
- Weekly data volume vs. 30-day average
- Number of new systems accessed this week

### 7.4 Behavioral Baseline Builder
For each user, the system builds a rolling baseline profile over the first 30 days of data (or from historical logs). Baseline includes: typical login hours, typical systems accessed, typical data volumes, typical peer interactions. The baseline updates continuously using an exponential moving average so it adapts to legitimate role changes without manual updates.

### 7.5 Risk Signal Extraction
Before the ML layer, a set of rule-based signals are computed as boolean flags. These are not alerts on their own but feed into the ML models as features:
- impossible_travel_flag
- clearance_mismatch_flag
- bulk_download_flag (>X files in Y minutes)
- off_hours_access_flag
- new_device_flag
- resignation_status_flag

---

## 8. ML Detection Engine

### 8.1 Two-Tier Detection Philosophy

**Tier 1 — Real-Time Detection (milliseconds)**
Every new event is scored immediately as it arrives. Optimized for speed. Low compute. Always running. Uses event-level features.

**Tier 2 — Deep Analysis (every 5 minutes, on batched data)**
Runs on aggregated daily/session features for users who have been flagged or whose rolling score is elevated. Produces richer, more nuanced risk scores with explanations.

---

### 8.2 Model Specifications

#### Model 1 — Isolation Forest
**Library:** `sklearn.ensemble.IsolationForest`
**Tier:** 1 (Real-time)
**Training data:** Event-level feature vectors from 30 days of normal activity
**Inference:** Per-event, triggered on every new log record
**Output:** Anomaly score between -1 and 1 (negative = more anomalous)

**Why this model:** Isolation Forest isolates anomalies by building random decision trees and measuring how few splits it takes to isolate a data point. Normal points require many splits; anomalies are isolated quickly. This makes inference extremely fast (microseconds per prediction), requires no labeled attack data (fully unsupervised), and handles high-dimensional tabular features naturally. It is the correct choice for the real-time tier.

**What it detects:** Single-event anomalies — unusual login times, sudden data volume spikes, access to never-before-visited systems, logins from new locations.

**Configuration:** `contamination` parameter should be set based on the expected anomaly rate for the organization (default: 0.05 for 5%). `n_estimators=200` for better accuracy.

**Model persistence:** Saved as `.pkl` file using `joblib` and reloaded on Flask startup.

---

#### Model 1b — One-Class SVM (Supplementary Real-Time)
**Library:** `sklearn.svm.OneClassSVM`
**Tier:** 1 (Real-time, supplementary to Isolation Forest)
**Training data:** Same event-level feature vectors as Isolation Forest
**Inference:** Runs in parallel with Isolation Forest on each event
**Output:** +1 (normal) or -1 (anomalous)

**Why this model alongside Isolation Forest:** One-Class SVM uses a different mathematical approach — it finds a boundary in a high-dimensional kernel space that encloses the normal data. When both Isolation Forest AND One-Class SVM flag the same event, confidence in the anomaly is significantly higher. When only one flags it, the severity is moderated. This ensemble approach at Tier 1 reduces false positives without adding latency, since both models run in microseconds.

**Configuration:** `kernel='rbf'`, `nu=0.05` (controls the fraction of training errors tolerated — set equal to the expected anomaly rate). `gamma='scale'` for automatic kernel width.

**When to use vs. skip:** One-Class SVM performs worse than Isolation Forest on very high-dimensional data. If the event feature vector grows beyond ~30 features, rely solely on Isolation Forest for Tier 1.

---

#### Model 2 — Autoencoder
**Library:** `PyTorch`
**Tier:** 2 (Deep analysis)
**Training data:** Daily aggregate feature vectors from normal users
**Inference:** Runs on batched data every 5 minutes for flagged users
**Output:** Reconstruction error (MSE) per user per day — higher error = more anomalous

**Why this model:** An autoencoder is a neural network trained to compress input into a latent representation and reconstruct it back. Trained only on normal behavior, it learns to reconstruct normal patterns well. When it encounters anomalous behavior, reconstruction fails and the error spikes. This captures non-linear relationships between features and subtle correlated anomalies that Isolation Forest misses. Cannot be replicated adequately with scikit-learn (MLPRegressor lacks the architectural flexibility for proper encoder-decoder design).

**Why PyTorch specifically:** Requires custom encoder and decoder architecture, control over loss function, and the ability to extract reconstruction error per sample. PyTorch's Module class handles this cleanly in ~60 lines.

**Architecture outline:**
- Input layer: size = number of aggregate features (approximately 20)
- Encoder: two fully connected layers with ReLU activation, compressing to a 4-dimensional bottleneck
- Decoder: mirror of encoder, expanding back to input size
- Loss function: Mean Squared Error between input and reconstruction
- Threshold: 95th percentile of reconstruction error on validation (normal) data

**What it detects:** Gradual behavioral drift over days and weeks, correlated multi-signal anomalies, user profiles that have shifted significantly from their trained baseline.

---

#### Model 3 — DBSCAN Peer Group Clustering
**Library:** `sklearn.cluster.DBSCAN`
**Tier:** 2 (Deep analysis)
**Training data:** Weekly aggregate features for all users in the organization
**Inference:** Re-runs weekly or when organizational structure changes
**Output:** Cluster ID per user (-1 = outlier, no peer group)

**Why this model:** Users in the same department naturally cluster together in feature space because they access the same systems, work similar hours, and handle similar data volumes. DBSCAN is chosen over K-Means because it does not require pre-specifying the number of clusters and natively marks outliers as noise (label = -1). A user receiving label -1 means they no longer behaviorally resemble any peer group — a strong signal.

**Why not K-Means:** K-Means forces every point into a cluster, masking outliers. For insider threat detection, the outlier IS the signal.

**What it detects:** Lateral role drift (a researcher who has started behaving like an IT admin), behavioral isolation from peers, early-stage insider threat escalation.

---

#### Model 4 — XGBoost Ensemble Risk Scorer
**Library:** `xgboost` (sklearn-compatible API)
**Tier:** 2 (Final scoring)
**Training data:** Outputs from Models 1–3 plus engineered features, labeled by analyst feedback over time
**Inference:** Produces final unified risk score (0.0–1.0) per user per analysis cycle
**Output:** Risk score + feature importance weights

**Why this model:** XGBoost takes the outputs of all upstream models (Isolation Forest score, autoencoder reconstruction error, DBSCAN cluster flag) plus the rule-based signals (clearance mismatch, impossible travel, etc.) and learns the optimal weighted combination. It handles missing features gracefully, is highly interpretable through feature importance, and becomes more accurate over time as analyst feedback creates labeled training data.

**Threshold routing:**
- 0.0 – 0.4 → Low risk (logged, no alert)
- 0.4 – 0.7 → Medium risk (alert created, analyst review)
- 0.7 – 1.0 → Critical risk (immediate alert, optional auto-containment)

**Initial bootstrap:** Before enough feedback labels exist, use rule-based weights to initialize the XGBoost scoring. Replace with learned weights once ~200 labeled examples exist.

---

#### Model 5 — SHAP Explainability Layer
**Library:** `shap`
**Tier:** 2 (Explanation, not detection)
**Applied to:** XGBoost model output

**Why SHAP:** Security analysts at DRDO or BARC will not act on a black-box score. SHAP computes the exact contribution of each feature to a specific prediction. For every alert, the system can state: "Risk score 0.87 — driven by: off-hours access (+0.29), 3 new systems accessed today (+0.24), data volume 14x baseline (+0.21), new device (+0.13)." This makes every alert auditable and defensible.

**Output format:** Ordered list of (feature_name, shap_value) pairs, rendered as a horizontal bar chart in the alert detail view.

---

#### Model 6 — LSTM Sequence Analyzer (Phase 2)
**Library:** `PyTorch`
**Tier:** 2 (Deep analysis, sequential)
**Status:** Phase 2 — implement only if time permits

**Why this model:** An LSTM models the temporal ORDER of events, not just their individual properties. A user who logs in → accesses project files → exports data → logs out is different from one who logs in → accesses HR database → accesses payroll → accesses classified files → bulk downloads → logs out. The sequence itself is the anomaly.

**Training data:** Sequences of user action type tokens (each action type mapped to an integer ID) of length 50, drawn from historical logs.

**Output:** Per-sequence anomaly probability.

**When to implement:** After Autoencoder and XGBoost are working and the demo is stable.

---

### 8.3 ML Libraries Summary Table

| Library | Version | Role |
|---|---|---|
| scikit-learn | latest stable | Isolation Forest, One-Class SVM, DBSCAN, StandardScaler, MinMaxScaler, preprocessing pipelines |
| xgboost | latest stable | Final ensemble risk scorer |
| PyTorch | latest stable | Autoencoder (required), LSTM (Phase 2) |
| shap | latest stable | XGBoost explainability, per-alert evidence |
| pandas | latest stable | Log parsing, data cleaning, feature engineering, time windowing |
| numpy | latest stable | Numerical operations, feature arrays |
| scipy | latest stable | Statistical tests for baseline deviation |
| imbalanced-learn | latest stable | SMOTE oversampling for XGBoost training class imbalance |
| joblib | built into sklearn | Model and scaler serialization and deserialization |

---

## 9. Alert & Response Engine

### 9.1 Alert Schema
Every alert written to Firestore contains:
- alert_id (UUID)
- user_id
- timestamp
- severity (LOW / MEDIUM / CRITICAL)
- risk_score (0.0–1.0)
- threat_persona (MALICIOUS / NEGLIGENT / COMPROMISED)
- mitre_techniques (list of MITRE ATT&CK technique IDs)
- evidence (list of SHAP feature-value pairs)
- status (OPEN / ACKNOWLEDGED / CONFIRMED / DISMISSED)
- analyst_id (populated when reviewed)
- resolution_note (populated when closed)

### 9.2 MITRE ATT&CK Mapping
Every alert maps to one or more techniques from the MITRE ATT&CK Enterprise or ICS matrix. This is a static lookup table implemented in Flask:

| Detected behavior | MITRE Technique |
|---|---|
| Bulk file download | T1005 — Data from Local System |
| Access to unusual network share | T1039 — Data from Network Shared Drive |
| Impossible travel / credential anomaly | T1078 — Valid Accounts |
| USB device connected | T1052 — Exfiltration Over Physical Medium |
| Off-hours access pattern | T1078.002 — Domain Accounts |
| Lateral movement to new systems | T1021 — Remote Services |
| Large email attachment to external | T1048 — Exfiltration Over Alternative Protocol |

### 9.3 Severity Routing
The severity router takes the XGBoost risk score and applies modifiers:
- Resignation notice flag active → escalate severity one level
- Clearance mismatch flag → escalate to CRITICAL regardless of score
- Multiple MITRE techniques in one alert → escalate severity one level

### 9.4 Automated Playbook Actions (Phase 2)
For CRITICAL severity alerts, the system can trigger automated containment actions via the Flask backend. These are opt-in and configurable per organization:
- Force account re-authentication (invalidate current session tokens)
- Disable account (set Active Directory status via API)
- Notify security officer via email
- Quarantine endpoint from sensitive network segments

---

## 10. Dashboard & Frontend

### 10.1 Screen Inventory

**Screen 1 — Overview Dashboard**
The landing screen for SOC analysts. Shows: total events processed today, active open alerts by severity, a live alert feed (newest first), organization-wide risk score trend over the past 7 days, and a quick-action table for the top 5 highest-risk users.

**Screen 2 — Alert Feed**
Full paginated list of alerts. Filterable by severity, status, date range, department, and MITRE technique. Each row shows: user name, severity badge, alert timestamp, top contributing feature, and status. Clicking a row opens the Alert Detail screen.

**Screen 3 — Alert Detail**
Full investigation view for a single alert. Shows: user behavioral baseline card (normal patterns), SHAP explanation bar chart (why the alert fired), timeline of events leading to the alert, MITRE ATT&CK technique cards, and analyst action panel (confirm / dismiss / escalate, with a free-text resolution note). Playbook action buttons shown for CRITICAL alerts.

**Screen 4 — User Profile**
Investigative view for a specific employee. Shows: risk score timeline chart (last 30 days), behavioral baseline stats (typical hours, typical systems, typical daily data volume), recent activity log, and all alerts linked to this user. Accessed from the alert detail or from a user search.

**Screen 5 — Entity Relationship Graph**
Interactive network graph showing connections between users, systems, files, and resources. Nodes are colored by type (users = blue, systems = purple, files = teal). Edge thickness represents access frequency. Clicking a node highlights all its edges and shows a summary panel. Used for lateral movement investigation.

**Screen 6 — Admin Configuration Panel**
For system administrators only (role-gated). Allows: setting risk thresholds per severity level, managing the user roster and clearance levels, configuring data source connections, toggling automated playbook actions on/off, and triggering manual model retraining.

---

### 10.2 UI Component Plan

| Component | Library | Usage |
|---|---|---|
| Layout, styling | Tailwind CSS | All screens |
| Icons | Lucide React | Nav, alert badges, action buttons |
| Risk timeline chart | Recharts (LineChart) | User profile, overview trend |
| Alert severity badge | Custom Tailwind component | Alert feed, alert detail |
| SHAP bar chart | Recharts (BarChart) | Alert detail explanation panel |
| Entity graph | react-force-graph-2d | Entity relationship screen |
| Login frequency heatmap | Recharts or D3 | User profile screen |
| Animations | Framer Motion | Alert card entrance, badge pulse on CRITICAL |
| Real-time updates | Firebase Firestore listener | Alert feed, overview stats |

### 10.3 Design Principles
- Security dashboards should feel precise and information-dense, not decorative
- Framer Motion used sparingly — only for alert arrival animation and critical badge pulse
- Color coding: green (low risk), amber (medium), red (critical) — consistent throughout
- Every alert must show a human-readable reason, never just a score

---

## 11. Database Design (Firebase Firestore)

```
/organizations/{orgId}/
  config/
    thresholds: { low: 0.4, medium: 0.7, critical: 1.0 }
    playbook_enabled: bool
    data_sources: []

/users/{userId}/
  profile:
    name, department, clearance_level, employment_status
    resignation_notice: bool
    baseline: { avg_login_hour, avg_files_per_day, typical_systems[] }
  risk_history: [{ date, score }]   ← subcollection

/alerts/{alertId}/
  user_id, timestamp, severity, risk_score
  threat_persona, mitre_techniques[]
  evidence: [{ feature, shap_value }]
  status, analyst_id, resolution_note

/events/{eventId}/
  user_id, timestamp, event_type
  source_ip, geolocation, device_id
  resource_id, data_volume, anomaly_score_tier1
```

**Important constraints:**
- Raw logs are NOT stored in Firestore. They are processed in Flask and only the processed summary/scores are written to Firestore.
- Raw logs are kept as flat CSV/JSON files on the server or in memory during the demo.
- Firestore real-time listeners on the `/alerts` collection power the live dashboard feed.

---

## 12. Tech Stack

| Layer | Technology | Justification |
|---|---|---|
| Frontend framework | React JS | Component model suits dashboard complexity |
| Routing | react-router-dom | Client-side navigation between the 6 dashboard screens |
| State management | Zustand | Lightweight global state for alert feed, active user, auth role — no Redux boilerplate |
| Styling | Tailwind CSS | Fast development, consistent design system |
| UI icons | Lucide React | Lightweight, security-relevant icon set |
| Charts | Recharts | React-native, no D3 complexity needed |
| Graph visualization | react-force-graph-2d | Force-directed network graph, React-compatible |
| Animations | Framer Motion | Subtle, purposeful motion without overhead |
| HTTP client | axios | API calls from React to Flask; cleaner than fetch for error handling and interceptors |
| Backend framework | Flask | Lightweight Python server, ML-friendly |
| CORS handling | Flask-CORS | Allows React dev server (localhost:3000) to call Flask (localhost:5000) without browser blocking |
| Task scheduling | Flask-APScheduler | Periodic Tier 2 analysis runs every 5 minutes |
| Environment config | python-dotenv | Manages Firebase credentials and config keys via .env file, keeps secrets out of source code |
| Anomaly detection | scikit-learn | Isolation Forest, One-Class SVM, DBSCAN, all scalers and preprocessing |
| Ensemble scoring | xgboost | Final risk scorer |
| Deep learning | PyTorch | Autoencoder (required), LSTM (Phase 2) |
| Explainability | shap | Per-alert evidence generation |
| Class imbalance | imbalanced-learn | SMOTE for XGBoost training data |
| Data manipulation | pandas + numpy | Log parsing, cleaning, feature engineering |
| Statistical tests | scipy | Baseline deviation significance testing |
| Database | Firebase Firestore | Real-time listeners, document model fit |
| Authentication | Firebase Auth | Role-based access (Admin / Analyst / Read-only) |
| Model storage | joblib (.pkl files) | sklearn model and scaler persistence |
| Synthetic data | Custom Python script | Demo data generation with planted anomalies |

---

## 12b. Project Folder Structure

```
sentinel-ai/
├── backend/
│   ├── app.py                   # Flask app entry point, route registration
│   ├── config.py                # Loads .env, exports Firebase config and thresholds
│   ├── requirements.txt
│   ├── .env                     # Firebase credentials (never committed to git)
│   │
│   ├── data/
│   │   ├── raw/                 # Raw synthetic CSV logs (input to pipeline)
│   │   └── processed/           # Cleaned, feature-engineered DataFrames (intermediate)
│   │
│   ├── pipeline/
│   │   ├── data_generator.py    # Synthetic log + anomaly scenario generator
│   │   ├── data_cleaner.py      # All cleaning steps (dedup, imputation, encoding, scaling)
│   │   ├── feature_engineer.py  # Event-level and session-level feature construction
│   │   ├── baseline_builder.py  # Per-user rolling behavioral baseline computation
│   │   └── risk_signals.py      # Rule-based boolean flag extraction
│   │
│   ├── models/
│   │   ├── isolation_forest.py  # Train, save, load, score
│   │   ├── one_class_svm.py     # Train, save, load, score
│   │   ├── autoencoder.py       # PyTorch model definition, train, score
│   │   ├── dbscan_cluster.py    # Peer group clustering, outlier detection
│   │   ├── xgboost_scorer.py    # Final ensemble risk scoring
│   │   ├── lstm_sequence.py     # Phase 2 only
│   │   └── saved/               # joblib .pkl files and PyTorch .pt files
│   │
│   ├── alerts/
│   │   ├── severity_router.py   # Risk score → severity tier with modifiers
│   │   ├── mitre_mapper.py      # Behavior → MITRE ATT&CK technique lookup
│   │   ├── explainer.py         # SHAP value computation and formatting
│   │   └── playbook.py          # Phase 2 automated response actions
│   │
│   └── routes/
│       ├── ingest.py            # POST /api/ingest
│       ├── analyze.py           # POST /api/analyze
│       ├── alerts.py            # GET /api/alerts
│       └── users.py             # GET /api/user/<id>
│
└── frontend/
    ├── public/
    ├── src/
    │   ├── main.jsx
    │   ├── App.jsx              # Router setup, auth gate
    │   │
    │   ├── store/
    │   │   └── useStore.js      # Zustand global store (alerts, activeUser, authRole)
    │   │
    │   ├── pages/
    │   │   ├── Overview.jsx
    │   │   ├── AlertFeed.jsx
    │   │   ├── AlertDetail.jsx
    │   │   ├── UserProfile.jsx
    │   │   ├── EntityGraph.jsx
    │   │   └── AdminConfig.jsx
    │   │
    │   ├── components/
    │   │   ├── AlertCard.jsx
    │   │   ├── SeverityBadge.jsx
    │   │   ├── RiskTimeline.jsx
    │   │   ├── ShapChart.jsx
    │   │   ├── BaselineCard.jsx
    │   │   ├── MitreTag.jsx
    │   │   └── Navbar.jsx
    │   │
    │   ├── services/
    │   │   ├── api.js           # axios instance pointing to Flask backend
    │   │   └── firebase.js      # Firestore real-time listener setup
    │   │
    │   └── utils/
    │       └── riskColors.js    # Severity → color mapping constants
    │
    ├── package.json
    └── tailwind.config.js
```

---

## 13. Feature Inventory

### Core Features (Phase 1 — MVP)

| Feature | Description | Priority |
|---|---|---|
| Real-time event scoring | Every new log event scored by Isolation Forest instantly | P0 |
| Live alert feed | Firebase real-time listener powers live alert appearance on dashboard | P0 |
| Risk severity classification | Three-tier severity routing (Low / Medium / Critical) | P0 |
| Behavioral baseline per user | 30-day rolling profile per employee | P0 |
| Off-hours access detection | Flags access outside user's normal working window | P0 |
| New device/IP detection | Flags first-time device or location | P0 |
| Bulk download detection | Flags unusually high file access in a short window | P0 |
| User risk timeline | 30-day risk score chart on user profile screen | P0 |
| Alert detail view | Per-alert investigation screen with event history | P0 |
| Synthetic data generator | Script producing realistic logs with planted anomalies | P0 |

### Advanced Features (Phase 2 — Add as time permits)

| Feature | Description | Priority |
|---|---|---|
| Autoencoder deep analysis | Second-tier deep behavioral analysis, richer anomaly scoring | P1 |
| SHAP explainability | Human-readable per-alert evidence with bar chart | P1 |
| MITRE ATT&CK mapping | Each alert tagged with relevant ATT&CK technique IDs | P1 |
| Impossible travel detector | Geolocation-based login impossibility check | P1 |
| Clearance-access mismatch | Flags access to resources above user's clearance level | P1 |
| DBSCAN peer clustering | Detects users who have drifted from their department cluster | P2 |
| XGBoost ensemble scorer | Unified risk score combining all model outputs | P2 |
| Entity relationship graph | Interactive user-system-file network visualization | P2 |
| Analyst feedback loop | Confirm/dismiss alerts to generate labeled training data | P2 |
| Automated playbook actions | Account disable, forced re-auth on critical alerts | P2 |
| LSTM sequence analyzer | Temporal event sequence anomaly detection | P3 |
| Model retraining pipeline | Automated periodic retraining on feedback-labeled data | P3 |

---

## 14. Phased Build Plan

### Phase 1 — MVP (build first, demo-ready)

**Goal:** A working end-to-end system that can ingest synthetic logs, detect anomalies in real time, and display live alerts on a clean dashboard.

**Day 1 deliverables:**
- `data_generator.py` — Generates 500+ log events for ~50 fake employees across departments. Plants 3–4 clear anomaly scenarios: a bulk downloader, an impossible travel event, a clearance mismatch, and a resignation+exfiltration arc.
- `isolation_forest.py` — Trains Isolation Forest on normal baseline features, saves model with joblib.
- Flask app with 4 routes: `/api/ingest`, `/api/analyze`, `/api/alerts`, `/api/user/<id>`
- Firebase setup: alerts collection, user profiles, real-time listener
- React dashboard: Alert feed screen + one risk chart

**Day 2 additions:**
- Alert detail screen
- User profile screen with timeline chart
- Severity badges and filtering on alert feed
- Severity routing logic in Flask
- Demo script: walk through planted anomaly scenarios live

**Acceptance criteria for Phase 1:** A judge can watch synthetic log events being analyzed, see an anomalous event trigger an alert that appears live on the dashboard, click into the alert detail, and see the evidence.

---

### Phase 2 — Enhanced (add in this order)

1. Autoencoder — adds the deep analysis second card to alert detail
2. SHAP explainability — makes alert evidence human-readable
3. MITRE ATT&CK tagging — adds threat framework context to alerts
4. Impossible travel detector — adds the most visually impressive single feature
5. Clearance-mismatch detection — domain-specific, impresses judges familiar with national security
6. DBSCAN peer clustering — adds the entity relationship graph. Must be completed before step 7 because DBSCAN's cluster membership output is a direct input feature to XGBoost.
7. XGBoost ensemble — connects all model outputs (Isolation Forest score, Autoencoder reconstruction error, DBSCAN cluster flag, rule-based signals) into one unified risk score. Depends on steps 1 and 6 being complete before wiring.
8. Analyst feedback loop — makes the system self-improving. Depends on step 7 because confirmed and dismissed alerts become labeled training data for XGBoost retraining.

---

## 15. Privacy & Compliance

### Data Minimization
Communication content is never stored, transmitted, or analyzed. Only metadata (frequency, volume, recipient count, external domain flag) is used. This is a hard architectural constraint, not a configuration option.

### Access Logging
All analyst interactions with the dashboard — who viewed which user's profile, who dismissed which alert, who triggered which playbook action — are themselves logged and auditable. The security system is itself secured.

### Role-Based Access Control
Three roles enforced via Firebase Auth:
- **Admin:** Full access including configuration panel, user management, and model retraining triggers
- **Analyst:** Full access to alerts, user profiles, investigation screens. Cannot modify configuration.
- **Read-only:** View-only access to overview dashboard and alert feed. No PII fields visible.

### Regulatory Alignment
The system's data handling is designed to align with:
- India's Digital Personal Data Protection (DPDP) Act 2023
- CERT-In Security Guidelines for Government Organizations
- MITRE ATT&CK framework (detection coverage mapping)

### Data Retention
Raw log data: retained for 90 days (configurable). Processed events and risk scores: 1 year. Confirmed alert records: indefinite (audit trail).

---

## 16. Non-Functional Requirements

| Requirement | Target | Notes |
|---|---|---|
| Tier 1 inference latency | < 50ms per event | Isolation Forest is fast enough; measure in testing |
| Tier 2 analysis cycle | Every 5 minutes | Configurable via Flask-APScheduler |
| Dashboard load time | < 2 seconds | Firestore reads are cached client-side |
| Alert delivery latency | < 5 seconds from event to dashboard | Firestore real-time listener |
| False positive rate | < 15% (hackathon target) | Measured against synthetic labeled data |
| Model accuracy | > 85% recall on planted anomalies | Measured against data_generator ground truth |
| Concurrent users | 10 (hackathon demo scope) | Not a production scaling requirement |

---

## 17. Assumptions & Constraints

### Assumptions
- The system will be demonstrated using synthetic data generated by `data_generator.py`. Real organizational log data is not available or necessary for the hackathon.
- Firebase free tier (Spark plan) is sufficient for the demo volume of data.
- The ML models are pre-trained before the demo and loaded into Flask at startup. Training does not happen live.
- A single Flask server handles both the API and the ML inference layer (no separate microservices).

### Constraints
- PyTorch is used only for the Autoencoder (and optionally LSTM). All other ML uses scikit-learn or xgboost.
- Communication content is never ingested. Only metadata.
- LSTM implementation is deferred to Phase 2 and only attempted if Phase 1 and core Phase 2 features are stable.
- The system does not integrate with real Active Directory, EDR, or physical access systems for the hackathon. All data comes from the synthetic generator or CSV uploads.

---

*Document maintained by development team. Update version number on any significant scope change.*
