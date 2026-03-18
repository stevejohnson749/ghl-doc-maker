/**
 * Data Mapping / Formatting Utility
 * Converts raw API/dynamic fields into human-readable labels and values.
 *
 * Design goals:
 * - Never leak raw keys into final document output.
 * - Be safe with null/undefined.
 * - Backward-compatible: if no mapping exists, generate a readable label.
 */
const DEFAULT_CURRENCY = 'USD';

const FIELD_LABELS = {
  total_amount: 'Total Cost',
  totalAmount: 'Total Cost',
  amount: 'Amount',
  currency: 'Currency',
  created_at: 'Project Start Date',
  createdAt: 'Project Start Date',
  start_date: 'Project Start Date',
  startDate: 'Project Start Date',
  end_date: 'Target End Date',
  endDate: 'Target End Date',
  timeline: 'Timeline',
  client_name: 'Client Name',
  clientName: 'Client Name',
  project_name: 'Project Name',
  projectName: 'Project Name',
  owner: 'Owner',
  status: 'Status',
};

function isPlainObject(value) {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}

function toTitleCaseFromKey(key) {
  const cleaned = String(key || '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_\-]+/g, ' ')
    .trim();

  if (!cleaned) return 'Field';

  return cleaned
    .split(/\s+/g)
    .map(part => part ? (part[0].toUpperCase() + part.slice(1)) : part)
    .join(' ');
}

function tryFormatDate(value) {
  const raw = typeof value === 'string' ? value : null;
  if (!raw) return null;

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;

  return parsed.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

function tryFormatCurrency(value, currency = DEFAULT_CURRENCY) {
  const num = typeof value === 'number' ? value : (typeof value === 'string' ? Number(value) : NaN);
  if (!Number.isFinite(num)) return null;

  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(num);
  } catch {
    return `$${num.toFixed(2)}`;
  }
}

function formatValue(keyPath, value, context) {
  if (value === null || value === undefined || value === '') return null;

  if (typeof value === 'boolean') return value ? 'Yes' : 'No';

  if (typeof value === 'number') {
    const lower = keyPath.toLowerCase();
    const currency = (context && typeof context.currency === 'string' && context.currency.trim())
      ? context.currency.trim()
      : DEFAULT_CURRENCY;

    if (/(amount|price|cost|total|budget)/.test(lower)) {
      return tryFormatCurrency(value, currency) || String(value);
    }
    return String(value);
  }

  if (typeof value === 'string') {
    const lower = keyPath.toLowerCase();

    if (/(date|created_at|createdat|start|end)/.test(lower)) {
      return tryFormatDate(value) || value;
    }

    // Currency-like numbers sent as strings
    if (/(amount|price|cost|total|budget)/.test(lower)) {
      const currency = (context && typeof context.currency === 'string' && context.currency.trim())
        ? context.currency.trim()
        : DEFAULT_CURRENCY;
      return tryFormatCurrency(value, currency) || value;
    }

    return value.trim();
  }

  if (Array.isArray(value)) {
    const cleaned = value
      .map(v => (typeof v === 'string' ? v.trim() : v))
      .filter(v => v !== null && v !== undefined && v !== '');

    if (cleaned.length === 0) return null;

    // For arrays of primitives, join into a readable list.
    if (cleaned.every(v => ['string', 'number', 'boolean'].includes(typeof v))) {
      return cleaned.map(v => String(v)).join(', ');
    }

    // For arrays of objects, summarize.
    return `${cleaned.length} items`;
  }

  if (isPlainObject(value)) {
    // Avoid dumping nested objects verbatim into prompts/docs.
    return 'Provided (structured data)';
  }

  return String(value);
}

function flattenObject(input, prefix = '') {
  const out = [];
  if (!isPlainObject(input)) return out;

  for (const [key, value] of Object.entries(input)) {
    const keyPath = prefix ? `${prefix}.${key}` : key;
    if (isPlainObject(value)) {
      out.push(...flattenObject(value, keyPath));
      continue;
    }
    out.push({ keyPath, key, value });
  }
  return out;
}

/**
 * Convert raw API/dynamic data into a labeled list.
 * @param {unknown} apiData
 * @returns {{ label: string, value: string }[]}
 */
function mapApiDataToLabels(apiData) {
  if (!isPlainObject(apiData)) return [];

  const flat = flattenObject(apiData);
  const context = apiData;

  const mapped = flat
    .map(({ keyPath, key, value }) => {
      const label = FIELD_LABELS[key] || FIELD_LABELS[keyPath] || toTitleCaseFromKey(key);
      const formatted = formatValue(keyPath, value, context);
      if (!formatted) return null;
      return { label, value: formatted };
    })
    .filter(Boolean);

  // De-dupe by label (keep first)
  const seen = new Set();
  const deduped = [];
  for (const item of mapped) {
    if (seen.has(item.label)) continue;
    seen.add(item.label);
    deduped.push(item);
  }

  return deduped;
}

function apiDataAsBulletList(apiData) {
  const items = mapApiDataToLabels(apiData);
  if (items.length === 0) return '';
  return items.map(i => `- ${i.label}: ${i.value}`).join('\n');
}

module.exports = {
  mapApiDataToLabels,
  apiDataAsBulletList,
  toTitleCaseFromKey,
};

