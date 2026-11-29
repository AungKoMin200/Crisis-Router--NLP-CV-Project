# Crisis-Router--NLP-CV-Project
Multimodal disaster triage &amp; routing system combining Roberta text classification, ResNet50 visual damage assessment, and deterministic priority scoring via FastAPI.

# Crisis Router — Multimodal Disaster Triage & Routing System

Crisis Router is an end-to-end multimodal machine learning inference service and web application built to triage incoming disaster reports (text + images), assign explainable priority levels, and route reports to the appropriate response team.

---

## Team Members

- **Aung Ko Min**
- **Lin Phone Myat**
- **Aman Gora**

---

## Architecture & Triage Logic

1. **Multimodal Inference (`FastAPI`)**
   - **Visual Damage Assessment (`ResNet50`):** Classifies uploaded photos into `little_or_no_damage`, `mild_damage`, or `severe_damage`.
   - **Humanitarian & Informativeness Classification (`RoBERTa`):** Evaluates whether a report is informative (`P(informative)`) and categorizes the need (`people_affected`, `rescue_donation`, `infrastructure_damage`, `other_relevant`, `not_humanitarian`).
   - **Location Extraction:** Identifies affected locations mentioned in the report.

2. **Deterministic Priority Router**
   Instead of relying on an opaque model score alone, Crisis Router computes an auditable priority score:
   $$\text{priority} = 0.4 \times \text{severity} + 0.3 \times P(\text{informative}) + 0.3 \times \text{urgency}$$
   - **Thresholds:** `HIGH` (`0.60+`), `MEDIUM` (`0.35+`), `LOW` (`< 0.35`).
   - **Team Routing:** Maps report categories directly to operational teams (*Medical / Search & Rescue*, *Relief Logistics*, *Utilities / Engineering*, *Monitoring Desk*, or *Archive*).
   - **Confidence & Human-in-the-Loop Safeguards:** Displays per-prediction confidence percentages and flags low-confidence predictions for human review.

---

## Project Structure

```text
crisis_router_api/
├── app.py              # FastAPI inference server & routing endpoints
├── requirements.txt    # Python dependencies
├── website/            # Frontend triage UI, result breakdown, and history view
├── frontend/           # Supporting frontend assets/components
└── models/             # Local directory for trained weights (excluded from Git)
