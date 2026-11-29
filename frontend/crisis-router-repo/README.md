# Crisis Router

A website that helps people look at disaster reports in a sensible order. You give it a photo and a short written
report; it suggests High, Medium or Low priority with reasons. A human reviewer always confirms.

## Open the website
No install and no build. Double-click `website/index.html`, or drag the `website` folder onto Netlify Drop.
Pages: Home, Result, History, How It Works, About, and `results.html` (results and model card, English).

## Connect your model (for the model builder)
Only two files matter:
1. `website/js/config.js`: set `API_URL` to your model's address.
2. `website/js/model-adapter.js`: only if your output differs from `website/docs/model-contract.md`; edit `mapRaw`.

Until `API_URL` is set, the site says "Model not connected yet" and never shows an invented result.
To test the slot without a model: `python tools/mock_model_server.py`, then set `API_URL: "http://localhost:8000/predict"`.
That server gives FAKE answers from keywords. Use it for testing only.

## Things still to fill in
- `website/assets/hero.jpg`: a licensed photograph (blurred automatically). Without it a drawing is shown.
- `website/data/results-data.js`: replace placeholder numbers with real test-set results.
- Team names and credits at the bottom of `website/results.html`.
- Hindi and Burmese wording in `website/js/i18n.js` is a draft: ask a native speaker to check it.

## Notes
- History is saved in the visitor's own browser only (about 30 reports).
- `notebooks/CrisisRouter_Data_Cleaning.ipynb` prepares the data. Datasets (CrisisMMD) are non-commercial and must not be committed.
- Priority rules live in `website/js/priority.js`.
