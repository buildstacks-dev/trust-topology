const CLIENT_BASE_NAMES = [
  'web-checkout',
  'billing-worker',
  'cli-deploy',
  'analytics-etl',
  'mobile-bff',
  'invoice-cron',
  'search-indexer',
  'webhook-relay',
  'fraud-scorer',
  'report-mailer',
];

const SERVICE_BASE_NAMES = [
  'orders-api',
  'ledger-db',
  'users-svc',
  'inventory-api',
  'audit-stream',
  'payments-gw',
  'catalog-svc',
  'shipping-api',
  'tax-engine',
  'notify-svc',
];

export function getClientName(index: number): string {
  if (index < CLIENT_BASE_NAMES.length) {
    return CLIENT_BASE_NAMES[index];
  }
  return `client-${String(index + 1).padStart(2, '0')}`;
}

export function getServiceName(index: number): string {
  if (index < SERVICE_BASE_NAMES.length) {
    return SERVICE_BASE_NAMES[index];
  }
  return `service-${String(index + 1).padStart(2, '0')}`;
}
