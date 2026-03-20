# SENTINEL-AI — Product Requirements Document
**Security ENforcement and Threat Intelligence Network with Layered AI**

Version: 1.2
Status: Active Development
Target: Cybersecurity & Ethical Hacking Hackathon
Primary Audience: Organizations of National Importance (ISRO, BARC, DRDO, Defence establishments)

### Changelog
- v1.0 — Initial PRD
- v1.1 — Version fix and Phase 2 dependency notes
- v1.2 — Added organization onboarding flow, API key system, CSV/JSON upload, mock organization portal, WebSocket-based real-time listener, and demo architecture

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
13. Organization Onboarding Flow
14. Real-Time Data Integration — WebSocket Listener
15. Mock Organization Portal
16. Demo Architecture
17. Feature Inventory
18. Phased Build Plan
19. Privacy & Compliance
20. Non-Functional Requirements
21. Assumptions & Constraints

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

The system is organized into two separate deployable applications — the SENTINEL-AI platform and the Mock Organization Portal — connected via a WebSocket stream for real-time event delivery and HTTP for one-time operations.

### 5.1 High-Level Deployment Architecture

```
MOCK ORGANIZATION PORTAL          SENTINEL-AI PLATFORM
(Simulates client organization)   (Your product)

  React Frontend (port 3001)        React Frontend (port 3000)
  Flask Backend  (port 4000)        Flask Backend  (port 5000)
        |                                   |
        |  WebSocket — persistent stream     |
        |  ─────────────────────────────►   |
        |                                   |
        |  HTTP POST — CSV/JSON upload       |
        |  ─────────────────────────────►   |
        |                                   |
        |  HTTP POST — org registration      |
        |  ─────────────────────────────►   |
        |                                   v
        |                           Firebase Firestore
        |                                   |
        |                           Firestore real-time listener
        |                                   |
        |                           React Dashboard
        |                           (alerts appear live)
```

### 5.2 SENTINEL-AI Internal Layer Architecture

```
Layer 1 — Organization Onboarding
  Registration → API key generation → CSV/JSON upload → model training per org

Layer 2 — Data Engineering Pipeline
  Normalization → Cleaning → Feature Engineering → Baseline Building → Risk Signals

Layer 3 — AI Detection Engine
  Tier 1 (Real-Time): Isolation Forest + One-Class SVM via WebSocket stream
  Tier 2 (Deep Analysis): Autoencoder, DBSCAN, XGBoost every 5 minutes

Layer 4 — Alert & Response Engine
  Severity routing → SHAP explainability → Playbook engine → Firestore write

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
| flask-socketio | latest stable | WebSocket server on SENTINEL-AI Flask backend |
| python-socketio | latest stable | WebSocket client on mock org Flask backend |
| eventlet | latest stable | Async worker required by flask-socketio |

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

### Mock Organization Portal Folder Structure

```
mock-org-portal/
├── backend/
│   ├── app.py                  # Flask server, WebSocket client, APScheduler
│   ├── employees.py            # Employee roster and normal behavior profiles
│   ├── scenarios.py            # Event builders for all four anomaly scenarios
│   ├── dispatcher.py           # WebSocket connection manager, send logic, HTTP fallback
│   └── requirements.txt
│
└── frontend/
    ├── src/
    │   ├── App.jsx
    │   ├── pages/
    │   │   ├── EmployeeLogin.jsx    # Public-facing fake internal portal login
    │   │   ├── OrgPortal.jsx        # Fake internal dashboard (canteen, leave, etc.)
    │   │   └── AdminPanel.jsx       # Demo control room — hidden URL /sentinel-admin
    │   └── services/
    │       └── api.js               # Axios calls to mock org Flask backend (port 4000)
    ├── package.json
    └── tailwind.config.js
