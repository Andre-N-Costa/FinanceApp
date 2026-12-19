// views/ServicesView.js: the "Serviços" screen.
// Shows the list of services and a form to add, edit or delete one.
// It reads and changes data only through Storage.js.

import { load, addService, updateService, deleteService } from "../Storage.js";
import { formatMoney } from "../Calculations.js";
import { setupAmountInput, readAmount } from "../AmountInput.js";
import { getText } from "../TextProperties.js";
import { exportBackupFile, importBackupFile } from "../Backup.js";
import { servicesScreen, serviceRow, emptyServicesMessage, serviceForm } from "../templates/ServicesTemplates.js";

// Which service is open in the form:
// null = form closed, "new" = adding a new one, or the id of the one being edited.
let editing_id = null;

// Draws the screen inside screen_element (the <main> of index.html).
export function render(screen_element) {
  const data = load();
  const services = [...data.services].sort((first_service, second_service) => first_service.dueDay - second_service.dueDay);

  // One row per service. Tapping a row opens it in the form.
  const services_list_html = services.length
    ? services.map((service) => serviceRow(service.id, service.name, service.dueDay, formatMoney(service.amount), service.isDirectDebit)).join("")
    : emptyServicesMessage();

  const form_html = editing_id ? buildForm(data) : "";
  screen_element.innerHTML = servicesScreen(services_list_html, form_html);

  // ---- Taps ----

  screen_element.querySelectorAll(".row").forEach((service_row) =>
    service_row.addEventListener("click", () => {
      editing_id = service_row.dataset.id;
      render(screen_element);
    })
  );

  const add_button = screen_element.querySelector("#add");
  if (add_button) {
    add_button.addEventListener("click", () => {
      editing_id = "new";
      render(screen_element);
    });
  }

  setupBackupButtons(screen_element);

  setupDeleteDataButton(screen_element);

  const service_form = screen_element.querySelector("form");
  if (!service_form) return;

  // ATM-style amount field, filled with the current amount when editing
  const editing_service = data.services.find((current_service) => current_service.id === editing_id);
  setupAmountInput(service_form.amount, editing_service ? editing_service.amount : "");

  service_form.addEventListener("submit", (submit_event) => {
    submit_event.preventDefault(); // stop the page from reloading
    const name = service_form.name.value.trim();
    const amount = readAmount(service_form.amount);
    const due_day = Number(service_form.day.value);
    const is_direct_debit = service_form.direct_debit.checked;

    if (!name || amount <= 0 || due_day < 1 || due_day > 31) {
      alert(getText("services.invalid"));
      return;
    }
    if (editing_id === "new") addService(name, amount, due_day, is_direct_debit);
    else updateService(editing_id, name, amount, due_day, is_direct_debit);

    editing_id = null;
    render(screen_element);
  });

  screen_element.querySelector("#cancel").addEventListener("click", () => {
    editing_id = null;
    render(screen_element);
  });

  const delete_button = screen_element.querySelector("#delete");
  if (delete_button) {
    delete_button.addEventListener("click", () => {
      if (confirm(getText("services.delete_confirm"))) {
        deleteService(editing_id);
        editing_id = null;
        render(screen_element);
      }
    });
  }
}

// Export/Import buttons (only shown when the form is closed).
function setupBackupButtons(screen_element) {
  const export_button = screen_element.querySelector("#export");
  if (!export_button) return;

  export_button.addEventListener("click", async () => {
    try {
      await exportBackupFile();
    } catch (export_error) {
      alert(getText("backup.export_error"));
    }
  });

  // "Importar" opens the hidden file picker; choosing a file fires "change".
  const import_file_input = screen_element.querySelector("#import-file");
  screen_element.querySelector("#import").addEventListener("click", () => import_file_input.click());

  import_file_input.addEventListener("change", async () => {
    const chosen_file = import_file_input.files[0];
    if (!chosen_file || !confirm(getText("backup.import_confirm"))) return;
    try {
      await importBackupFile(chosen_file);
      alert(getText("backup.import_done"));
      render(screen_element);
    } catch (import_error) {
      alert(getText("backup.invalid_file"));
    }
  });
}

// Delete data button (only shown when the form is closed).
function setupBackupButtons(screen_element) {
  

}

// The form, empty for a new service or filled in when editing.
function buildForm(data) {
  const empty_service = { name: "", amount: "", dueDay: "", isDirectDebit: false };
  const service = data.services.find((current_service) => current_service.id === editing_id) || empty_service;
  return serviceForm(editing_id === "new", service.name, service.dueDay, service.isDirectDebit);
}
