# Crisis Router — Multimodal Disaster Triage & Routing System

Backend that loads the trained models and exposes the triage endpoint for the web interface, pairing visual damage assessment and Twitter-RoBERTa text classification with a deterministic priority router.

---

## Team Members

- **Aung Ko Min**
- **Lin Phone Myat**
- **Aman Gora**

---

## Architecture & Triage Logic

1. **Multimodal Inference (`FastAPI`)**
   - **Visual Damage Assessment (`ResNet50`):** Classifies uploaded photos into `little_or_no_damage`, `mild_damage`, or `severe_damage` using `damage_resnet50.pt`.
   - **Humanitarian & Informativeness Classification (`Twitter-RoBERTa`):** Uses `text_informative_twitter_roberta/` and `text_humanitarian_twitter_roberta/` (replacing the older DistilBERT `text_informative` and `text_humanitarian` folders) alongside `humanitarian_scales.json`.
   - **Location Extraction:** Extracts mentioned locations via `dslim/bert-base-NER`[cite: 4].

2. **Deterministic Priority Router**
   Instead of relying on an opaque model score alone, Crisis Router computes an auditable priority score:
   $$\text{priority} = 0.4 \times \text{severity} + 0.3 \times P(\text{informative}) + 0.3 \times \text{urgency}$$
   - **Thresholds:** `HIGH` (`0.60+`), `MEDIUM` (`0.35+`), `LOW` (`< 0.35`).
   - **Team Routing:** Maps report categories directly to operational teams (*Medical / Search & Rescue*, *Relief Logistics*, *Utilities / Engineering*, *Monitoring Desk*, or *Archive*).
   - **Confidence & Human-in-the-Loop Safeguards:** Displays per-prediction confidence percentages and flags low-confidence predictions for human review.

---

## 1. Put the models next to `app.py`

To keep this repository lightweight and free of large binaries or exploratory notebooks, model weights and training notebooks are stored outside Git.

Download these from Google Drive (`MyDrive/CrisisRouter/models`) into a folder called `models/` next to `app.py`[cite: 4]:

```text
models/
  damage_resnet50.pt
  humanitarian_scales.json
  text_informative_twitter_roberta/
  text_humanitarian_twitter_roberta/

## 2. Run
```
pip install -r requirements.txt
uvicorn app:app --host 0.0.0.0 --port 8000
```
First start also downloads the NER model (`dslim/bert-base-NER`) once. Open http://localhost:8000/docs to test in the browser.

## 3. Test
```
curl -F "text=Death toll in flood-hit Sri Lanka hits 202" -F "image=@photo.jpg" http://localhost:8000/assess
```

## 4. Frontend call (give this to your friends)
```js
const API_URL = "http://localhost:8000";   // replace with the deployed URL later

async function assess(imageFile, tweetText) {
  const fd = new FormData();
  fd.append("image", imageFile);
  fd.append("text", tweetText);
  const res = await fetch(`${API_URL}/assess`, { method: "POST", body: fd });
  if (!res.ok) throw new Error((await res.json()).detail || "Request failed");
  return res.json();
}
```

### Response shape
```json
{
  "damage":      { "label": "severe_damage", "probs": { "little_or_no_damage": 0.02, "mild_damage": 0.1, "severe_damage": 0.88 } },
  "informative": { "is_informative": true, "probability": 0.92 },
  "category":    { "label": "people_affected", "probs": { "...": 0.0 } },
  "locations":   ["Sri Lanka"],
  "priority":    { "score": 0.84, "level": "HIGH" },
  "route_to":    "Medical / search and rescue",
  "cleaned_text": "..."
}
```

## Deploying for the demo
- Before deploying, set `ALLOWED_ORIGINS` to the website's URL instead of `*`.
- The models total roughly 1 GB. A free host with very small memory (around 512 MB) will not fit them. A Hugging Face Space (Docker) or your own laptop plus a tunnel such as ngrok or Cloudflare Tunnel are the usual ways to show it for a demo.
