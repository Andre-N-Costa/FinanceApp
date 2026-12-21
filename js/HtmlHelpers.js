// HtmlHelpers.js: small helpers shared by the screens in js/views/.

// Makes a name safe to show inside HTML (e.g. "A&B" or "<x>").
// Each special character is swapped for its HTML code, so the browser
// shows it as text instead of reading it as HTML. "&" must be first.
export function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
