const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidDateString(s) {
  if (typeof s !== 'string' || !DATE_RE.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  if (Number.isNaN(d.getTime())) return false;
  // Guard against JS auto-correcting invalid dates like 2024-02-30 -> 2024-03-01
  return d.toISOString().slice(0, 10) === s;
}

function validateExpensePayload(body, { partial = false } = {}) {
  const errors = [];
  const out = {};

  // amount
  if (!partial || body.amount !== undefined) {
    const amount = Number(body.amount);
    if (body.amount === undefined || body.amount === null || body.amount === '') {
      errors.push('amount is required');
    } else if (Number.isNaN(amount)) {
      errors.push('amount must be a number');
    } else if (amount <= 0) {
      errors.push('amount must be greater than 0');
    } else {
      out.amount = Math.round(amount * 100) / 100;
    }
  }

  // description
  if (!partial || body.description !== undefined) {
    if (typeof body.description !== 'string' || body.description.trim().length === 0) {
      errors.push('description is required');
    } else if (body.description.trim().length > 500) {
      errors.push('description must be 500 characters or fewer');
    } else {
      out.description = body.description.trim();
    }
  }

  // category_id
  if (!partial || body.category_id !== undefined) {
    const categoryId = Number(body.category_id);
    if (body.category_id === undefined || body.category_id === null || body.category_id === '') {
      errors.push('category_id is required');
    } else if (!Number.isInteger(categoryId) || categoryId <= 0) {
      errors.push('category_id must be a positive integer');
    } else {
      out.category_id = categoryId;
    }
  }

  // date
  if (!partial || body.date !== undefined) {
    if (!isValidDateString(body.date)) {
      errors.push('date is required and must be a valid date in YYYY-MM-DD format');
    } else {
      out.date = body.date;
    }
  }

  return { errors, value: out };
}

function validateCategoryPayload(body, { partial = false } = {}) {
  const errors = [];
  const out = {};

  if (!partial || body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim().length === 0) {
      errors.push('name is required');
    } else if (body.name.trim().length > 100) {
      errors.push('name must be 100 characters or fewer');
    } else {
      out.name = body.name.trim();
    }
  }

  if (body.monthly_budget !== undefined && body.monthly_budget !== null && body.monthly_budget !== '') {
    const budget = Number(body.monthly_budget);
    if (Number.isNaN(budget) || budget <= 0) {
      errors.push('monthly_budget must be a positive number if provided');
    } else {
      out.monthly_budget = Math.round(budget * 100) / 100;
    }
  } else if (!partial) {
    out.monthly_budget = null;
  }

  return { errors, value: out };
}

module.exports = { isValidDateString, validateExpensePayload, validateCategoryPayload };
