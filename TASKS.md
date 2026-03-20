# INDRA — Task List
**Intelligent Network for Detection, Risk-assessment, and Analytics**

> Derived from **SENTINEL_AI_PRD_v1.2** • Status tracked with `[ ]` / `[/]` / `[x]`

---

## Phase 1 — MVP (Demo-Ready Core)

### 1. Project Setup & Configuration

- [ ] Finalize `backend/requirements.txt` with all dependencies (flask, flask-cors, flask-socketio, eventlet, python-dotenv, scikit-learn, xgboost, torch, shap, pandas, numpy, scipy, imbalanced-learn, joblib, python-socketio)
- [ ] Configure `backend/config.py` — load `.env`, export Firebase config, thresholds, port settings
- [ ] Configure `backend/.env` with Firebase credentials, secret keys, port numbers
- [ ] Set up Firebase project — Firestore database, Firebase Auth (Admin/Analyst/Read-only roles)
- [ ] Create Firestore collections structure: `/organizations/{orgId}`, `/users/{userId}`, `/alerts/{alertId}`, `/events/{eventId}`
- [ ] Verify `frontend/.env` with `VITE_API_URL`, `VITE_FIREBASE_*` keys
- [ ] Set up `frontend/services/firebase.js` — Firestore real-time listener, Auth integration
- [ ] Set up `frontend/services/api.js` — Axios instance pointing to Flask backend (port 5000)

---

### 2. Synthetic Data Generation

- [ ] Implement `backend/pipeline/data_generator.py`:
  - [ ] Generate 500+ log events for 8 fictional employees
  - [ ] Define employee roster: Research (clearance 3), IT (clearance 2), HR (clearance 1), Admin (clearance 1), Security (clearance 2), Finance (clearance 1)
  - [ ] Generate login records (user_id, timestamp, source_ip, geolocation, device_id, auth_method, success/failure, VPN flag)
  - [ ] Generate system access logs (resource_id, resource_type, action, data_volume_bytes)
  - [ ] Generate communication metadata (recipient_count, attachment_size, external_domain_flag)
  - [ ] Generate physical access logs (zone_id, zone_clearance_level, badge_result, biometric_result)
  - [ ] Generate endpoint telemetry (device_id, usb_connected, process_list_hash)
  - [ ] Include HR contextual data (department, clearance_level, employment_status, resignation_notice)
  - [ ] Plant **Scenario 1 — Bulk Downloader**: EMP001 (Research, clearance 3) downloads classified files at 2am with resignation flag
  - [ ] Plant **Scenario 2 — Impossible Travel**: EMP003 (IT, clearance 2) logs in from Moscow after Delhi login
  - [ ] Plant **Scenario 3 — Clearance Violation**: EMP002 (HR, clearance 1) queries satellite_data (clearance 3)
  - [ ] Plant **Scenario 4 — Slow Escalator**: EMP005 (Admin, clearance 1) gradually accesses more sensitive systems
  - [ ] Export generated data to `backend/data/raw/` as CSV files

---

### 3. Data Engineering Pipeline

#### 3a. Data Cleaning (`backend/pipeline/data_cleaner.py`)

- [ ] **Step 1 — Duplicate removal**: Hash (user_id, timestamp, resource_id, event_type) and drop duplicates
- [ ] **Step 2 — Missing value handling**:
  - [ ] Geolocation: impute from last known location or org's registered city
  - [ ] data_volume_bytes: impute with user's 7-day median (reads) or flag unknown (writes)
  - [ ] device_id: replace missing with `UNKNOWN_DEVICE`
  - [ ] auth_method: default to `PASSWORD`
  - [ ] badge_result / biometric_result: default to `NO_RECORD`
- [ ] **Step 3 — Timestamp validation**: Parse with `pd.to_datetime(errors='coerce')`, convert to UTC, drop >90 days old, flag >24hr future
- [ ] **Step 4 — Categorical encoding**:
  - [ ] event_type → fixed label encoding (store in `constants.py`)
  - [ ] resource_type → fixed label encoding
  - [ ] auth_method → ordinal encoding (password=0, SSO=1, MFA=2, biometric=3)
  - [ ] department → one-hot encoding for DBSCAN
  - [ ] Boolean flags already 0/1
