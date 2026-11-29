/* Training results shown in the Results section.
   >>> PLACEHOLDER numbers (placeholder: true). After training, replace them with the real
   TEST-set numbers and set placeholder to false. Delete a block to hide that panel.
   (A .js file, not .json, so the page also works when opened by double-click.) */
window.CR_RESULTS = {
  placeholder: true,
  tiles: [
    { label: "Damage model (image)",         value: 0.62, note: "macro-F1" },
    { label: "Report-type model (text)",     value: 0.71, note: "macro-F1" },
    { label: "Useful or not (image + text)", value: 0.78, note: "macro-F1" },
  ],
  fusion: { task: "Task: useful or not", bars: [
    { name: "Image only",   f1: 0.66 },
    { name: "Text only",    f1: 0.74 },
    { name: "Image + text", f1: 0.78 },
  ] },
  recall: [
    { task: "Damage model", classes: [
      { name: "little or no damage", recall: 0.56 }, { name: "mild damage", recall: 0.53 }, { name: "severe damage", recall: 0.76 } ] },
    { task: "Report-type model", classes: [
      { name: "people affected", recall: 0.61 }, { name: "infrastructure damage", recall: 0.70 }, { name: "rescue or donation", recall: 0.79 },
      { name: "other relevant", recall: 0.72 }, { name: "not humanitarian", recall: 0.81 } ] },
  ],
  confusion: { task: "Damage model", labels: ["little or none", "mild", "severe"],
    matrix: [[30, 15, 9], [20, 95, 64], [12, 60, 224]] },   /* rows = true class, columns = predicted */
  errors: [
    { text: "Cracked wall on a shop, no one hurt", predicted: "People affected", actual: "Damage to buildings", why: "The word 'hurt' pulled the model toward people." },
    { text: "Thinking of everyone affected, stay safe", predicted: "Other relevant", actual: "Not humanitarian", why: "Sympathy posts use disaster words but ask for nothing." },
    { text: "Water level dropping near the old bridge", predicted: "Infrastructure damage", actual: "Other relevant", why: "'Bridge' is a strong damage word even in a calm report." },
  ],
};
