# INDRA — Task List

> Derived from **INDRA_PRD_v1.2** • Status tracked with `[ ]` / `[/]` / `[x]`
> 
> **Folder mapping:** INDRA platform → `backend/` + `frontend/` | Mock Org Portal → `mockBackend/` + `mockFrontend/`

---

## Phase 1 — MVP (Demo-Ready Core)

### 1. Project Setup & Configuration

- [x] Initialize `backend/` Flask project with folder structure (pipeline, models, alerts, routes, utils)
- [x] Initialize `frontend/` React+Vite project with Tailwind v4
- [x] Initialize `mockBackend/` Flask project
- [x] Initialize `mockFrontend/` React+Vite project with Tailwind v4
- [x] Finalize `backend/requirements.txt` — ensure all deps installed (flask, flask-cors, flask-socketio, eventlet, python-dotenv, scikit-learn, xgboost, torch, shap, pandas, numpy, scipy, imbalanced-learn, joblib, python-socketio)
- [x] Implement `backend/config.py` — load `.env`, export Firebase config, thresholds, port settings
- [ ] Set up Firebase project — Firestore database, Firebase Auth (Admin/Analyst/Read-only roles)
- [ ] Create Firestore collections: `/organizations/{orgId}`, `/users/{userId}`, `/alerts/{alertId}`, `/events/{eventId}`
- [ ] Implement `frontend/src/services/firebase.js` — Firestore real-time listener, Auth integration
- [ ] Implement `frontend/src/services/api.js` — Axios instance pointing to Flask backend (port 5000)

---

### 2. Synthetic Data Generation — `backend/pipeline/data_generator.py`

- [x] Generate 500+ log events for 8 fictional employees
- [x] Define employee roster: Research (clearance 3), IT (clearance 2), HR (clearance 1), Admin (clearance 1), Security (clearance 2), Finance (clearance 1)
- [x] Generate login records (user_id, timestamp, source_ip, geolocation, device_id, auth_method, success/failure, VPN flag)
- [x] Generate system access logs (resource_id, resource_type, action, data_volume_bytes)
- [x] Generate communication metadata (recipient_count, attachment_size, external_domain_flag)
- [x] Generate physical access logs (zone_id, zone_clearance_level, badge_result, biometric_result)
- [x] Generate endpoint telemetry (device_id, usb_connected, process_list_hash)
- [x] Include HR contextual data (department, clearance_level, employment_status, resignation_notice)
- [x] Plant **Scenario 1 — Bulk Downloader**: EMP001 (Research, clearance 3) downloads classified files at 2am with resignation flag
- [x] Plant **Scenario 2 — Impossible Travel**: EMP003 (IT, clearance 2) logs in from Moscow after Delhi login
- [x] Plant **Scenario 3 — Clearance Violation**: EMP002 (HR, clearance 1) queries satellite_data (clearance 3)
- [x] Plant **Scenario 4 — Slow Escalator**: EMP005 (Admin, clearance 1) gradually accesses more sensitive systems
- [x] Export generated data to `backend/data/raw/` as CSV files

---

### 3. Data Engineering Pipeline

#### 3a. Data Cleaning — `backend/pipeline/data_cleaner.py`

- [x] Step 1 — Duplicate removal: hash (user_id, timestamp, resource_id, event_type) and drop duplicates
- [x] Step 2 — Missing value handling:
  - [x] Geolocation: impute from last known location or org's registered city
  - [x] data_volume_bytes: impute with user's 7-day median (reads) or flag unknown (writes)
  - [x] device_id: replace missing with `UNKNOWN_DEVICE`
  - [x] auth_method: default to `PASSWORD`
  - [x] badge_result / biometric_result: default to `NO_RECORD`