```

---

## 13. Organization Onboarding Flow

This section describes how a new client organization registers on SENTINEL-AI, generates credentials, and uploads their historical data before live monitoring begins. The entire flow is handled through the SENTINEL-AI React frontend and Flask backend without any manual setup required from the SENTINEL-AI team.

### 13.1 Landing Page

The SENTINEL-AI landing page is a public-facing marketing page that explains the product's value proposition to potential client organizations. It describes the threat detection capabilities, the on-premises deployment model, and compliance with Indian security regulations. It contains a prominent call-to-action button that takes the visitor to the registration page. The landing page does not require authentication.

### 13.2 Organization Registration

The registration page collects the following information from the new organization's administrator:

- Organization name and type (dropdown: Research Lab / Defence / Government / Corporate)
- Administrator email address and password (used for Firebase Auth account creation)
- Approximate number of employees (used to set initial model parameters)
- Primary data sources available (checkboxes: Active Directory / File Server / Email Gateway / Physical Access / SIEM)
- Deployment region and primary operating city (used for geolocation baseline)

On submission, the Flask backend creates an organization record in Firestore, creates a Firebase Auth account for the administrator, and immediately generates an API key. The organization record stores the API key as a SHA-256 hash — the raw key is shown only once on the next screen and never stored in plain text.

### 13.3 API Key Generation and Display

Immediately after registration, the setup wizard shows the generated API key exactly once. The interface clearly communicates that this key will not be shown again and must be saved immediately. A copy-to-clipboard button is provided. The key format follows the pattern `sk_live_` followed by 48 random hexadecimal characters.

This API key serves as the authentication credential for all subsequent communication from the organization's systems (or the mock portal during the demo) to SENTINEL-AI's ingest endpoint. Every incoming WebSocket message and HTTP upload is validated against this key before processing.

### 13.4 Historical Data Upload (CSV / JSON)

The second step of the setup wizard presents a file upload interface. The organization's IT administrator exports 30 to 90 days of historical activity logs from their existing systems and uploads them here as a single CSV or JSON file.

The upload handler in Flask performs the following actions in sequence:

- Validate the file format and check for required columns
- Run the full data cleaning pipeline on the uploaded file
- Run the feature engineering pipeline to construct model-ready features
- Build per-user behavioral baselines from the historical data
- Train an Isolation Forest model scoped to this organization's data
- Train an Autoencoder model scoped to this organization's data
- Save all trained models under a folder named with the organization's ID
- Save all user baseline profiles to Firestore under this organization's namespace
- Update the organization's Firestore record to status: active

The frontend shows a progress indicator while processing occurs and displays a summary on completion: number of events processed, number of unique users profiled, date range covered, and a confirmation that real-time monitoring is now active.

Each organization's models are completely isolated from other organizations. There is no shared model or shared baseline data between organizations.

### 13.5 Threshold Configuration

After upload, the administrator is given the option to configure risk thresholds or accept the defaults. Configurable values include the score boundary between Low and Medium severity, the score boundary between Medium and Critical severity, working hours definition (start and end time used to flag off-hours access), and whether automated playbook actions are enabled. These settings are stored in Firestore under the organization's config document and can be changed at any time from the Admin Configuration panel.

### 13.6 Integration Instructions Screen

The final step of the setup wizard displays integration instructions. This screen shows the WebSocket endpoint URL, the required authentication header format with the organization's API key, and the expected JSON event payload schema. For the demo, this is where the mock org portal administrator copies the API key into the control panel to connect the two systems.

---

## 14. Real-Time Data Integration — WebSocket Listener

### 14.1 Why WebSocket Over Webhook

WebSocket is chosen over webhook (HTTP POST per event) for the real-time event stream for the following reasons:

The mock organization generates events continuously every few seconds during the demo. With webhooks, each event requires a full HTTP request lifecycle — TCP handshake, headers, body, response, teardown. At three events per second, this creates unnecessary overhead. With WebSocket, a single persistent TCP connection is established once and all subsequent events flow through it with minimal overhead.

WebSocket also provides lower latency per event since there is no connection setup cost after the initial handshake. This makes the dashboard feel more responsive during the demo — events appear faster.

One-time operations — registration, CSV upload, API key validation — remain as standard HTTP POST requests. WebSocket is only used for the continuous event stream. This is the correct division: persistent connection for streams, HTTP for discrete operations.

### 14.2 WebSocket Server (SENTINEL-AI Flask Backend)

The Flask backend runs a WebSocket server using the `flask-socketio` library alongside the standard HTTP routes. The WebSocket server listens for incoming connections from authorized client organizations.

When a WebSocket connection is established, the client must immediately send an authentication message containing the organization's API key. The server validates this key against the Firestore hash. If validation fails, the connection is closed. If validation succeeds, the server registers the connection with the organization's ID and begins accepting event messages.

Each incoming event message is processed through the same pipeline as a webhook would be: data cleaning on the single event, feature engineering, risk signal extraction, and Tier 1 scoring via Isolation Forest. If the event is flagged, it is written to Firestore and the React dashboard updates.

The server handles connection drops gracefully. If a client disconnects, the server logs the disconnection but does not raise an alert — the client is expected to reconnect automatically.

### 14.3 WebSocket Client (Mock Org Flask Backend)

The mock organization's Flask backend acts as a WebSocket client. When the administrator clicks "Start Streaming" in the control panel, the mock org backend establishes a WebSocket connection to SENTINEL-AI's Flask server using the `python-socketio` library.

The client sends an authentication message with the API key immediately on connection. Once authenticated, it begins sending event messages at the configured interval (default 3 seconds). Each event is a JSON object matching SENTINEL-AI's expected event schema.

The client implements automatic reconnection logic. If the connection drops for any reason — SENTINEL-AI server restart, network interruption — the client waits 3 seconds and attempts to reconnect. This ensures the demo is not broken by accidental restarts.

When a scenario is triggered from the control panel, the next scheduled event includes the scenario's event data instead of (or in addition to) the normal random event.

### 14.4 Event Schema Over WebSocket

Every event sent from the mock org to SENTINEL-AI over WebSocket follows this schema:

| Field | Type | Description |
|---|---|---|
| event_id | string (UUID) | Unique identifier for deduplication |
| user_id | string | Employee identifier |
| user_name | string | Display name |
| department | string | Employee's department |
| clearance_level | integer (1-3) | Employee's security clearance |
| timestamp | ISO 8601 string | Event time in UTC |
| event_type | string | login / file_access / db_query / network / physical |
| resource_id | string | System or file accessed |
| resource_clearance | integer (1-3) | Clearance required for this resource |
| data_volume | integer | Bytes transferred |
| ip_address | string | Source IP address |
| device_id | string | Device identifier |
| hour_of_day | integer (0-23) | Local hour of event |
| geolocation | string | City and country |
| resignation_notice | boolean | Whether employee has active resignation |

### 14.5 Connection Lifecycle

```
Mock Org starts streaming
      |
      v
