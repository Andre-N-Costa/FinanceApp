// Backup.js: saves all data to a file, and reads it back.
// The data itself is read and replaced only by Storage.js.
//
//   Export -> iPhone share sheet -> "Guardar em Ficheiros" (or send it to yourself)
//   Import -> pick the .json file  -> Storage.importData() replaces everything

import { exportData, importData } from "./Storage.js";
import { getMonthKey } from "./Calculations.js";

// Creates the backup file and lets you save it.
export async function exportBackupFile() {
  const file_name = `financeapp-backup-${getTodayText()}.json`;
  const backup_file = new File([exportData()], file_name, { type: "application/json" });

  // On iPhone this opens the share sheet, where you can save it in Files.
  if (navigator.canShare && navigator.canShare({ files: [backup_file] })) {
    try {
      await navigator.share({ files: [backup_file] });
    } catch (share_error) {
      // AbortError = you closed the share sheet; that's not a problem
      if (share_error.name !== "AbortError") throw share_error;
    }
    return;
  }

  // On a computer: a normal download.
  const file_url = URL.createObjectURL(backup_file);
  const download_link = document.createElement("a");
  download_link.href = file_url;
  download_link.download = file_name;
  download_link.click();
  URL.revokeObjectURL(file_url);
}

// Reads a chosen backup file and replaces all data with it.
// Throws an error if the file is not a valid backup.
export async function importBackupFile(backup_file) {
  const backup_text = await backup_file.text();
  importData(backup_text);
}

// "2026-12-16", used in the file name.
function getTodayText() {
  const day_number = String(new Date().getDate()).padStart(2, "0");
  return `${getMonthKey()}-${day_number}`;
}
