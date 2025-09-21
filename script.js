const API_URL = "https://jsonplaceholder.typicode.com/users";
const state = { raw: [], view: [], page: 1, pageSize: 6, loading: false };
const els = {
  progress: () => document.getElementById("loadProgress"),
  toast: () => document.getElementById("liveToast"),
  countChip: () => document.getElementById("countChip"),
  cardsRow: () => document.getElementById("cardsRow"),
  emptyState: () => document.getElementById("emptyState"),
  loadMoreBtn: () => document.getElementById("loadMoreBtn"),
  searchInput: () => document.getElementById("searchInput"),
  sortSelect: () => document.getElementById("sortSelect"),
  citySelect: () => document.getElementById("citySelect"),
  clearBtn: () => document.getElementById("clearBtn"),
  refreshBtn: () => document.getElementById("refreshBtn"),
  exportBtn: () => document.getElementById("exportBtn"),
  modal: () => document.getElementById("detailModal"),
  modalName: () => document.getElementById("modalName"),
  modalEmail: () => document.getElementById("modalEmail"),
  modalCity: () => document.getElementById("modalCity"),
  modalInitials: () => document.getElementById("modalInitials"),
  modalAge: () => document.getElementById("modalAge"),
  modalStatus: () => document.getElementById("modalStatus"),
  modalRisk: () => document.getElementById("modalRisk"),
  modalNotes: () => document.getElementById("modalNotes"),
  modalCopyBtn: () => document.getElementById("modalCopyBtn")
};

function randomInt(min, max) { return Math.floor(Math.random()*(max-min+1))+min; }
function pick(arr) { return arr[Math.floor(Math.random()*arr.length)]; }
function initials(name) { return name.split(" ").map(w=>w[0]).join("").slice(0,2).toUpperCase(); }

function decorate(users) {
  const risks = ["Low risk","Medium risk","High risk"];
  const statuses = ["Active","Inactive","Pending"];
  return users.map(u => ({
    id: u.id,
    name: u.name,
    email: u.email,
    city: u.address?.city || "Unknown",
    age: randomInt(18, 80),
    status: pick(statuses),
    risk: pick(risks),
    notes: `${u.address?.suite || ""} ${u.address?.street || ""}, ${u.address?.city || ""}`.trim()
  }));
}

function setProgress(val) { els.progress().style.width = `${val}%`; }
function toastSuccess() { new bootstrap.Toast(els.toast()).show(); }

function renderCities(list) {
  const unique = [...new Set(list.map(x=>x.city))].sort((a,b)=>a.localeCompare(b));
  els.citySelect().innerHTML = `<option value="">All Cities</option>` + unique.map(c=>`<option value="${c}">${c}</option>`).join("");
}

function sortView() {
  const [field, dir] = els.sortSelect().value.split("-");
  const key = field === "city" ? "city" : "name";
  state.view.sort((a,b)=> dir==="asc" ? a[key].localeCompare(b[key]) : b[key].localeCompare(a[key]));
}

function filterView() {
  const term = els.searchInput().value.trim().toLowerCase();
  const city = els.citySelect().value;
  let filtered = state.raw.filter(r=>{
    const t = [r.name, r.email, r.city].join(" ").toLowerCase();
    const okT = t.includes(term);
    const okC = city ? r.city === city : true;
    return okT && okC;
  });
  state.view = filtered;
  sortView();
  els.countChip().textContent = `${state.view.length} records`;
  state.page = 1;
  renderPage(true);
}

function renderCard(item) {
  return `
    <div class="col-md-6 col-lg-4">
      <div class="card card-hover h-100 shadow-sm animate__animated animate__fadeInUp">
        <div class="card-body d-flex flex-column">
          <div class="d-flex align-items-start justify-content-between">
            <div class="d-flex align-items-center gap-2">
              <div class="avatar bg-danger-subtle text-danger fw-bold rounded-3 p-2">${initials(item.name)}</div>
              <div>
                <div class="fw-semibold">${item.name}</div>
                <div class="text-muted small">${item.email}</div>
              </div>
            </div>
            <span class="badge text-bg-light border">${item.city}</span>
          </div>
          <div class="mt-3 d-flex flex-wrap gap-2">
            <span class="chip">Age: ${item.age}</span>
            <span class="chip">${item.status}</span>
            <span class="chip">${item.risk}</span>
          </div>
          <div class="mt-auto d-flex gap-2 pt-3">
            <button class="btn btn-outline-primary w-100" data-id="${item.id}" data-action="details">Details</button>
            <a class="btn btn-primary w-100" href="mailto:${item.email}">Contact</a>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderPage(reset) {
  const row = els.cardsRow();
  const start = 0;
  const end = state.page * state.pageSize;
  const slice = state.view.slice(start, end);
  if (reset) row.innerHTML = "";
  row.insertAdjacentHTML("beforeend", slice.slice((state.page-1)*state.pageSize).map(renderCard).join(""));
  els.emptyState().classList.toggle("d-none", slice.length > 0);
  const hasMore = state.view.length > end;
  els.loadMoreBtn().classList.toggle("d-none", !hasMore);
}

function loadMore() { state.page += 1; renderPage(false); }

function handleCardClick(e) {
  const btn = e.target.closest("button[data-action='details']");
  if (!btn) return;
  const id = Number(btn.getAttribute("data-id"));
  const item = state.view.find(x=>x.id===id);
  if (!item) return;
  els.modalName().textContent = item.name;
  els.modalEmail().textContent = item.email;
  els.modalCity().textContent = item.city;
  els.modalInitials().textContent = initials(item.name);
  els.modalAge().textContent = `Age: ${item.age}`;
  els.modalStatus().textContent = item.status;
  els.modalRisk().textContent = item.risk;
  els.modalNotes().textContent = item.notes || "";
  new bootstrap.Modal(els.modal()).show();
  els.modalCopyBtn().onclick = () => navigator.clipboard.writeText(item.email);
}

function exportJSON() {
  const data = JSON.stringify(state.view, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "healthcare_census.json";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function debounce(fn, ms) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(()=>fn.apply(null,args), ms); };
}

function simulateProgress() {
  let v = 0;
  const i = setInterval(()=>{
    v = Math.min(v + Math.random()*15, 90);
    setProgress(v);
    if (state.raw.length) { setProgress(100); clearInterval(i); }
  }, 200);
}

async function fetchData() {
  if (state.loading) return;
  state.loading = true;
  setProgress(0);
  simulateProgress();
  const res = await fetch(API_URL);
  const json = await res.json();
  state.raw = decorate(json);
  state.view = [...state.raw];
  renderCities(state.raw);
  sortView();
  els.countChip().textContent = `${state.view.length} records`;
  state.page = 1;
  renderPage(true);
  toastSuccess();
  setProgress(100);
  state.loading = false;
}

function initEvents() {
  els.cardsRow().addEventListener("click", handleCardClick);
  els.loadMoreBtn().addEventListener("click", loadMore);
  els.sortSelect().addEventListener("change", filterView);
  els.citySelect().addEventListener("change", filterView);
  els.searchInput().addEventListener("input", debounce(filterView, 200));
  els.clearBtn().addEventListener("click", () => {
    els.searchInput().value = "";
    els.sortSelect().value = "name-asc";
    els.citySelect().value = "";
    filterView();
  });
  els.refreshBtn().addEventListener("click", fetchData);
  els.exportBtn().addEventListener("click", exportJSON);
}

document.addEventListener("DOMContentLoaded", () => {
  initEvents();
  fetchData();
});