- [ ] **Step 5 — Feature scaling**:
  - [ ] Apply `StandardScaler` for Isolation Forest inputs
  - [ ] Apply `MinMaxScaler` for Autoencoder inputs
  - [ ] Fit scalers on training data only; save with `joblib`
- [ ] **Step 6 — Class imbalance handling**: Implement `scale_pos_weight` for XGBoost, optional SMOTE via `imbalanced-learn`
- [ ] **Step 7 — Outlier handling (Winsorization)**:
  - [ ] Cap `data_volume_bytes` at 99th percentile
  - [ ] Cap `session_duration_minutes` at 16 hours
  - [ ] Cap `failed_auth_attempts` at 100/day

#### 3b. Feature Engineering (`backend/pipeline/feature_engineer.py`)

- [ ] **Event-level features** (for Tier 1 real-time):
  - [ ] hour_of_day, day_of_week
  - [ ] is_new_device (boolean)
  - [ ] is_new_ip (boolean)
  - [ ] is_outside_normal_hours (boolean)
  - [ ] data_volume for this event
  - [ ] resource_type accessed
  - [ ] distance_from_last_login_location (km)
  - [ ] time_since_last_login (minutes)
- [ ] **Session/daily aggregate features** (for Tier 2 deep analysis):
  - [ ] total_files_accessed_in_session
  - [ ] unique_resource_types_accessed
  - [ ] failed_auth_attempts_today
  - [ ] clearance_level_mismatch_count
  - [ ] deviation_from_baseline_login_time (hours)
  - [ ] peer_group_similarity_score
  - [ ] weekly_data_volume_vs_30day_avg
  - [ ] new_systems_accessed_this_week

#### 3c. Behavioral Baseline Builder (`backend/pipeline/baseline_builder.py`)

- [ ] Build rolling 30-day baseline profile per user:
  - [ ] Typical login hours
  - [ ] Typical systems accessed
  - [ ] Typical data volumes
  - [ ] Typical peer interactions
- [ ] Implement exponential moving average for continuous baseline updates
- [ ] Store baselines in Firestore under `/users/{userId}/profile/baseline`

#### 3d. Risk Signal Extraction (`backend/pipeline/risk_signals.py`)

- [ ] Compute boolean flags as model features:
  - [ ] `impossible_travel_flag`
  - [ ] `clearance_mismatch_flag`
  - [ ] `bulk_download_flag` (>X files in Y minutes)
  - [ ] `off_hours_access_flag`
  - [ ] `new_device_flag`
  - [ ] `resignation_status_flag`

#### 3e. Constants & Utilities

- [ ] Define encoding mappings in `backend/utils/constants.py`
- [ ] Set up logging utility in `backend/utils/logger.py`
- [ ] Set up Firebase client in `backend/utils/firebase_client.py`

---

### 4. ML Detection Engine — Tier 1 (Real-Time)

#### 4a. Isolation Forest (`backend/models/isolation_forest.py`)

- [ ] Train on event-level feature vectors from 30 days of normal activity
- [ ] Configure: `contamination=0.05`, `n_estimators=200`
- [ ] Implement `train()`, `save()`, `load()`, `score()` functions
- [ ] Save model as `.pkl` using `joblib` in `backend/models/saved/`
- [ ] Scope model to organization ID (per-org isolation)

#### 4b. One-Class SVM (`backend/models/one_class_svm.py`)

- [ ] Train on same event-level features as Isolation Forest
- [ ] Configure: `kernel='rbf'`, `nu=0.05`, `gamma='scale'`
- [ ] Implement `train()`, `save()`, `load()`, `score()` functions
- [ ] Run in parallel with Isolation Forest on each event
- [ ] Implement ensemble logic: both flag → high confidence; one flags → moderate

---

### 5. Alert & Response Engine

#### 5a. Severity Router (`backend/alerts/severity_router.py`)

- [ ] Route XGBoost risk score to severity tier:
  - [ ] 0.0–0.4 → LOW (logged, no alert)
  - [ ] 0.4–0.7 → MEDIUM (alert, analyst review)
  - [ ] 0.7–1.0 → CRITICAL (immediate alert)
- [ ] Apply escalation modifiers:
  - [ ] Resignation notice flag → escalate one level
  - [ ] Clearance mismatch flag → escalate to CRITICAL
  - [ ] Multiple MITRE techniques → escalate one level

#### 5b. MITRE ATT&CK Mapper (`backend/alerts/mitre_mapper.py`)

