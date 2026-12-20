import { validateExpense } from './validation.js';
import { loadExpenses, saveExpenses } from './storage.js';
import { fetchSampleExpenses, syncCreate, syncUpdate, syncDelete } from './api.js';

const $ = (id) => document.getElementById(id);
const fmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

let expenses = loadExpenses();
let editingId = null;

/* ---------- Status (loading / error / success) ---------- */
function setStatus(msg, isError = false) {
  const el = $('status');
  el.textContent = msg;
  el.className = isError ? 'error' : '';
}

// Wraps an async API call with loading + error handling
async function withStatus(label, fn) {
  setStatus(`${label}…`);
  try {
    const result = await fn();
    setStatus('Done.');
    setTimeout(() => setStatus(''), 2000);
    return result;
  } catch (err) {
    setStatus(err.message || 'Network error. Check your connection.', true);
    return null;
  }
}

/* ---------- Rendering ---------- */
function render() {
  renderFilter();
  renderList();
  renderDashboard();
}

function renderFilter() {
  const sel = $('filter');
  const current = sel.value;
  const cats = [...new Set(expenses.map((e) => e.category))].sort();
  sel.innerHTML = '<option value="">All categories</option>' +
    cats.map((c) => `<option ${c === current ? 'selected' : ''}>${c}</option>`).join('');
}

function renderList() {
  const filter = $('filter').value;
  const items = expenses
    .filter((e) => !filter || e.category === filter)
    .sort((a, b) => b.date.localeCompare(a.date));
  const ul = $('expenseList');
  ul.innerHTML = '';
  if (!items.length) {
    ul.innerHTML = '<li class="empty">No expenses yet. Add your first one using the form.</li>';
    return;
  }
  for (const e of items) {
    const li = document.createElement('li');
    li.innerHTML = `
      <div><strong></strong><div class="meta"></div></div>
      <div class="amt"></div>
      <div class="btns">
        <button class="ghost" data-act="edit">Edit</button>
        <button class="danger" data-act="delete">Delete</button>
      </div>`;
    li.querySelector('strong').textContent = e.title; // textContent avoids HTML injection
    li.querySelector('.meta').textContent = `${e.category} · ${e.date}`;
    li.querySelector('.amt').textContent = fmt.format(e.amount);
    li.dataset.id = e.id;
    ul.append(li);
  }
}

function renderDashboard() {
  const total = expenses.reduce((sum, e) => sum + e.amount, 0);
  $('totalAmount').textContent = fmt.format(total);
  $('totalMeta').textContent = expenses.length
    ? `${expenses.length} expense${expenses.length > 1 ? 's' : ''} recorded`
    : 'No expenses yet';

  const month = new Date().toISOString().slice(0, 7);
  const monthTotal = expenses.filter((e) => e.date.startsWith(month)).reduce((s, e) => s + e.amount, 0);
  $('thisMonth').textContent = fmt.format(monthTotal);

  const byCat = {};
  for (const e of expenses) byCat[e.category] = (byCat[e.category] || 0) + e.amount;
  const sorted = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
  $('topCategory').textContent = sorted.length ? sorted[0][0] : '–';

  const max = sorted.length ? sorted[0][1] : 1;
  $('categorySummary').innerHTML = sorted
    .map(([c, v]) => `<li><span>${c}</span><div class="bar"><i style="width:${(v / max) * 100}%"></i></div><span>${fmt.format(v)}</span></li>`)
    .join('');
}

/* ---------- Form ---------- */
function readForm() {
  return {
    title: $('title').value,
    amount: $('amount').value,
    category: $('category').value,
    date: $('date').value,
  };
}

function showErrors(errors) {
  for (const f of ['title', 'amount', 'category', 'date']) {
    document.querySelector(`.err[data-for="${f}"]`).textContent = errors[f] || '';
    $(f).classList.toggle('invalid', Boolean(errors[f]));
  }
}

function resetForm() {
  $('expenseForm').reset();
  $('date').value = new Date().toISOString().slice(0, 10);
  $('date').max = $('date').value;
  editingId = null;
  $('formTitle').textContent = 'Add expense';
  $('submitBtn').textContent = 'Add expense';
  $('cancelBtn').hidden = true;
  showErrors({});
}

$('expenseForm').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  const values = readForm();
  const errors = validateExpense(values);
  showErrors(errors);
  if (Object.keys(errors).length) return;

  const data = {
    title: values.title.trim(),
    amount: Math.round(Number(values.amount) * 100) / 100,
    category: values.category,
    date: values.date,
  };

  $('submitBtn').disabled = true;
  if (editingId) {
    const idx = expenses.findIndex((e) => e.id === editingId);
    expenses[idx] = { ...expenses[idx], ...data };
    saveExpenses(expenses);
    render();
    await withStatus('Syncing update', () => syncUpdate(expenses[idx]));
  } else {
    const expense = { id: crypto.randomUUID(), ...data };
    expenses.push(expense);
    saveExpenses(expenses);
    render();
    await withStatus('Syncing new expense', () => syncCreate(expense));
  }
  $('submitBtn').disabled = false;
  resetForm();
});

$('cancelBtn').addEventListener('click', resetForm);
$('filter').addEventListener('change', renderList);

/* ---------- Edit / delete (event delegation) ---------- */
$('expenseList').addEventListener('click', async (ev) => {
  const btn = ev.target.closest('button[data-act]');
  if (!btn) return;
  const id = btn.closest('li').dataset.id;
  const expense = expenses.find((e) => e.id === id);

  if (btn.dataset.act === 'edit') {
    editingId = id;
    $('title').value = expense.title;
    $('amount').value = expense.amount;
    $('category').value = expense.category;
    $('date').value = expense.date;
    $('formTitle').textContent = 'Edit expense';
    $('submitBtn').textContent = 'Save changes';
    $('cancelBtn').hidden = false;
    $('title').focus();
  } else if (confirm(`Delete "${expense.title}"?`)) {
    expenses = expenses.filter((e) => e.id !== id);
    saveExpenses(expenses);
    render();
    await withStatus('Syncing delete', syncDelete);
  }
});

/* ---------- API import ---------- */
$('importBtn').addEventListener('click', async () => {
  const btn = $('importBtn');
  btn.disabled = true;
  const imported = await withStatus('Importing sample expenses', () => fetchSampleExpenses(5));
  btn.disabled = false;
  if (imported) {
    expenses = [...expenses, ...imported];
    saveExpenses(expenses);
    render();
  }
});

resetForm();
render();
