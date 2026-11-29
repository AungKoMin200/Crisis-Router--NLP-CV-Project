/* ============================================================
   MODEL SLOT, file 1 of 2:  config.js
   ------------------------------------------------------------
   When the model is ready, set API_URL to the address that accepts
   the report. Everything else on the website keeps working.

   Example:  API_URL: "http://localhost:8000/predict"

   While API_URL is empty the website says "Model not connected yet"
   and NEVER shows an invented result.

   File 2 of 2 is model-adapter.js (only needed if the model's
   output looks different from docs/model-contract.md).
   ============================================================ */
window.CR_CONFIG = {
  API_URL: "/assess",              // POST multipart/form-data: image (optional), text (optional)
  HEALTH_URL: "/health",           // optional: a GET address that returns 200 when the model is up
  MAX_IMAGE_MB: 10,
  MAX_TEXT_CHARS: 1000,
  REQUEST_TIMEOUT_MS: 60000
};