- [x] Step 3 — Timestamp validation: parse with `pd.to_datetime(errors='coerce')`, convert to UTC, drop >90 days old, flag >24hr future
- [x] Step 4 — Categorical encoding:
  - [x] event_type → fixed label encoding (in `backend/utils/constants.py`)
  - [x] resource_type → fixed label encoding
  - [x] auth_method → ordinal encoding (password=0, SSO=1, MFA=2, biometric=3)
  - [ ] department → one-hot encoding for DBSCAN
- [x] Step 5 — Feature scaling:
  - [x] Apply `StandardScaler` for Isolation Forest inputs
  - [x] Apply `MinMaxScaler` for Autoencoder inputs
  - [x] Fit scalers on training data only; save with `joblib`
- [x] Step 6 — Class imbalance handling: `scale_pos_weight` for XGBoost, optional SMOTE via `imbalanced-learn`
- [x] Step 7 — Outlier capping (Winsorization):
  - [x] Cap `data_volume_bytes` at 99th percentile
  - [x] Cap `session_duration_minutes` at 16 hours
  - [x] Cap `failed_auth_attempts` at 100/day

#### 3b. Feature Engineering — `backend/pipeline/feature_engineer.py`

- [x] Event-level features (Tier 1 real-time): hour_of_day, day_of_week, is_new_device, is_new_ip, is_outside_normal_hours, data_volume, resource_type, distance_from_last_login (km), time_since_last_login (min)
- [x] Session/daily aggregate features (Tier 2): total_files_accessed, unique_resource_types, failed_auth_attempts_today, clearance_mismatch_count, deviation_from_baseline_login_time, peer_group_similarity_score, weekly_data_volume_vs_30day_avg, new_systems_accessed_this_week

#### 3c. Behavioral Baseline — `backend/pipeline/baseline_builder.py`

- [x] Build rolling 30-day baseline per user (typical login hours, systems, data volumes, peer interactions)
- [x] Implement exponential moving average for continuous updates
- [ ] Store baselines in Firestore under `/users/{userId}/profile/baseline`

#### 3d. Risk Signals — `backend/pipeline/risk_signals.py`

- [x] Compute boolean flags: `impossible_travel_flag`, `clearance_mismatch_flag`, `bulk_download_flag`, `off_hours_access_flag`, `new_device_flag`, `resignation_status_flag`

#### 3e. Constants & Utilities

- [x] Define encoding mappings in `backend/utils/constants.py`
- [x] Set up logging utility in `backend/utils/logger.py`
- [x] Implement Firebase client in `backend/utils/firebase_client.py`

---

### 4. ML Detection Engine — Tier 1 (Real-Time)

#### 4a. Isolation Forest — `backend/models/isolation_forest.py`

- [x] Train on event-level features from 30 days of normal activity
- [x] Configure: `contamination=0.05`, `n_estimators=200`
- [x] Implement `train()`, `save()`, `load()`, `score()` functions
- [x] Save model as `.pkl` in `backend/models/saved/`

#### 4b. One-Class SVM — `backend/models/one_class_svm.py`

- [ ] Train on same event-level features as Isolation Forest
- [ ] Configure: `kernel='rbf'`, `nu=0.05`, `gamma='scale'`
- [ ] Ensemble logic: both flag → high confidence; one flags → moderate

---

### 5. Alert & Response Engine

#### 5a. Severity Router — `backend/alerts/severity_router.py`

- [x] Route risk score to severity: 0.0–0.4 → LOW, 0.4–0.7 → MEDIUM, 0.7–1.0 → CRITICAL
- [x] Escalation modifiers: resignation flag (+1 level), clearance mismatch (→ CRITICAL), multiple MITRE techniques (+1 level)

#### 5b. MITRE ATT&CK Mapper — `backend/alerts/mitre_mapper.py`

- [x] Static lookup: bulk download → T1005, unusual network share → T1039, impossible travel → T1078, USB → T1052, off-hours → T1078.002, lateral movement → T1021, large email attachment → T1048

#### 5c. Alert Schema & Firestore Write

