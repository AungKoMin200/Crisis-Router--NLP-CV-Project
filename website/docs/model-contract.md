# Model contract

The website sends one request and expects one JSON answer.

**Request:** `POST` to `API_URL` (set in `js/config.js`), `multipart/form-data`
- `image`: optional file (JPG or PNG, up to 10 MB)
- `text`: optional string (up to 1000 characters, English)
At least one of them is always present.

**Response:** JSON, status 200
```json
{
  "damage":      { "little_or_no_damage": 0.05, "mild_damage": 0.15, "severe_damage": 0.80 },
  "informative": 0.86,
  "category":    { "not_humanitarian": 0.02, "other_relevant": 0.08, "rescue_donation": 0.10,
                   "infrastructure_damage": 0.70, "people_affected": 0.10 },
  "places":      ["Mandalay"]
}
```
- Use `null` for anything not produced (for example `damage` when there was no photo).
- Probabilities are numbers from 0 to 1. Class names must match `label_scheme.json` from the cleaning notebook.
- Ordered lists are also accepted (same order as above) for `damage` and `category`.
- The website computes High / Medium / Low itself (`js/priority.js`). The model does not send a priority.
- If your output looks different, change only `mapRaw` in `js/model-adapter.js`.

**CORS:** if the model runs on another address than the website, it must send `Access-Control-Allow-Origin`.
