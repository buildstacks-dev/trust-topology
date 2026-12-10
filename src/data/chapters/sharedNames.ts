const CLIENT_BASE_NAMES = [
  'Checkout',
  'Billing',
  'Deploy CLI',
  'Analytics',
  'Mobile BFF',
  'Invoice Cron',
  'Search Indexer',
  'Webhook Relay',
  'Fraud Scorer',
  'Report Mailer',
];

const SERVICE_BASE_NAMES = [
  'Orders API',
  'Ledger API',
  'Users API',
  'Inventory API',
  'Audit API',
  'Payments API',
  'Catalog API',
  'Shipping API',
  'Tax Engine',
  'Notify API',
];

export function getClientName(index: number): string {
  if (index < CLIENT_BASE_NAMES.length) {
    return CLIENT_BASE_NAMES[index];
  }
  return `Caller ${String(index + 1).padStart(2, '0')}`;
}

export function getServiceName(index: number): string {
  if (index < SERVICE_BASE_NAMES.length) {
    return SERVICE_BASE_NAMES[index];
  }
  return `Service ${String(index + 1).padStart(2, '0')}`;
}

export function toHostSlug(displayName: string): string {
  return displayName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}
