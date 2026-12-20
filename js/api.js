// Fetch + async/await against JSONPlaceholder (a free fake REST API).
// GET imports sample data; POST/PUT/DELETE mirror local changes and return real status codes.
const BASE = 'https://jsonplaceholder.typicode.com';
const CATEGORIES = ['Food', 'Transport', 'Shopping', 'Bills', 'Health', 'Entertainment', 'Other'];

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    ...options,
  });
  if (!res.ok) {
    // Map status codes to friendly messages
    const msg = res.status === 404 ? 'Resource not found (404).'
      : res.status >= 500 ? `Server error (${res.status}). Try again later.`
      : `Request failed (${res.status}).`;
    throw new Error(msg);
  }
  return res.json();
}

// GET – turn sample posts into expense objects
export async function fetchSampleExpenses(limit = 5) {
  const posts = await request(`/posts?_limit=${limit}`);
  const today = new Date();
  return posts.map((p, i) => {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    return {
      id: `api-${p.id}-${Date.now()}`,
      title: p.title.split(' ').slice(0, 3).join(' '),
      amount: Math.round((p.id * 137.5 + 99) * 100) / 100,
      category: CATEGORIES[p.id % CATEGORIES.length],
      date: d.toISOString().slice(0, 10),
    };
  });
}

// POST / PUT / DELETE – fire-and-report sync calls
export const syncCreate = (expense) => request('/posts', { method: 'POST', body: JSON.stringify(expense) });
export const syncUpdate = (expense) => request('/posts/1', { method: 'PUT', body: JSON.stringify(expense) });
export const syncDelete = () => request('/posts/1', { method: 'DELETE' });