- [ ] Implement static lookup table:
  - [ ] Bulk file download → T1005 (Data from Local System)
  - [ ] Unusual network share → T1039 (Data from Network Shared Drive)
  - [ ] Impossible travel / credential anomaly → T1078 (Valid Accounts)
  - [ ] USB device connected → T1052 (Exfiltration Over Physical Medium)
  - [ ] Off-hours access → T1078.002 (Domain Accounts)
  - [ ] Lateral movement → T1021 (Remote Services)
  - [ ] Large email attachment → T1048 (Exfiltration Over Alternative Protocol)

#### 5c. Alert Schema & Firestore Write

- [ ] Generate alert document with all fields:
  - [ ] alert_id (UUID), user_id, timestamp, severity, risk_score
  - [ ] threat_persona (MALICIOUS / NEGLIGENT / COMPROMISED)
  - [ ] mitre_techniques[], evidence[] (SHAP feature-value pairs)
  - [ ] status (OPEN / ACKNOWLEDGED / CONFIRMED / DISMISSED)
  - [ ] analyst_id, resolution_note
- [ ] Write alerts to Firestore `/alerts/{alertId}` collection

---

### 6. Flask Backend — Core Routes

#### 6a. Organization Routes

- [ ] `POST /api/org/register` — Create org in Firestore, create Firebase Auth account, generate API key (SHA-256 hashed for storage, raw key returned once)
- [ ] `POST /api/upload/past-records` — Accept CSV/JSON upload, run full pipeline (clean → feature engineer → baseline → train models), return processing summary

#### 6b. Ingest Route (`backend/routes/ingest.py`)

- [ ] `POST /api/ingest` — Accept single event via HTTP, process through Tier 1 pipeline
- [ ] WebSocket handler via `flask-socketio`:
  - [ ] On connect: require auth message with API key, validate against Firestore hash
  - [ ] On valid auth: register connection with org_id, begin accepting events
  - [ ] On invalid auth: close connection
  - [ ] On event: clean → feature engineer → risk signals → Tier 1 score → if anomalous, write alert to Firestore
  - [ ] On disconnect: log gracefully, no false alert

#### 6c. Data Routes

- [ ] `GET /api/alerts` — Paginated alert list with filters (severity, status, date range, department, MITRE technique)
- [ ] `GET /api/user/<id>` — User profile with risk history, baseline stats, recent activity, linked alerts
- [ ] `POST /api/analyze` — Trigger Tier 2 analysis cycle manually (or via APScheduler)

#### 6d. App Entry Point (`backend/app.py`)

- [ ] Register all route blueprints
- [ ] Initialize `flask-socketio` with `eventlet`
- [ ] Load pre-trained models on startup (Isolation Forest, One-Class SVM scalers)
- [ ] Configure `Flask-APScheduler` for Tier 2 analysis every 5 minutes
- [ ] Enable `Flask-CORS` for frontend dev server

---

### 7. Frontend — Dashboard Screens

#### 7a. Authentication & Layout

- [ ] `Login.jsx` — Firebase Auth login screen (role-based: Admin / Analyst / Read-only)
- [ ] `Navbar.jsx` — Navigation bar with links to all 6 screens, role-gated items
- [ ] `ProtectedRoute.jsx` — Auth gate wrapper component
- [ ] `App.jsx` — React Router setup, auth gate, layout wrapper

#### 7b. Screen 1 — Overview Dashboard (`Overview.jsx`)

- [ ] Display total events processed today
- [ ] Display active open alerts by severity (LOW / MEDIUM / CRITICAL counts)
- [ ] Live alert feed (newest first, auto-updating via Firestore listener)
- [ ] Organization-wide risk score trend chart (last 7 days, Recharts LineChart)
- [ ] Top 5 highest-risk users quick-action table

#### 7c. Screen 2 — Alert Feed (`AlertFeed.jsx`)

- [ ] Paginated alert list
- [ ] Filters: severity, status, date range, department, MITRE technique
- [ ] Each row: user name, severity badge, timestamp, top contributing feature, status
- [ ] Click row → navigate to Alert Detail

#### 7d. Screen 3 — Alert Detail (`AlertDetail.jsx`)

