// Pure server-side validation, sanitization, and aggregation helpers

export function parsePositiveIntId(raw: unknown): number | null {
  if (typeof raw === 'number') {
    return Number.isInteger(raw) && raw > 0 && raw <= 2147483647 ? raw : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const num = Number(trimmed);
    return Number.isSafeInteger(num) && num > 0 && num <= 2147483647 ? num : null;
  }
  return null;
}

export function isSafeUrl(raw: string, allowRelative = true): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  // Reject ASCII control characters / embedded newlines
  if (/[\u0000-\u001F\u007F]/.test(trimmed)) return false;

  if (allowRelative && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function escapeCsvCell(val: unknown): string {
  const str = String(val ?? '');
  const isNumeric = typeof val === 'number' && Number.isFinite(val);
  const needsFormulaGuard = !isNumeric && /^[=+\-@\t\r]/.test(str);
  const safe = needsFormulaGuard ? `'${str}` : str;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function isPgErrorCode(error: unknown, code: string): boolean {
  if (!error || typeof error !== 'object') return false;
  const errObj = error as { code?: unknown; cause?: { code?: unknown } };
  return errObj.code === code || errObj.cause?.code === code;
}

export interface OrderLineInput {
  productId: number;
  variantId: number;
  quantity: number;
}

export function aggregateOrderLineItems(
  inputs: OrderLineInput[]
): { items: OrderLineInput[]; error?: string } {
  const byVariant = new Map<number, OrderLineInput>();
  for (const item of inputs) {
    if (
      !Number.isInteger(item.productId) ||
      item.productId <= 0 ||
      !Number.isInteger(item.variantId) ||
      item.variantId <= 0 ||
      !Number.isInteger(item.quantity) ||
      item.quantity <= 0
    ) {
      return { items: [], error: 'Invalid cart item quantity or identifier.' };
    }
    const existing = byVariant.get(item.variantId);
    if (existing) {
      if (existing.productId !== item.productId) {
        return { items: [], error: 'Conflicting product and variant reference in order items.' };
      }
      existing.quantity += item.quantity;
      if (existing.quantity > 50) {
        return { items: [], error: 'Maximum quantity per item is 50 units.' };
      }
    } else {
      byVariant.set(item.variantId, {
        productId: item.productId,
        variantId: item.variantId,
        quantity: item.quantity,
      });
    }
  }
  return { items: Array.from(byVariant.values()) };
}
