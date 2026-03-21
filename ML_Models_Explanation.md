# INDRA Machine Learning Architecture

The INDRA platform utilizes a two-tier machine learning architecture to detect and mitigate insider threats and anomalies. The primary models driving this logic are the **Isolation Forest (Tier 1)** and the **Autoencoder (Tier 2)**.

Below is a detailed explanation of how these two models are implemented, what they do, and how they complement each other.

---

## 1. Isolation Forest (Tier 1: Real-Time Anomaly Detection)

**File implementation:** `backend/models/isolation_forest.py`

### What it is
Isolation Forest is an unsupervised machine learning algorithm based on decision trees. Unlike other algorithms that try to model "normal" data, Isolation Forest explicitly isolates anomalies. 

### How it works
1. **Splitting the Data:** The algorithm builds an ensemble of random decision trees (a "forest"). It randomly selects a feature and randomly selects a split value between the maximum and minimum values of that feature.
2. **Isolating Anomalies:** Because anomalies (outliers) are few and structurally different from normal instances, they are much easier to isolate. As a result, anomalous data points end up in leaves closer to the root of the tree (shorter path lengths).
3. **Scoring:** The algorithm calculates an anomaly score based on the average path length required to isolate a given observation across all the trees in the forest. A shorter average path length indicates a high probability of being an anomaly.

### What it does in INDRA
- **Real-Time Evaluation:** Every incoming event (e.g., file access, login attempt) is instantly passed through the trained Isolation Forest.
- **Fast and Efficient:** It uses event-level features like time of day, data volume, and whether the device is new or unknown.
- **Scoring System:** It outputs an anomaly score. Events that receive a negative decision function score (or pass a specific threshold) are immediately flagged and broadcast to the frontend dashboard as potential threats.

---

## 2. Autoencoder (Tier 2: Deep Behavioral Analysis)

**File implementation:** `backend/models/autoencoder.py`

### What it is
An Autoencoder is a type of artificial neural network used to learn efficient data codings in an unsupervised manner. It consists of an **Encoder** that compresses the input data into a lower-dimensional bottleneck, and a **Decoder** that attempts to reconstruct the original input from that bottleneck.

### How it works
1. **Encoding (Compression):** The network forces the high-dimensional input data (like a user's daily aggregate behavior) through a series of progressively smaller layers until it reaches a "bottleneck" layer (e.g., 4 dimensions). This forces the model to learn the most essential, underlying patterns of *normal* behavior.
2. **Decoding (Reconstruction):** The network then attempts to decompress the bottleneck data back to its original dimensions. 
3. **Reconstruction Error:** During training (which is done only on normal/baseline data), the model learns how to successfully reconstruct normal patterns. When an *anomalous* pattern is fed into the model, the Autoencoder struggles to compress and reconstruct it, resulting in a **high reconstruction error (Mean Squared Error)**.

### What it does in INDRA
- **Behavioral Drift Detection:** While the Isolation Forest looks at single events, the Autoencoder looks at aggregate, continuous behavior over time. It identifies subtle, long-term shifts in a user's habits (e.g., a slow exfiltration of data, gradual shifting of working hours).
- **Deep Profiling:** INDRA's implementation uses PyTorch. It runs periodically (e.g., every 5 minutes or nightly) in the background via the APScheduler. 
- **Flagging:** If a user's daily aggregate data produces a high reconstruction MSE, it indicates that their overall baseline behavior has drifted out of bounds. This triggers a higher severity alert (Tier 2) and potential playbook actions.

---

## Summary of the Dual Approach

| Feature | Isolation Forest (Tier 1) | Autoencoder (Tier 2) |
| :--- | :--- | :--- |
| **Pacing** | Real-time, instant scoring. | Periodic, batch processing. |
| **Scope** | Single, isolated events (clicks, access). | Aggregated behavioral data over time. |
| **Method** | Isolates anomalies randomly via trees. | Finds anomalies via poor reconstruction. |
| **Goal** | Catch obvious, immediate policy violations or spikes. | Catch stealthy, "low and slow" behavioral drifts. |
