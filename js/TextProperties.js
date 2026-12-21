// TextProperties.js: loads every text of the app from texts/Text_<language>.properties
// and gives it to the rest of the code.
//
//   in the file:  month.payment_date=pago a {0}/{1}
//   in the code:  getText("month.payment_date", "05", "12")  ->  "pago a 05/12"
//
// If a key is missing, getText returns the key itself (e.g. "month.xpto"),
// so a forgotten text is easy to spot on screen.

let text_properties = {};

// Reads and parses the properties file. App.js calls it once, before
// drawing the first screen.
export async function loadTextProperties(language = "pt") {
  const response = await fetch(`texts/Text_${language}.properties`);
  const file_text = await response.text();
  text_properties = parseProperties(file_text);
}

// Returns the text of a key, with {0}, {1}... replaced by the values given.
export function getText(key, ...values) {
  const text_template = text_properties[key];
  if (text_template === undefined) return key;

  // The 1st value goes into {0}, the 2nd into {1}, and so on
  let finished_text = text_template;
  values.forEach((value, value_index) => {
    finished_text = finished_text.replaceAll(`{${value_index}}`, String(value));
  });
  return finished_text;
}

// Turns "key=text" lines into { key: "text" }.
// Empty lines and lines starting with # or ! are ignored.
function parseProperties(file_text) {
  const parsed_properties = {};
  // Windows files end each line with "\r\n": remove the "\r", then cut at "\n"
  const lines = file_text.replaceAll("\r", "").split("\n");
  for (const line of lines) {
    const clean_line = line.trimStart();
    if (!clean_line || clean_line.startsWith("#") || clean_line.startsWith("!")) continue;

    const equals_position = clean_line.indexOf("=");
    if (equals_position === -1) continue;

    const key = clean_line.slice(0, equals_position).trim();
    const value = clean_line.slice(equals_position + 1).trimStart();
    parsed_properties[key] = value;
  }
  return parsed_properties;
}