- [x] Generate alert document: alert_id, user_id, timestamp, severity, risk_score, threat_persona, mitre_techniques[], evidence[], status, analyst_id, resolution_note
- [x] Write alerts to Firestore `/alerts/{alertId}`

---

### 6. Flask Backend — Core Routes

- [x] `POST /api/org/register` — Create org in Firestore + Firebase Auth + generate API key
- [x] `POST /api/upload/past-records` — CSV/JSON upload → full pipeline → train models → return summary
- [x] `POST /api/ingest` — Accept single event via HTTP, process through Tier 1
- [x] WebSocket handler (`flask-socketio`): auth on connect → validate API key → accept/reject → process events → write alerts
- [x] `GET /api/alerts` — Paginated alert list with filters
- [x] `GET /api/user/<id>` — User profile with risk history, baseline, activity, alerts
- [ ] `POST /api/analyze` — Trigger Tier 2 analysis cycle
- [x] `backend/app.py` — Register blueprints, init socketio+eventlet, load models on startup, APScheduler, CORS

---

### 7. Frontend — INDRA Dashboard (`frontend/`)

#### 7a. Auth & Layout

- [x] `pages/Login.jsx` — Firebase Auth login (role-based: Admin / Analyst / Read-only)
- [x] `components/layout/Navbar.jsx` — Navigation bar with links to all 6 screens
- [x] `components/layout/ProtectedRoute.jsx` — Auth gate wrapper
- [x] `App.jsx` — React Router setup, auth gate, layout wrapper

#### 7b. Screen 1 — Overview (`pages/Overview.jsx`)

- [x] Total events processed today, active alerts by severity
- [x] Live alert feed (auto-updating via Firestore listener)
- [x] Risk score trend chart (7 days, Recharts LineChart)
- [x] Top 5 highest-risk users table

#### 7c. Screen 2 — Alert Feed (`pages/AlertFeed.jsx`)

- [x] Paginated alert list with filters (severity, status, date, department, MITRE)
- [x] Each row: user name, severity badge, timestamp, top feature, status
- [x] Click → navigate to Alert Detail

#### 7d. Screen 3 — Alert Detail (`pages/AlertDetail.jsx`)

- [x] Baseline card, SHAP bar chart, event timeline, MITRE tags
- [x] Analyst actions: Confirm / Dismiss / Escalate + resolution note

#### 7e. Screen 4 — User Profile (`pages/UserProfile.jsx`)

- [x] Risk timeline (30 days), baseline stats, recent activity, linked alerts

#### 7f. Screen 5 — Entity Graph (`pages/EntityGraph.jsx`)

- [x] Interactive network graph (`react-force-graph-2d`): users, systems, files nodes

#### 7g. Screen 6 — Admin Config (`pages/AdminConfig.jsx`)

- [x] Role-gated. Risk thresholds, user roster, data sources, playbook toggle, manual retrain

#### 7h. Reusable Components

- [x] `components/alerts/AlertCard.jsx` — Alert card with severity badge
- [x] `components/alerts/SeverityBadge.jsx` — Color-coded badge
- [x] `components/alerts/MitreTag.jsx` — MITRE ATT&CK tag
- [x] `components/charts/RiskTimeline.jsx` — Risk score over time
- [x] `components/charts/ShapChart.jsx` — SHAP feature contributions
- [x] `components/charts/ActivityHeatmap.jsx` — Login frequency heatmap
- [x] `components/user/BaselineCard.jsx` — User baseline stats
- [x] `components/user/UserEventLog.jsx` — User event log table

#### 7i. State & Services

- [x] `store/useStore.js` — Zustand store (alerts, activeUser, authRole, filters, org config)
- [x] `utils/riskColors.js` — Severity → color mapping
- [x] `utils/formatters.js` — Date, number, risk score formatters

---

### 8. Organization Onboarding Flow (Frontend + Backend)