WebSocket connect to SENTINEL-AI:5000
      |
      v
Send auth message: { api_key: "sk_live_..." }
      |
      v
SENTINEL-AI validates key against Firestore hash
      |
   Valid?
   |       |
  Yes      No → close connection
   |
   v
Connection registered for org_id
      |
      v
Mock Org sends event every 3 seconds
      |
      v
SENTINEL-AI processes event through Tier 1 pipeline
      |
   Anomalous?
   |          |
  Yes         No → store event, update rolling stats
   |
   v
Write alert to Firestore
      |
      v
React dashboard Firestore listener fires
      |
      v
Alert appears on dashboard (within 1-2 seconds of original event)
```

### 14.6 Libraries

| Library | Side | Purpose |
|---|---|---|
| flask-socketio | SENTINEL-AI backend | WebSocket server alongside Flask HTTP |
| python-socketio | Mock org backend | WebSocket client with auto-reconnect |
| eventlet | SENTINEL-AI backend | Async worker required by flask-socketio |

---

## 15. Mock Organization Portal

The mock organization portal is a standalone application that simulates a real client organization's internal systems. It serves two purposes: it makes the demo visually convincing by showing a real-looking internal portal, and it gives the presenter precise control over what events are sent to SENTINEL-AI during the demonstration.

### 15.1 Purpose and Scope

The mock portal is not part of the SENTINEL-AI product. It is a demo tool only. In a real deployment, the client organization's actual internal systems (Active Directory, file servers, SIEM) would be connected via Filebeat agents or SIEM webhooks. The mock portal simulates this connection in a controlled way for the hackathon presentation.

### 15.2 Employee Roster

The mock portal comes pre-loaded with 8 fictional employees spanning multiple departments and clearance levels. Each employee has a defined normal behavior profile: typical working hours, typical systems they access, and typical data volumes. This roster is used both to generate realistic background activity and to serve as the subjects of the four planted anomaly scenarios.

Employees span the following departments: Research (clearance 3), IT (clearance 2), HR (clearance 1), Admin (clearance 1), Security (clearance 2), and Finance (clearance 1). The clearance level difference between departments is what makes clearance violation scenarios detectable.

### 15.3 Public-Facing Portal (Employee Login Page)

The public face of the mock portal is designed to look like a real internal government organization system. It uses the visual language of official internal portals — dark navy background, organization logo placeholder, employee ID field instead of username, restricted access disclaimer, and a footer crediting SENTINEL-AI as the security layer. Any judge who sees this screen will immediately understand it represents a client organization's existing infrastructure.

Clicking login navigates to a generic internal dashboard page with a few fake widgets showing canteen menu, leave balance, and announcements. This page exists purely for visual credibility and does not connect to any real functionality.

### 15.4 Admin Control Panel

The admin control panel is accessible at a separate URL (`/sentinel-admin`) that is not linked from the public portal. This is the presenter's control room during the demo. It contains the following controls:

**Connection configuration** — a text field to paste the API key obtained from SENTINEL-AI during registration, and a connect button that sends the key to the mock org backend and establishes the WebSocket connection to SENTINEL-AI.

**Connection status indicator** — shows whether the WebSocket connection to SENTINEL-AI is currently active, with a green connected / red disconnected badge that updates in real time.

**Auto-stream toggle** — a start/stop button that begins or halts the automatic background event generation. When active, the mock org backend sends one realistic normal employee event every 3 seconds through the WebSocket connection. A pulsing indicator shows that streaming is live.

**Scenario control cards** — one card per anomaly scenario. Each card shows the scenario name, a plain-English description of what it simulates, and two buttons: "Fire once" (sends one anomalous event immediately) and "Continuous" (adds the scenario to the auto-stream so it fires alongside every normal event until stopped).

**Live event log** — a scrolling log panel at the bottom showing the last 20 events sent, with timestamps and a brief description of each. This lets the presenter confirm events are flowing during the demo.

### 15.5 The Four Anomaly Scenarios

**Scenario 1 — Bulk Downloader**
Simulates Dr. Rajesh Kumar (Research, clearance 3) who has submitted a resignation notice and is downloading large volumes of classified research files at 2am. Each fired event carries a high data volume, a 2am timestamp, the classified_research resource, and the resignation_notice flag set to true. This scenario maps to MITRE ATT&CK T1005 and should trigger a CRITICAL alert within two to three events.

**Scenario 2 — Impossible Travel**
Simulates Vikram Singh (IT, clearance 2) whose account logs in from Moscow, Russia, immediately after a normal login from New Delhi. The event carries a foreign IP address, an unknown device ID, and a geolocation of Moscow. SENTINEL-AI's impossible travel detector computes the distance between the previous and current login locations and flags it as physically impossible. This scenario maps to MITRE ATT&CK T1078 and fires as a single event.

**Scenario 3 — Clearance Violation**
Simulates Priya Sharma (HR, clearance 1) repeatedly querying satellite_data, a resource that requires clearance level 3. Each event carries a resource_clearance value of 3 against the user's clearance_level of 1. The clearance mismatch flag fires immediately and escalates any alert to CRITICAL regardless of the overall risk score. This maps to MITRE ATT&CK T1078.002.

**Scenario 4 — Slow Escalator**
Simulates Suresh Nair (Admin, clearance 1) gradually accessing increasingly sensitive systems over multiple events — starting from normal admin systems and progressing toward classified research systems. Each successive event accesses a more sensitive resource. This scenario is designed to show that SENTINEL-AI catches gradual escalation that rule-based systems miss, because no single event is obviously anomalous. The Autoencoder and DBSCAN models are the primary detectors for this pattern.

### 15.6 Mock Portal Tech Stack

| Layer | Technology |
|---|---|
| Frontend framework | React JS |
| Styling | Tailwind CSS |
| Icons | Lucide React |
| Animations | Framer Motion |
| Backend framework | Flask |
| CORS | Flask-CORS |
| WebSocket client | python-socketio |
| Fake data generation | Faker (en_IN locale) |
| Scheduling | APScheduler |
| HTTP requests | requests library |

### 15.7 Folder Structure

```
mock-org-portal/
├── backend/
│   ├── app.py                  # Flask server, WebSocket client, scenario logic
│   ├── employees.py            # Employee roster and normal behavior profiles
│   ├── scenarios.py            # Event builders for all four anomaly scenarios
│   ├── dispatcher.py           # WebSocket connection manager and send logic
│   └── requirements.txt
│
└── frontend/
    ├── src/
    │   ├── pages/
    │   │   ├── EmployeeLogin.jsx   # Public-facing fake internal portal login
    │   │   ├── OrgPortal.jsx       # Fake internal dashboard (canteen, leave, etc.)
    │   │   └── AdminPanel.jsx      # Demo control room (hidden URL)
    │   └── services/
    │       └── api.js              # Axios calls to mock org Flask backend
    └── package.json