- [ ] User behavioral baseline card (normal patterns)
- [ ] SHAP explanation bar chart (Recharts BarChart)
- [ ] Timeline of events leading to the alert
- [ ] MITRE ATT&CK technique cards
- [ ] Analyst action panel: Confirm / Dismiss / Escalate with free-text resolution note
- [ ] Playbook action buttons for CRITICAL alerts (Phase 2)

#### 7e. Screen 4 — User Profile (`UserProfile.jsx`)

- [ ] Risk score timeline chart (last 30 days, Recharts LineChart)
- [ ] Behavioral baseline stats (typical hours, systems, data volume)
- [ ] Recent activity log
- [ ] All alerts linked to this user
- [ ] Accessible from alert detail or user search

#### 7f. Screen 5 — Entity Relationship Graph (`EntityGraph.jsx`)

- [ ] Interactive network graph (react-force-graph-2d)
- [ ] Nodes: users (blue), systems (purple), files (teal)
- [ ] Edge thickness = access frequency
- [ ] Click node → highlight edges + show summary panel

#### 7g. Screen 6 — Admin Configuration (`AdminConfig.jsx`)

- [ ] Role-gated (Admin only)
- [ ] Set risk thresholds per severity level
- [ ] Manage user roster and clearance levels
- [ ] Configure data source connections
- [ ] Toggle automated playbook actions on/off
- [ ] Trigger manual model retraining

#### 7h. Reusable Components

- [ ] `AlertCard.jsx` — Alert card with severity badge, timestamp, summary
- [ ] `SeverityBadge.jsx` — Color-coded badge (green/amber/red)
- [ ] `RiskTimeline.jsx` — Recharts LineChart for risk score over time
- [ ] `ShapChart.jsx` — Recharts BarChart for SHAP feature contributions
- [ ] `BaselineCard.jsx` — User baseline stats card
- [ ] `MitreTag.jsx` — MITRE ATT&CK technique tag
- [ ] `ActivityHeatmap.jsx` — Login frequency heatmap
- [ ] `UserEventLog.jsx` — User event log table

#### 7i. State Management (`store/useStore.js`)

- [ ] Zustand store for: alerts array, activeUser, authRole, filters, org config
- [ ] Firestore real-time listener integration for live alert updates

#### 7j. Utilities

- [ ] `utils/riskColors.js` — Severity → color mapping (green/amber/red)
- [ ] `utils/formatters.js` — Date, number, risk score formatting helpers

---

### 8. Organization Onboarding Flow (Frontend + Backend)

- [ ] **Landing Page** — Public marketing page with product description and CTA button
- [ ] **Registration Page** — Form collecting:
  - [ ] Organization name and type (Research Lab / Defence / Government / Corporate)
  - [ ] Admin email and password (Firebase Auth account creation)
  - [ ] Approximate employee count
  - [ ] Primary data sources (checkboxes)
  - [ ] Deployment region and primary city
- [ ] **API Key Display Screen** — Show key once with copy-to-clipboard, format: `sk_live_` + 48 hex chars
- [ ] **CSV/JSON Upload Wizard** — File upload with:
  - [ ] Format validation and required column check
  - [ ] Progress indicator during pipeline processing
  - [ ] Completion summary: events processed, users profiled, date range, active status
- [ ] **Threshold Configuration** — Set Low/Medium/Critical boundaries, working hours, playbook toggle
- [ ] **Integration Instructions Screen** — Show WebSocket endpoint URL, auth header format, event payload schema

---

### 9. WebSocket Real-Time Integration

#### 9a. INDRA WebSocket Server

- [ ] Implement WebSocket server in Flask using `flask-socketio` + `eventlet`
- [ ] Connection auth: validate API key on connect, close if invalid
- [ ] Register connection with org_id on successful auth
- [ ] Process each incoming event through Tier 1 pipeline
- [ ] Handle connection drops gracefully (log, no false alerts)

#### 9b. Event Schema Validation

- [ ] Validate all incoming events against the defined schema:
  - [ ] event_id, user_id, user_name, department, clearance_level
  - [ ] timestamp, event_type, resource_id, resource_clearance
  - [ ] data_volume, ip_address, device_id, hour_of_day
  - [ ] geolocation, resignation_notice

---

## Phase 1.5 — Mock Organization Portal

### 10. Mock Org — Backend (`mock-org-portal/backend/`)

