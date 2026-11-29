import io, os, re, html, json, time
from pathlib import Path

import torch
import torch.nn as nn
from PIL import Image
from fastapi import FastAPI, File, Form, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from torchvision import models, transforms
from transformers import AutoTokenizer, AutoModelForSequenceClassification, pipeline

# ---------------------------------------------------------------- config
MODEL_DIR = Path(os.getenv("MODEL_DIR", "./models"))
ALLOWED_ORIGINS = os.getenv("ALLOWED_ORIGINS", "*").split(",")   # set to your site URL when deployed
MAX_IMAGE_BYTES = 8 * 1024 * 1024
MAX_TEXT_CHARS = 1000

# Same class order as label_scheme.json from the cleaning notebook
CLASSES = {
    "damage": ["little_or_no_damage", "mild_damage", "severe_damage"],
    "informative": ["not_informative", "informative"],
    "humanitarian": ["not_humanitarian", "other_relevant", "rescue_donation",
                     "infrastructure_damage", "people_affected"],
}
# Router rules (same as the training notebook, edit with the team)
SEVERITY = {"little_or_no_damage": 0.0, "mild_damage": 0.5, "severe_damage": 1.0}
URGENCY = {"people_affected": 1.0, "rescue_donation": 0.7, "infrastructure_damage": 0.6,
           "other_relevant": 0.3, "not_humanitarian": 0.0}
TEAM = {"people_affected": "Medical / search and rescue", "rescue_donation": "Relief logistics",
        "infrastructure_damage": "Utilities / engineering", "other_relevant": "Monitoring desk",
        "not_humanitarian": "Archive"}

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# ---------------------------------------------------------------- load models once at startup
t0 = time.time()

img_model = models.resnet50(weights=None)
img_model.fc = nn.Sequential(nn.Dropout(0.3), nn.Linear(img_model.fc.in_features, len(CLASSES["damage"])))
img_model.load_state_dict(torch.load(MODEL_DIR / "damage_resnet50.pt", map_location=device))
img_model.to(device).eval()

def load_text(task):
    path = MODEL_DIR / f"text_{task}_twitter_roberta"
    tok = AutoTokenizer.from_pretrained(path)
    mdl = AutoModelForSequenceClassification.from_pretrained(path).to(device).eval()
    return tok, mdl

inf_tok, inf_model = load_text("informative")
hum_tok, hum_model = load_text("humanitarian")

scales_file = MODEL_DIR / "humanitarian_scales.json"
SCALES = json.load(open(scales_file)) if scales_file.exists() else {}
scales_t = torch.tensor([SCALES.get(c, 1.0) for c in CLASSES["humanitarian"]], dtype=torch.float32)

ner = pipeline("token-classification", model="dslim/bert-base-NER", aggregation_strategy="simple",
               device=0 if device.type == "cuda" else -1, model_kwargs={"use_safetensors": True})

val_tf = transforms.Compose([transforms.Resize((224, 224)), transforms.ToTensor(),
                             transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])])
print(f"Models loaded on {device} in {time.time() - t0:.1f}s")

# ---------------------------------------------------------------- text cleaning
URL_RE = re.compile(r"https?://\S+|www\.\S+")
RT_RE = re.compile(r'^\s*(?:RT\s+(?:@\w+:?\s*|\w+:\s*|\w+\s+-\s*|\w+\s+["\u2018\u201c]\s*))+', re.I)
MENTION_RE = re.compile(r"@\w+")

def clean_tweet(t):
    # Trimmed copy of the cleaning notebook's function. Paste the full version here for an exact match to training.
    t = html.unescape(t if isinstance(t, str) else "")
    try:
        t = t.encode("cp1252").decode("utf8")
    except (UnicodeEncodeError, UnicodeDecodeError):
        pass
    t = RT_RE.sub("", URL_RE.sub("", t))
    t = re.sub(r"(@user\s*)+", "@user ", MENTION_RE.sub("@user", t)).replace("#", "")
    return re.sub(r"\s+", " ", t).strip()

# ---------------------------------------------------------------- inference
@torch.inference_mode()
def run_assessment(img: Image.Image, raw_text: str) -> dict:
    text = clean_tweet(raw_text)

    p_dmg = torch.softmax(img_model(val_tf(img).unsqueeze(0).to(device)), 1)[0].cpu()

    def text_probs(tok, mdl):
        enc = {k: v.to(device) for k, v in tok(text, truncation=True, max_length=64, return_tensors="pt").items()}
        return torch.softmax(mdl(**enc).logits, 1)[0].cpu()

    p_inf = text_probs(inf_tok, inf_model)
    p_hum = text_probs(hum_tok, hum_model)

    dmg_names, hum_names, inf_names = CLASSES["damage"], CLASSES["humanitarian"], CLASSES["informative"]
    sev = float(sum(p * SEVERITY[n] for p, n in zip(p_dmg.tolist(), dmg_names)))
    urg = float(sum(p * URGENCY[n] for p, n in zip(p_hum.tolist(), hum_names)))
    inf = float(p_inf[inf_names.index("informative")])
    priority = 0.4 * sev + 0.3 * inf + 0.3 * urg
    level = "HIGH" if priority >= 0.6 else "MEDIUM" if priority >= 0.35 else "LOW"

    category = hum_names[int((p_hum * scales_t).argmax())]      # recall-tuned scales for people_affected
    locations = sorted({e["word"] for e in ner(text) if e["entity_group"] == "LOC"})

    return {
        "damage": {"label": dmg_names[int(p_dmg.argmax())],
                   "probs": {n: round(float(p), 3) for n, p in zip(dmg_names, p_dmg)}},
        "informative": {"is_informative": inf >= 0.5, "probability": round(inf, 3)},
        "category": {"label": category,
                     "probs": {n: round(float(p), 3) for n, p in zip(hum_names, p_hum)}},
        "locations": locations,
        "priority": {"score": round(priority, 3), "level": level},
        "route_to": TEAM[category] if inf >= 0.5 else "Archive (not informative)",
        "cleaned_text": text,
    }

# ---------------------------------------------------------------- API
app = FastAPI(title="Crisis Router API")
app.add_middleware(CORSMiddleware, allow_origins=ALLOWED_ORIGINS, allow_methods=["*"], allow_headers=["*"])

@app.get("/health")
def health():
    return {"status": "ok", "device": str(device)}

@app.post("/assess")
def assess(text: str = Form(...), image: UploadFile = File(...)):
    if len(text) > MAX_TEXT_CHARS:
        raise HTTPException(413, f"Text too long (max {MAX_TEXT_CHARS} characters)")
    data = image.file.read(MAX_IMAGE_BYTES + 1)
    if len(data) > MAX_IMAGE_BYTES:
        raise HTTPException(413, "Image too large (max 8 MB)")
    try:
        img = Image.open(io.BytesIO(data)).convert("RGB")
    except Exception:
        raise HTTPException(400, "Could not read the image. Upload a JPG or PNG.")
    return run_assessment(img, text)

from fastapi.staticfiles import StaticFiles

app.mount("/", StaticFiles(directory="website", html=True), name="website")