```

---

## 16. Demo Architecture

This section describes the exact setup and sequence for running the live demonstration during the hackathon presentation.

### 16.1 What Runs on the Demo Laptop

Four processes run simultaneously on the presenter's laptop:

| Process | Command | Port |
|---|---|---|
| SENTINEL-AI Flask backend | python app.py | 5000 |
| SENTINEL-AI React frontend | npm run dev | 3000 |
| Mock org Flask backend | python app.py | 4000 |
| Mock org React frontend | npm run dev | 3001 |

All four must be running before the presentation begins. The presenter opens two browser tabs: `localhost:3000` for the SENTINEL-AI dashboard (shown to judges) and `localhost:3001/sentinel-admin` for the control panel (kept on a second screen or phone).

### 16.2 Pre-Demo Setup Steps

Before judges arrive, the presenter completes the following steps:

Register the mock organization on SENTINEL-AI using the registration form. Copy the generated API key. Paste the API key into the mock org admin panel and click Connect. Confirm the connection status shows green. Upload the pre-generated synthetic CSV file through the SENTINEL-AI setup wizard. Wait for the processing confirmation showing users profiled and models trained. Start the auto-stream from the admin panel. Confirm events are appearing in the event log. Verify the SENTINEL-AI dashboard shows incoming events without alerts (all normal traffic).

### 16.3 Presentation Narrative and Flow

**Step 1 — Show the client organization (2 minutes)**
Open `localhost:3001`. Show the DRDO internal portal login screen. Explain that this represents an organization's existing internal system — their employees log in here, access files, query databases. Show the admin panel briefly and explain it's how you simulate the live data feed.

**Step 2 — Show SENTINEL-AI registration (2 minutes)**
Open `localhost:3000`. Walk through the registration form and setup wizard. Show the API key being generated. Explain the CSV upload and point out the user profiling summary. Explain that models have been trained on this organization's historical data.

**Step 3 — Show normal operations (1 minute)**
Return to the SENTINEL-AI dashboard. Show the overview screen with events flowing in and no alerts. Explain that the system is watching all activity and establishing what normal looks like for each employee.

**Step 4 — Trigger the first threat (2 minutes)**
On the admin panel, fire the Clearance Violation scenario once. Switch immediately to the SENTINEL-AI dashboard. Within seconds, a CRITICAL alert appears. Click into the alert detail. Show the MITRE ATT&CK tag, the SHAP explanation listing which features caused the alert, and the user's baseline card showing their normal behavior.

**Step 5 — Escalate with bulk download (2 minutes)**
Enable the Bulk Downloader scenario as continuous. Show additional alerts appearing with escalating risk scores. Show the user profile screen for Dr. Rajesh Kumar with his risk timeline spiking.

**Step 6 — Show analyst workflow (1 minute)**
Confirm one alert as a SOC analyst. Show the status change to Confirmed. Explain that this confirmation becomes a labeled training example for the XGBoost retraining pipeline.

**Step 7 — Show the impossible travel event (1 minute)**
Fire the Impossible Travel scenario once. Show the alert appearing with the geolocation evidence in the explanation panel.

Total presentation time: approximately 11 minutes leaving time for questions.

### 16.4 Fallback Plan

If the WebSocket connection fails during the demo, the mock org backend falls back to HTTP POST requests to the SENTINEL-AI `/api/ingest` endpoint. This fallback is configured in the dispatcher and activates automatically if the WebSocket connection cannot be established within 5 seconds. The demo proceeds identically — the only difference is slightly higher latency per event.

---

## 17. Feature Inventory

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

### Onboarding & Integration Features

| Feature | Description | Priority |
|---|---|---|
| Organization registration | Multi-field signup form creating org record and Firebase Auth account | P0 |
| API key generation | Secure one-time key shown on registration, stored as SHA-256 hash | P0 |
| CSV / JSON upload | Historical log file ingestion that triggers full pipeline and model training | P0 |
| Per-org model isolation | Separate trained model files scoped to each organization's ID | P0 |
| Threshold configuration | Admin-configurable severity boundaries and working hours definition | P1 |
| Integration instructions screen | Setup wizard final step showing WebSocket endpoint and payload schema | P0 |
| WebSocket event stream | Persistent connection replacing per-event HTTP overhead for real-time data | P0 |
| WebSocket authentication | API key validated on connection before any events are accepted | P0 |
| Auto-reconnect on drop | Mock org client retries WebSocket connection after 3-second wait | P1 |
| HTTP fallback | Mock org falls back to HTTP POST if WebSocket cannot connect within 5 seconds | P1 |

### Mock Organization Portal Features

| Feature | Description | Priority |
|---|---|---|
| Employee login page | Public-facing fake internal portal styled as DRDO/ISRO internal system | P0 |
| Internal org dashboard | Generic fake internal page (canteen, leave, announcements) for visual credibility | P1 |
| Admin control panel | Hidden URL with all demo controls — streaming toggle, scenario buttons, event log | P0 |
| API key input and connect | Field to paste SENTINEL-AI key and establish WebSocket connection | P0 |
| Auto-stream toggle | Start/stop continuous background event generation every 3 seconds | P0 |
| Fire once button | Immediately send one anomalous event for a specific scenario | P0 |
| Continuous scenario toggle | Add a scenario to the auto-stream loop until manually stopped | P0 |
| Live event log | Scrolling panel showing last 20 events sent with timestamps | P0 |
| Bulk downloader scenario | EMP001 downloads classified files at 2am with resignation flag | P0 |
| Impossible travel scenario | EMP003 logs in from Moscow after Delhi login | P0 |
| Clearance violation scenario | EMP002 (HR clearance 1) queries resources requiring clearance 3 | P0 |
| Slow escalator scenario | EMP005 progressively accesses more sensitive systems over events | P0 |

---

## 18. Phased Build Plan

### Phase 1 — MVP (build first, demo-ready)

**Goal:** A working end-to-end system that can ingest synthetic logs, detect anomalies in real time, and display live alerts on a clean dashboard.

**Day 1 deliverables:**

SENTINEL-AI core:
- `data_generator.py` — Generates 500+ log events for 8 fake employees. Plants all four anomaly scenarios in the historical data so model training captures their patterns.
- `isolation_forest.py` — Trains Isolation Forest on generated baseline features, saves model with joblib scoped to the demo org ID.
- Flask app with core routes: `/api/ingest` (WebSocket handler), `/api/org/register`, `/api/upload/past-records`, `/api/alerts`, `/api/user/<id>`
- WebSocket server setup using flask-socketio and eventlet
- Firebase setup: organizations collection, alerts collection, users collection, real-time listener
- React dashboard: registration wizard (3 steps) + alert feed screen + one risk chart

Mock org portal:
- Flask backend with WebSocket client, all four scenario event builders, and the stream toggle endpoint
- React admin control panel with connection status, stream toggle, four scenario cards, and event log
- React employee login page styled as DRDO internal system

**Day 2 additions:**
- Alert detail screen with evidence panel
- User profile screen with 30-day risk timeline chart
- Severity badges, filtering, and MITRE ATT&CK tags on alert feed
- Severity routing with clearance mismatch escalation logic in Flask
- Org portal page (fake internal dashboard for visual credibility)
- Full demo run-through and timing practice

**Acceptance criteria for Phase 1:** The presenter registers the mock org on SENTINEL-AI, uploads the CSV, pastes the API key into the mock org control panel, starts streaming, triggers the clearance violation scenario, and watches a CRITICAL alert appear on the SENTINEL-AI dashboard within 5 seconds — all in front of a judge.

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

## 19. Privacy & Compliance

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

## 20. Non-Functional Requirements

| Requirement | Target | Notes |
|---|---|---|
| Tier 1 inference latency | < 50ms per event | Isolation Forest is fast enough; measure in testing |
| Tier 2 analysis cycle | Every 5 minutes | Configurable via Flask-APScheduler |
| Dashboard load time | < 2 seconds | Firestore reads are cached client-side |
| Alert delivery latency | < 5 seconds from event to dashboard | Firestore real-time listener |
| WebSocket event delivery | < 100ms from mock org to SENTINEL-AI ingest | Single persistent TCP connection |
| WebSocket reconnection | < 5 seconds after drop | Auto-reconnect logic in mock org client |
| Onboarding pipeline | < 30 seconds for CSV processing and model training | For demo-sized datasets of ~500 events |
| False positive rate | < 15% (hackathon target) | Measured against synthetic labeled data |
| Model accuracy | > 85% recall on planted anomalies | Measured against data_generator ground truth |
| Concurrent users | 10 (hackathon demo scope) | Not a production scaling requirement |

---

## 21. Assumptions & Constraints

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
- The mock organization portal is a demo tool only and is not part of the SENTINEL-AI product. In production, real organizations connect via Filebeat agents or SIEM webhooks.
- All four processes (two Flask backends, two React frontends) must run simultaneously on the demo laptop. Ensure ports 3000, 3001, 4000, and 5000 are all free before the presentation.
- The WebSocket fallback to HTTP POST is the safety net for demo reliability. Test both paths before the presentation.

---

*Document maintained by development team. Update version number on any significant scope change.*