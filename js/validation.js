// Pure validation: returns an object of { field: message } (empty = valid)
export function validateExpense({ title, amount, category, date }) {
  const errors = {};
  if (!title.trim()) errors.title = 'Enter a title.';
  else if (title.trim().length < 3) errors.title = 'Title must be at least 3 characters.';

  const n = Number(amount);
  if (amount === '' || Number.isNaN(n)) errors.amount = 'Enter an amount.';
  else if (n <= 0) errors.amount = 'Amount must be greater than 0.';
  else if (n > 10_000_000) errors.amount = 'Amount is too large.';

  if (!category) errors.category = 'Choose a category.';

  if (!date) errors.date = 'Pick a date.';
  else if (new Date(date) > new Date()) errors.date = 'Date cannot be in the future.';
  return errors;
}
