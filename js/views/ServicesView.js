// views/ServicesView.js: the "Serviços" screen.
// Shows the list of services and a form to add, edit or delete one.
// It reads and changes data only through Storage.js.

import { load, addService, updateService, deleteService } from "../Storage.js";
import {
  formatMoney,
  getServiceAmount,
  getSortedSubservices,
  sortByDueDay,
} from "../Calculations.js";
import { setupAmountInput, readAmount } from "../AmountInput.js";
import { getText } from "../TextProperties.js";
import {
  servicesScreen,
  serviceRow,
  emptyServicesMessage,
  serviceForm,
  subserviceFields,
  memberFields,
} from "../templates/ServicesTemplates.js";

// Which service is open in the form:
// null = form closed, "new" = adding a new one, or the id of the one being edited.
let editing_id = null;

// Draws the screen inside screen_element (the <main> of index.html).
export function render(screen_element) {
  const data = load();
  const services = sortByDueDay(data.services);

  // One row per service. Tapping a row opens it in the form.
  const services_list_html = services.length
    ? services
        .map((service) =>
          serviceRow(
            service.id,
            service.name,
            buildDaysText(service),
            formatMoney(getServiceAmount(service)),
            service.isDirectDebit,
            service.members.length > 0,
          ),
        )
        .join("")
    : emptyServicesMessage();

  const editing_service = data.services.find(
    (current_service) => current_service.id === editing_id,
  );
  const form_html = editing_id ? buildForm(editing_service) : "";
  screen_element.innerHTML = servicesScreen(services_list_html, form_html);

  // ---- Taps ----

  screen_element.querySelectorAll(".row").forEach((service_row) =>
    service_row.addEventListener("click", () => {
      editing_id = service_row.dataset.id;
      render(screen_element);
    }),
  );

  const add_button = screen_element.querySelector("#add");
  if (add_button) {
    add_button.addEventListener("click", () => {
      editing_id = "new";
      render(screen_element);
    });
  }

  const service_form = screen_element.querySelector("form");
  if (!service_form) return;

  // ATM-style amount fields, filled with the current amounts when editing
  const subservices = editing_service
    ? getSortedSubservices(editing_service)
    : [];
  service_form
    .querySelectorAll(".subservice")
    .forEach((subservice_element, subservice_index) => {
      const subservice = subservices[subservice_index];
      setupSubserviceFields(
        subservice_element,
        subservice ? subservice.amount : "",
      );
    });

  // "+ Adicionar pagamento": adds empty fields for one more payment
  const subservice_list = service_form.querySelector(".subservice_list");
  service_form
    .querySelector("#add_subservice")
    .addEventListener("click", () => {
      subservice_list.insertAdjacentHTML(
        "beforeend",
        subserviceFields("", "", ""),
      );
      setupSubserviceFields(subservice_list.lastElementChild, "");
    });

  // People who pay you back: ATM-style share, filled in when editing
  const members = editing_service ? editing_service.members : [];
  service_form
    .querySelectorAll(".member")
    .forEach((member_element, member_index) => {
      const member = members[member_index];
      setupMemberFields(member_element, member ? member.share : "");
    });

  // "+ Adicionar pessoa": adds empty fields for one more person
  const member_list = service_form.querySelector(".member_list");
  service_form.querySelector("#add_member").addEventListener("click", () => {
    member_list.insertAdjacentHTML("beforeend", memberFields("", ""));
    setupMemberFields(member_list.lastElementChild, "");
    member_list.lastElementChild.querySelector("[name=member_name]").focus();
  });

  service_form.addEventListener("submit", (submit_event) => {
    submit_event.preventDefault(); // stop the page from reloading
    const name = service_form.name.value.trim();
    const is_direct_debit = service_form.direct_debit.checked;
    const subservice_elements = [
      ...service_form.querySelectorAll(".subservice"),
    ];
    const has_many_subservices = subservice_elements.length > 1;

    const form_subservices = subservice_elements.map((subservice_element) => ({
      id: subservice_element.dataset.id || null,
      // With only one payment the description is hidden, so it is left empty
      name: has_many_subservices
        ? subservice_element
            .querySelector("[name=subservice_name]")
            .value.trim()
        : "",
      amount: readAmount(
        subservice_element.querySelector("[name=subservice_amount]"),
      ),
      dueDay: Number(
        subservice_element.querySelector("[name=subservice_day]").value,
      ),
    }));

    const is_invalid_subservice = form_subservices.some(
      (subservice) =>
        subservice.amount <= 0 ||
        subservice.dueDay < 1 ||
        subservice.dueDay > 31,
    );
    if (!name || is_invalid_subservice) {
      alert(getText("services.invalid"));
      return;
    }
    if (
      has_many_subservices &&
      form_subservices.some((subservice) => !subservice.name)
    ) {
      alert(getText("services.invalid_subservice_name"));
      return;
    }

    const form_members = [...service_form.querySelectorAll(".member")].map(
      (member_element) => ({
        id: member_element.dataset.id || null,
        name: member_element.querySelector("[name=member_name]").value.trim(),
        share: readAmount(member_element.querySelector("[name=member_share]")),
      }),
    );
    if (form_members.some((member) => !member.name || member.share <= 0)) {
      alert(getText("services.invalid_member"));
      return;
    }

    if (editing_id === "new")
      addService(name, is_direct_debit, form_subservices, form_members);
    else
      updateService(
        editing_id,
        name,
        is_direct_debit,
        form_subservices,
        form_members,
      );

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

// Prepares the fields of one person: ATM-style share and the remove button.
function setupMemberFields(member_element, initial_share) {
  setupAmountInput(
    member_element.querySelector("[name=member_share]"),
    initial_share,
  );
  member_element
    .querySelector(".remove_member")
    .addEventListener("click", () => member_element.remove());
}

// Prepares the fields of one payment: ATM-style amount and the remove button.
function setupSubserviceFields(subservice_element, initial_amount) {
  setupAmountInput(
    subservice_element.querySelector("[name=subservice_amount]"),
    initial_amount,
  );
  subservice_element
    .querySelector(".remove_subservice")
    .addEventListener("click", () => subservice_element.remove());
}

// "dia 5" for a normal service, "2 pagamentos (dias 5, 20)" with subservices.
function buildDaysText(service) {
  const subservices = getSortedSubservices(service);
  if (subservices.length === 1) {
    return getText("services.due_day", subservices[0].dueDay);
  }
  const days_text = subservices
    .map((subservice) => subservice.dueDay)
    .join(", ");
  return getText("services.subservices_summary", subservices.length, days_text);
}

// The form, empty for a new service or filled in when editing.
function buildForm(service) {
  if (!service) {
    return serviceForm(true, "", false, subserviceFields("", "", ""), "");
  }
  const subservices_html = getSortedSubservices(service)
    .map((subservice) =>
      subserviceFields(subservice.id, subservice.name, subservice.dueDay),
    )
    .join("");
  const members_html = service.members
    .map((member) => memberFields(member.id, member.name))
    .join("");
  return serviceForm(
    false,
    service.name,
    service.isDirectDebit,
    subservices_html,
    members_html,
  );
}