- [ ] `app.py` — Flask server with WebSocket client, APScheduler for periodic events, route registration
- [ ] `employees.py` — Pre-loaded 8-employee roster with normal behavior profiles:
  - [ ] Each employee: typical hours, typical systems, typical data volumes
  - [ ] Departments: Research, IT, HR, Admin, Security, Finance
  - [ ] Clearance levels: 1–3
- [ ] `scenarios.py` — Event builders for all 4 anomaly scenarios:
  - [ ] Scenario 1 — Bulk Downloader (EMP001, classified files, 2am, resignation)
  - [ ] Scenario 2 — Impossible Travel (EMP003, Moscow after Delhi)
  - [ ] Scenario 3 — Clearance Violation (EMP002, HR querying satellite_data)
  - [ ] Scenario 4 — Slow Escalator (EMP005, progressive sensitivity increase)
- [ ] `dispatcher.py` — WebSocket connection manager:
  - [ ] Connect to INDRA at port 5000
  - [ ] Send auth message with API key
  - [ ] Auto-reconnect after 3-second wait on drop
  - [ ] HTTP POST fallback if WebSocket fails within 5 seconds
- [ ] `requirements.txt` — flask, flask-cors, python-socketio, apscheduler, faker, requests

### 11. Mock Org — Frontend (`mock-org-portal/frontend/`)

- [ ] Initialize React project (Vite)
- [ ] `EmployeeLogin.jsx` — Fake internal portal login:
  - [ ] Dark navy background, org logo placeholder
  - [ ] Employee ID field, restricted access disclaimer
  - [ ] INDRA credit footer
- [ ] `OrgPortal.jsx` — Generic internal dashboard:
  - [ ] Fake canteen menu, leave balance, announcements widgets
  - [ ] Visual credibility for demo only
- [ ] `AdminPanel.jsx` — Demo control room (accessible at `/indra-admin`):
  - [ ] API key input field + Connect button
  - [ ] Connection status indicator (green/red badge, real-time)
  - [ ] Auto-stream Start/Stop toggle (sends normal events every 3 seconds)
  - [ ] 4 Scenario control cards, each with:
    - [ ] Scenario name and description
    - [ ] "Fire Once" button (single anomalous event)
    - [ ] "Continuous" toggle (add to auto-stream loop)
  - [ ] Live event log panel (last 20 events, scrolling, timestamped)
- [ ] `services/api.js` — Axios calls to mock org Flask backend (port 4000)
- [ ] Install dependencies: react-router-dom, tailwindcss, lucide-react, framer-motion, axios

---

## Phase 2 — Enhanced Features (Add in Order)

### 12. Autoencoder Deep Analysis (`backend/models/autoencoder.py`)

- [ ] Implement PyTorch Autoencoder:
  - [ ] Input layer: ~20 aggregate features
  - [ ] Encoder: 2 FC layers with ReLU, compress to 4-dim bottleneck
  - [ ] Decoder: mirror of encoder, expand back to input size
  - [ ] Loss: MSE between input and reconstruction
- [ ] Train on daily aggregate features from normal users
- [ ] Threshold: 95th percentile of reconstruction error on validation data
- [ ] Run on batched data every 5 minutes for flagged users
- [ ] Save model as `.pt` file in `backend/models/saved/`

### 13. SHAP Explainability (`backend/alerts/explainer.py`)

- [ ] Integrate `shap` library with XGBoost model
- [ ] Compute per-alert SHAP values for each feature
- [ ] Output ordered list of (feature_name, shap_value) pairs
- [ ] Format for frontend SHAP bar chart rendering

### 14. Impossible Travel Detector

- [ ] Compute geolocation distance between consecutive logins per user
- [ ] Flag as impossible if distance/time exceeds physically possible travel speed
- [ ] Integrate as `impossible_travel_flag` in risk signals

### 15. Clearance-Access Mismatch Detector

- [ ] Compare user's clearance_level vs resource_clearance on every access event
- [ ] Flag when `resource_clearance > user_clearance_level`
- [ ] Escalate alert to CRITICAL regardless of score when triggered

### 16. DBSCAN Peer Group Clustering (`backend/models/dbscan_cluster.py`)

- [ ] Train on weekly aggregate features for all org users
- [ ] Re-run weekly or on org structure change
- [ ] Mark outliers (cluster ID = -1) as behavioral drift signals
- [ ] Use one-hot encoded departments as primary features
- [ ] **Must complete before XGBoost wiring** (cluster flag is an XGBoost input)

