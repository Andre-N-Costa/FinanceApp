// HtmlHelpers.js: small helpers shared by the screens in js/views/.

// Makes a name safe to show inside HTML (e.g. "A&B" or "<x>").
export function escapeHtml(text) {
  const replacements = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
  return String(text).replace(/[&<>"]/g, (character) => replacements[character]);
}