- [x] Landing Page — public marketing page with CTA
- [x] Registration Page — org name/type, admin email/password, employee count, data sources, region
- [x] API Key Display Screen — show once with copy-to-clipboard (`sk_live_` + 48 hex)
- [x] CSV/JSON Upload Wizard — format validation, progress indicator, completion summary
- [x] Threshold Configuration — Low/Medium/Critical boundaries, working hours, playbook toggle
- [x] Integration Instructions Screen — WebSocket endpoint, auth header, event schema

---

### 9. WebSocket Real-Time Integration

#### 9a. INDRA WebSocket Server (in `backend/`)

- [x] WebSocket server via `flask-socketio` + `eventlet`
- [x] Auth: validate API key on connect, close if invalid
- [x] Register connection with org_id, process events through Tier 1
- [x] Handle connection drops gracefully

#### 9b. Event Schema Validation

- [ ] Validate all incoming events: event_id, user_id, user_name, department, clearance_level, timestamp, event_type, resource_id, resource_clearance, data_volume, ip_address, device_id, hour_of_day, geolocation, resignation_notice

---

## Phase 1.5 — Mock Organization Portal

### 10. Mock Backend (`mockBackend/`)

- [x] `app.py` — Flask server with WebSocket client, APScheduler, route registration
- [x] `employees.py` — 8-employee roster with behavior profiles (Research, IT, HR, Admin, Security, Finance)
- [x] `scenarios.py` — Event builders for all 4 anomaly scenarios (Bulk Downloader, Impossible Travel, Clearance Violation, Slow Escalator)
- [x] `dispatcher.py` — WebSocket connection manager (connect to INDRA port 5000, auth, auto-reconnect, HTTP fallback)
- [x] `requirements.txt` — flask, flask-cors, python-socketio, apscheduler, faker, requests
- [x] `.env` — INDRA_BACKEND_URL, INDRA_API_KEY
- [x] Install dependencies in venv and verify all routes work
- [x] Test WebSocket connection to INDRA backend
- [x] Test HTTP POST fallback when WebSocket is down
- [x] Verify all 4 scenarios generate valid event payloads matching the schema

### 11. Mock Frontend (`mockFrontend/`)

- [x] Vite + React project initialized with Tailwind v4
- [x] `src/App.jsx` — Router with routes: `/`, `/portal`, `/indra-admin`
- [x] `src/pages/EmployeeLogin.jsx` — Fake internal portal login (dark navy, shield icon, INDRA footer)
- [x] `src/pages/OrgPortal.jsx` — Generic internal dashboard (sidebar, stats, activity, quick actions)
- [x] `src/pages/AdminPanel.jsx` — Demo control room:
  - [x] Connection status indicator (green/red badge)
  - [x] Start/Stop streaming toggle
  - [x] Employee table with scenario injection buttons (Malicious, Negligent, Compromised)
  - [x] Resignation notice toggle per employee
  - [x] Streaming stats sidebar
- [x] `src/services/api.js` — Axios calls to mockBackend (port 4000)
- [x] Add API key input field + Connect button to AdminPanel
- [x] Add live event log panel (last 20 events, scrolling, timestamped)
- [x] Add "Fire Once" vs "Continuous" scenario distinction
- [x] Add Slow Escalator scenario button (currently only has Malicious/Negligent/Compromised)
- [x] Polish EmployeeLogin with organization logo placeholder and restricted access disclaimer
- [x] Run `npm install` and verify dev server starts on port 3001

---

## Phase 2 — Enhanced Features (Add in Order)

### 12. Autoencoder — `backend/models/autoencoder.py`

- [ ] PyTorch Autoencoder: 2 FC encoder layers → 4-dim bottleneck → mirror decoder, MSE loss
- [ ] Train on daily aggregate features from normal users
- [ ] Threshold: 95th percentile reconstruction error on validation data
- [ ] Run every 5 minutes for flagged users, save as `.pt`

### 13. SHAP Explainability — `backend/alerts/explainer.py`

