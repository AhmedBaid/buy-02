import { request } from '@playwright/test';
import { E2E_API_BASE_URL } from './test-config';

const STARTUP_TIMEOUT_MS = 180_000;
const RETRY_DELAY_MS = 2_000;

export default async function globalSetup(): Promise<void> {
  const api = await request.newContext({
    ignoreHTTPSErrors: true,
    timeout: 5_000,
  });
  const deadline = Date.now() + STARTUP_TIMEOUT_MS;
  let lastCheck = 'No health check completed.';

  try {
    while (Date.now() < deadline) {
      try {
        const [products, registration, addresses] = await Promise.all([
          api.get(`${E2E_API_BASE_URL}/products`),
          api.post(`${E2E_API_BASE_URL}/auth/register`, { data: {} }),
          api.get(`${E2E_API_BASE_URL}/address`),
        ]);
        const statuses = [
          `products=${products.status()}`,
          `registration=${registration.status()}`,
          `addresses=${addresses.status()}`,
        ];
        lastCheck = statuses.join(', ');

        if (
          products.status() === 200
          && registration.status() === 400
          && addresses.status() === 401
        ) {
          return;
        }
      } catch (error) {
        lastCheck = error instanceof Error ? error.message : String(error);
      }

      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }

    throw new Error(
      `Backend services were not ready after ${STARTUP_TIMEOUT_MS / 1_000} seconds. Last check: ${lastCheck}`,
    );
  } finally {
    await api.dispose();
  }
}