### 17. XGBoost Ensemble Risk Scorer (`backend/models/xgboost_scorer.py`)

- [ ] Combine all upstream model outputs:
  - [ ] Isolation Forest anomaly score
  - [ ] Autoencoder reconstruction error
  - [ ] DBSCAN cluster flag
  - [ ] All rule-based risk signals
- [ ] Train on analyst-labeled data (confirmed/dismissed alerts)
- [ ] Output unified risk score 0.0–1.0 per user per analysis cycle
- [ ] Bootstrap with rule-based weights until ~200 labeled examples exist
- [ ] **Depends on**: Autoencoder (Task 12) + DBSCAN (Task 16) being complete

### 18. Analyst Feedback Loop

- [ ] Implement Confirm / Dismiss actions on alert detail UI
- [ ] Store analyst decision as label in Firestore (CONFIRMED / DISMISSED)
- [ ] Feed labeled data into XGBoost retraining pipeline
- [ ] Track analyst_id and resolution_note
- [ ] **Depends on**: XGBoost (Task 17) being complete

### 19. Entity Relationship Graph Enhancement

- [ ] Populate graph data from access logs (user → system → file relationships)
- [ ] Compute edge weights based on access frequency
- [ ] Highlight anomalous edges based on risk signals
- [ ] Connect graph to alert investigation workflow

### 20. Automated Playbook Actions (`backend/alerts/playbook.py`)

- [ ] Implement opt-in automated containment for CRITICAL alerts:
  - [ ] Force account re-authentication
  - [ ] Disable account (via API)
  - [ ] Notify security officer via email
  - [ ] Quarantine endpoint from sensitive network segments
- [ ] Make configurable per organization in Admin panel

---

## Phase 3 — Advanced (If Time Permits)

### 21. LSTM Sequence Analyzer (`backend/models/lstm_sequence.py`)

- [ ] Implement PyTorch LSTM model
- [ ] Train on sequences of user action type tokens (length 50)
- [ ] Detect temporal event sequence anomalies
- [ ] Output per-sequence anomaly probability
- [ ] Only implement after Autoencoder + XGBoost are stable

### 22. Model Retraining Pipeline

- [ ] Automated periodic retraining on feedback-labeled data
- [ ] Version model files with timestamps
- [ ] Validate new model performance before deployment
- [ ] Admin trigger from configuration panel

---

## Cross-Cutting Concerns

### 23. Privacy & Compliance

- [ ] Enforce data minimization — never store communication content, only metadata
- [ ] Implement access logging — log all analyst dashboard interactions
- [ ] Role-based access control via Firebase Auth (Admin / Analyst / Read-only)
- [ ] Data retention policies: raw logs 90 days, processed data 1 year, confirmed alerts indefinite

### 24. Non-Functional Requirements

- [ ] Tier 1 inference latency < 50ms per event
- [ ] Tier 2 analysis cycle every 5 minutes (APScheduler)
- [ ] Dashboard load time < 2 seconds
- [ ] Alert delivery latency < 5 seconds (event → dashboard)
- [ ] WebSocket event delivery < 100ms
- [ ] WebSocket auto-reconnect < 5 seconds
- [ ] CSV processing + model training < 30 seconds (demo-sized data)
- [ ] False positive rate < 15%
- [ ] Model accuracy > 85% recall on planted anomalies

### 25. Demo Preparation

- [ ] Verify all 4 processes run simultaneously (ports 3000, 3001, 4000, 5000)
- [ ] Pre-generate synthetic CSV for upload
- [ ] Pre-train all models before demo
- [ ] Test full demo flow end-to-end:
  - [ ] Register mock org → copy API key → paste in control panel → connect
  - [ ] Upload CSV → wait for processing confirmation
  - [ ] Start auto-stream → confirm normal events flowing
  - [ ] Fire Clearance Violation → verify CRITICAL alert in < 5 seconds
  - [ ] Enable Bulk Downloader continuous → verify escalating alerts
  - [ ] Fire Impossible Travel → verify geolocation evidence
  - [ ] Confirm alert as analyst → verify status change
- [ ] Test WebSocket fallback to HTTP POST
- [ ] Practice presentation narrative (~11 minutes)

---

*Last updated: 2026-03-20*