- [ ] Integrate `shap` with XGBoost, compute per-alert SHAP values
- [ ] Output ordered (feature_name, shap_value) pairs for frontend rendering

### 14. Impossible Travel Detector

- [ ] Compute geolocation distance between consecutive logins
- [ ] Flag if distance/time exceeds physically possible travel speed

### 15. Clearance-Access Mismatch Detector

- [ ] Compare user clearance_level vs resource_clearance on every event
- [ ] Flag and escalate to CRITICAL when `resource_clearance > user_clearance_level`

### 16. DBSCAN Peer Clustering — `backend/models/dbscan_cluster.py`

- [ ] Train on weekly aggregate features for all org users
- [ ] Mark outliers (cluster ID = -1) as behavioral drift
- [ ] **Must complete before XGBoost** (cluster flag is XGBoost input)

### 17. XGBoost Ensemble — `backend/models/xgboost_scorer.py`

- [ ] Combine: Isolation Forest score + Autoencoder error + DBSCAN flag + risk signals
- [ ] Train on analyst-labeled data, output unified risk score 0.0–1.0
- [ ] Bootstrap with rule-based weights until ~200 labels exist
- [ ] **Depends on**: Tasks 12 + 16

### 18. Analyst Feedback Loop

- [ ] Confirm/Dismiss actions on alert detail UI → store label in Firestore
- [ ] Feed labeled data into XGBoost retraining pipeline
- [ ] **Depends on**: Task 17

### 19. Entity Graph Enhancement

- [ ] Populate graph from access logs (user → system → file)
- [ ] Compute edge weights, highlight anomalous edges, connect to investigation

### 20. Automated Playbook — `backend/alerts/playbook.py`

- [ ] Force re-auth, disable account, notify security officer, quarantine endpoint
- [ ] Configurable per organization in Admin panel

---

## Phase 3 — Advanced (If Time Permits)

### 21. LSTM Sequence Analyzer — `backend/models/lstm_sequence.py`

- [ ] PyTorch LSTM on user action token sequences (length 50)
- [ ] Only after Autoencoder + XGBoost are stable

### 22. Model Retraining Pipeline

- [ ] Automated periodic retraining, model versioning, validation before deploy

---

## Cross-Cutting Concerns

### 23. Privacy & Compliance

- [ ] Data minimization — never store communication content, only metadata
- [ ] Access logging — log all analyst dashboard interactions
- [ ] RBAC via Firebase Auth (Admin / Analyst / Read-only)
- [ ] Data retention: raw logs 90 days, processed 1 year, confirmed alerts indefinite

### 24. Non-Functional Requirements

- [ ] Tier 1 inference < 50ms per event
- [ ] Tier 2 cycle every 5 minutes (APScheduler)
- [ ] Dashboard load < 2 seconds
- [ ] Alert delivery < 5 seconds (event → dashboard)
- [ ] WebSocket delivery < 100ms, reconnect < 5 seconds
- [ ] CSV processing + training < 30 seconds (demo-sized data)
- [ ] False positive rate < 15%, recall > 85% on planted anomalies

### 25. Demo Preparation

- [ ] All 4 processes run on ports 3000, 3001, 4000, 5000
- [ ] Pre-generate synthetic CSV, pre-train all models
- [ ] End-to-end test:
  - [ ] Register mock org → copy API key → paste in control panel → connect
  - [ ] Upload CSV → wait for processing confirmation
  - [ ] Start auto-stream → confirm normal events flowing
  - [ ] Fire Clearance Violation → verify CRITICAL alert < 5 seconds
  - [ ] Enable Bulk Downloader continuous → verify escalating alerts
  - [ ] Fire Impossible Travel → verify geolocation evidence
  - [ ] Confirm alert as analyst → verify status change
- [ ] Test WebSocket fallback to HTTP POST
- [ ] Practice presentation narrative (~11 minutes)

---

*Last updated: 2026-03-20*
