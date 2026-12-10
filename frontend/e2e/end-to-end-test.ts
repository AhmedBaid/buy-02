import { expect, test, type Page, type Route } from '@playwright/test';

const clientUser = {
  id: 17,
  avatar: null,
  name: 'Taylor Client',
  email: 'taylor@example.com',
  role: 'CLIENT',
  token: 'e2e-client-token',
};

const product = {
  id: 'product-1',
  name: 'Wireless Keyboard',
  description: 'A compact mechanical keyboard',
  price: 250,
  quantity: 5,
  category: 'Electronics',
  userId: 'seller-1',
  imageUrls: [],
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  currentMediaIndex: 0,
  isMenuOpen: false,
};

const address = {
  id: 'address-1',
  fullName: 'Taylor Client',
  phone: '+212600000000',
  street: '123 Market Street',
  city: 'Rabat',
  postalCode: 10000,
  country: 'Morocco',
};

const order = {
  id: 'order-12345678',
  orderGroupId: 'group-12345678',
  totalPrice: 250,
  status: 'PENDING',
  items: [
    {
      productId: product.id,
      productName: product.name,
      category: product.category,
      productImage: [],
      quantity: 1,
      price: product.price,
    },
  ],
  shippingAddress: {
    fullName: address.fullName,
    phone: address.phone,
    street: address.street,
    city: address.city,
    postalCode: address.postalCode,
    country: address.country,
  },
  createdAt: '2026-01-01T00:00:00Z',
};

async function respondWithJson(route: Route, body: unknown, status = 200): Promise<void> {
  await route.fulfill({
    status,
    contentType: 'application/json',
    body: JSON.stringify(body),
  });
}

async function mockAnonymousSession(page: Page): Promise<void> {
  await page.route('**/api/profile/me', (route) => respondWithJson(route, null));
}

async function mockClientSession(page: Page): Promise<void> {
  await page.addInitScript(() => localStorage.setItem('token', 'e2e-client-token'));
  await page.route('**/api/profile/me', (route) => respondWithJson(route, clientUser));
}

async function mockProductList(page: Page): Promise<void> {
  await page.route('**/api/products*', (route) =>
    respondWithJson(route, {
      content: [product],
      page: {
        size: 20,
        number: 0,
        totalElements: 1,
        totalPages: 1,
      },
    }),
  );
}

test('customers can register as clients', async ({ page }) => {
  let registrationPayload: Record<string, unknown> | undefined;

  await mockAnonymousSession(page);
  await page.route('**/api/auth/register', async (route) => {
    registrationPayload = route.request().postDataJSON();
    await respondWithJson(route, clientUser);
  });

  await page.goto('/auth/register');
  await page.getByLabel('Full Name').fill(clientUser.name);
  await page.getByLabel('Enter your email').fill(clientUser.email);
  await page.getByRole('button', { name: 'CLIENT', exact: true }).click();
  await page.getByLabel('Create Password').fill('e2e-password');

  const passwordToggle = page.getByRole('button', { name: 'Show password' });
  await passwordToggle.click();
  await expect(page.getByLabel('Create Password')).toHaveAttribute('type', 'text');
  await page.getByRole('button', { name: 'Hide password' }).click();

  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(registrationPayload).toEqual({
    name: clientUser.name,
    email: clientUser.email,
    role: 'CLIENT',
    password: 'e2e-password',
  });

  await page.getByRole('button', { name: 'Toggle menu' }).click();
  await expect(page.getByText(clientUser.name)).toBeVisible();
  await expect(page.getByText('CLIENT', { exact: true })).toBeVisible();
});

test('customers can log in, see errors, and toggle their password', async ({ page }) => {
  let loginPayload: Record<string, unknown> | undefined;
  let loginAttempts = 0;

  await mockAnonymousSession(page);
  await page.route('**/api/auth/login', async (route) => {
    loginPayload = route.request().postDataJSON();
    loginAttempts++;
    if (loginAttempts === 1) {
      await respondWithJson(route, { message: 'Email or password is incorrect.' }, 401);
      return;
    }
    await respondWithJson(route, clientUser);
  });

  await page.goto('/auth/login');
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await expect(page.getByText('Email is required.')).toBeVisible();
  await expect(page.getByText('Password is required.')).toBeVisible();

  await page.getByLabel('Enter your email').fill(clientUser.email);
  const passwordInput = page.getByLabel('Enter your Password');
  await passwordInput.fill('wrong-password');
  const passwordToggle = page.locator('form button[type="button"]');
  await passwordToggle.click();
  await expect(passwordInput).toHaveAttribute('type', 'text');
  await passwordToggle.click();

  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Email or password is incorrect.');

  await passwordInput.fill('correct-password');
  await page.getByRole('button', { name: 'Login', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(loginAttempts).toBe(2);
  expect(loginPayload).toEqual({
    email: clientUser.email,
    password: 'correct-password',
  });

  await page.getByRole('button', { name: 'Toggle menu' }).click();
  await expect(page.getByText(clientUser.name)).toBeVisible();
  await page.getByRole('button', { name: 'Close menu' }).click();

  const themeToggle = page.locator('header button[title="Toggle colour theme"]');
  const initialTheme = await themeToggle.getAttribute('aria-pressed');
  await themeToggle.click();
  await expect(themeToggle).toHaveAttribute(
    'aria-pressed',
    initialTheme === 'true' ? 'false' : 'true',
  );
  await themeToggle.click();

  await page.getByRole('button', { name: 'Toggle menu' }).click();
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByRole('link', { name: 'Register', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Log out' })).toHaveCount(0);
});

test('customers can search, filter, and sort products', async ({ page }) => {
  let latestProductsQuery: URL | undefined;

  await mockAnonymousSession(page);
  await page.route('**/api/products*', async (route) => {
    latestProductsQuery = new URL(route.request().url());
    await respondWithJson(route, {
      content: [product],
      page: {
        size: 20,
        number: 0,
        totalElements: 1,
        totalPages: 1,
      },
    });
  });

  await page.goto('/products');
  await expect(page.getByRole('heading', { name: product.name })).toBeVisible();

  await page.getByLabel('Search products by name').fill('Wireless');
  await page.getByRole('button', { name: 'Electronics', exact: true }).click();

  const maximumPrice = page.getByLabel('Maximum price');
  await maximumPrice.focus();
  await maximumPrice.press('Home');
  for (let step = 0; step < 5; step++) {
    await maximumPrice.press('ArrowRight');
  }

  const minimumPrice = page.getByLabel('Minimum price');
  await minimumPrice.focus();
  await minimumPrice.press('ArrowRight');

  await expect(minimumPrice).toHaveValue('100');
  await expect(maximumPrice).toHaveValue('500');

  await page.getByRole('button', { name: /Search/ }).click();
  await expect.poll(() => latestProductsQuery?.searchParams.get('name')).toBe('Wireless');

  await page.getByLabel('Sort by').selectOption('price,asc');
  await expect.poll(() => latestProductsQuery?.searchParams.get('sort')).toBe('price,asc');

  expect(latestProductsQuery?.pathname).toBe('/api/products');
  expect(latestProductsQuery?.searchParams.get('page')).toBe('0');
  expect(latestProductsQuery?.searchParams.get('category')).toBe('Electronics');
  expect(latestProductsQuery?.searchParams.get('minPrice')).toBe('100');
  expect(latestProductsQuery?.searchParams.get('maxPrice')).toBe('500');
});

test('customers can add products to the cart and complete checkout', async ({ page }) => {
  let cartQuantity = 0;
  let savedAddresses: (typeof address)[] = [];
  let addressPayload: Record<string, unknown> | undefined;
  let orderPayload: Record<string, unknown> | undefined;

  await mockClientSession(page);
  await mockProductList(page);
  await page.route('**/api/cart/**', async (route) => {
    const request = route.request();
    const pathname = new URL(request.url()).pathname;

    if (pathname === `/api/cart/add/item/${product.id}`) {
      cartQuantity = 1;
      await route.fulfill({ status: 204 });
      return;
    }
    if (pathname === `/api/cart/items/${product.id}/increase`) {
      cartQuantity++;
      await route.fulfill({ status: 204 });
      return;
    }
    if (pathname === `/api/cart/items/${product.id}/decrease`) {
      cartQuantity--;
      await route.fulfill({ status: 204 });
      return;
    }
    if (pathname === '/api/cart/my-cart') {
      await respondWithJson(
        route,
        cartQuantity > 0 ? [{ ...product, productId: product.id, quantity: cartQuantity }] : [],
      );
      return;
    }
    throw new Error(`Unexpected cart request: ${request.method()} ${pathname}`);
  });
  await page.route('**/api/address', (route) => respondWithJson(route, savedAddresses));
  await page.route('**/api/address/add', async (route) => {
    addressPayload = route.request().postDataJSON();
    savedAddresses = [{ ...address, ...addressPayload }];
    await respondWithJson(route, savedAddresses[0]);
  });
  await page.route('**/api/order/create', async (route) => {
    orderPayload = route.request().postDataJSON();
    cartQuantity = 0;
    await respondWithJson(route, [order]);
  });
  await page.route('**/api/order/client', (route) => respondWithJson(route, [[order]]));
  await page.route(`**/api/order/client/${order.id}`, (route) => respondWithJson(route, order));

  await page.goto('/products');
  await page.getByRole('button', { name: 'Add to Cart' }).click();
  await expect.poll(() => cartQuantity).toBe(1);

  await page.getByRole('button', { name: 'Toggle menu' }).click();
  await page.getByRole('link', { name: 'My Cart' }).click();
  await expect(page.getByRole('heading', { name: 'Your cart' })).toBeVisible();

  const quantity = page.getByRole('group', { name: 'Quantity' }).locator('output');
  await expect(quantity).toHaveText('1');
  await page.getByRole('button', { name: 'Increase' }).click();
  await expect(quantity).toHaveText('2');
  await expect(page.locator('.total strong')).toHaveText('500 MAD');
  await page.getByRole('button', { name: 'Decrease' }).click();
  await expect(quantity).toHaveText('1');

  const selectItem = page.getByLabel(`Select ${product.name}`);
  await selectItem.uncheck();
  await expect(page.getByRole('button', { name: 'Checkout' })).toBeDisabled();
  await selectItem.check();

  await page.getByRole('button', { name: 'Checkout' }).click();
  await expect(page.getByRole('heading', { name: 'Where should we deliver?' })).toBeVisible();
  await page.getByRole('button', { name: 'Add address' }).click();

  const addressDialog = page.getByRole('dialog', { name: 'Add address' });
  await addressDialog.getByLabel('Full name').fill(address.fullName);
  await addressDialog.getByLabel('Phone number').fill(address.phone);
  await addressDialog.getByLabel('Street address').fill(address.street);
  await addressDialog.getByLabel('City').fill(address.city);
  await addressDialog.getByLabel('Postal code').fill(String(address.postalCode));
  await addressDialog.getByLabel('Country').fill(address.country);
  await addressDialog.getByRole('button', { name: 'Add address', exact: true }).click();

  await expect(page.getByRole('button', { name: 'Selected' })).toBeVisible();
  expect(addressPayload).toEqual({
    fullName: address.fullName,
    phone: address.phone,
    street: address.street,
    city: address.city,
    postalCode: address.postalCode,
    country: address.country,
  });

  await page.getByRole('button', { name: 'Review order' }).click();
  await expect(page.getByRole('heading', { name: 'Review your order' })).toBeVisible();
  await expect(
    page.getByText(`${address.street}, ${address.city}, ${address.postalCode}, ${address.country}`),
  ).toBeVisible();
  await expect(page.getByText('Order total')).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'Place order' }).click();

  await expect(page.getByRole('status')).toContainText('Order placed successfully');
  expect(orderPayload).toEqual({
    addressId: address.id,
    selectedItems: [{
      productId: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
    }],
  });
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByText('Your cart is empty.')).toBeVisible();

  await page.getByRole('button', { name: 'Toggle menu' }).click();
  await page.getByRole('link', { name: 'Order tracking' }).click();
  await expect(page.getByText(`Order group #${order.orderGroupId.slice(0, 8)}`)).toBeVisible();
  await page.getByRole('link', { name: 'Track order' }).click();
  await expect(page.getByRole('heading', { name: `Order #${order.id.slice(0, 8)}` })).toBeVisible();
  await expect(page.getByText('Order received')).toBeVisible();
  await expect(page.getByRole('heading', { name: product.name })).toBeVisible();
});

test('customers can refresh, select, remove, and clear cart items', async ({ page }) => {
  let cartItems = [
    {
      productId: product.id,
      quantity: 1,
      name: product.name,
      description: product.description,
      price: product.price,
      imageUrls: [],
    },
    {
      productId: 'product-2',
      quantity: 2,
      name: 'Running Shoes',
      description: 'Lightweight running shoes',
      price: 500,
      imageUrls: [],
    },
  ];
  let cartLoads = 0;

  await mockClientSession(page);
  await page.route('**/api/cart/**', async (route) => {
    const request = route.request();
    const pathname = new URL(request.url()).pathname;

    if (pathname === '/api/cart/my-cart') {
      cartLoads++;
      await respondWithJson(route, cartItems);
      return;
    }
    if (pathname === `/api/cart/remove/${product.id}`) {
      cartItems = cartItems.filter((item) => item.productId !== product.id);
      await route.fulfill({ status: 204 });
      return;
    }
    if (pathname === '/api/cart/clear') {
      cartItems = [];
      await route.fulfill({ status: 204 });
      return;
    }
    throw new Error(`Unexpected cart request: ${request.method()} ${pathname}`);
  });

  await page.goto('/cart');
  await expect(page.getByRole('heading', { name: 'Your cart' })).toBeVisible();
  await page.getByTitle('Refresh cart').click();
  await expect.poll(() => cartLoads).toBe(2);

  const selectAll = page.getByLabel('Select all items');
  await expect(selectAll).toBeChecked();
  await selectAll.uncheck();
  await expect(page.locator('.total strong')).toHaveText('0 MAD');
  await selectAll.check();

  const firstItem = page
    .locator('.item')
    .filter({ has: page.getByRole('heading', { name: product.name }) });
  await firstItem.locator('button[title="remove"]').click();
  await expect(page.getByRole('heading', { name: product.name })).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Running Shoes' })).toBeVisible();

  await page.getByRole('button', { name: 'Clear cart' }).click();
  await expect(page.getByText('Your cart is empty.')).toBeVisible();
});

test('customers can manage saved addresses', async ({ page }) => {
  let savedAddresses = [{ ...address }];
  let updatedAddressPayload: Record<string, unknown> | undefined;
  let addressLoads = 0;

  await mockClientSession(page);
  await page.route('**/api/address', async (route) => {
    addressLoads++;
    await respondWithJson(route, savedAddresses);
  });
  await page.route(`**/api/address/${address.id}`, async (route) => {
    if (route.request().method() === 'PUT') {
      updatedAddressPayload = route.request().postDataJSON();
      savedAddresses = [{ ...address, ...updatedAddressPayload }];
      await respondWithJson(route, savedAddresses[0]);
      return;
    }
    savedAddresses = [];
    await route.fulfill({ status: 204 });
  });

  await page.goto('/profile');
  await expect(page.getByRole('heading', { name: 'Saved addresses' })).toBeVisible();
  await page.getByRole('button', { name: 'View address details' }).click();
  await expect(page.getByText(address.street)).toBeVisible();
  await page.getByRole('button', { name: 'Close address details' }).click();

  await page.getByRole('button', { name: 'Edit address' }).click();
  const editDialog = page.getByRole('dialog', { name: 'Edit address' });
  await editDialog.getByLabel('City').fill('Casablanca');
  await editDialog.getByRole('button', { name: 'Save changes' }).click();
  await expect(editDialog).toBeHidden();
  expect(updatedAddressPayload).toEqual({
    fullName: address.fullName,
    phone: address.phone,
    street: address.street,
    city: 'Casablanca',
    postalCode: address.postalCode,
    country: address.country,
  });

  await page.getByRole('button', { name: 'View address details' }).click();
  await expect(page.getByText('Casablanca')).toBeVisible();
  await page.getByRole('button', { name: 'Close address details' }).click();
  await page.getByRole('button', { name: 'Delete address' }).click();

  const deleteDialog = page.getByRole('dialog', { name: 'Delete this address?' });
  await deleteDialog.getByRole('button', { name: 'Delete address', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'No saved addresses yet' })).toBeVisible();

  await page.getByRole('button', { name: 'Refresh' }).click();
  await expect.poll(() => addressLoads).toBe(2);
});

test('customers can track, cancel, and reorder purchases and view analytics', async ({ page }) => {
  let orderLoads = 0;
  let cartQuantity = 0;
  let reorderPayload: Record<string, unknown> | undefined;
  let analyticsLoads = 0;
  const reorderedOrder = {
    ...order,
    id: 'order-87654321',
    orderGroupId: 'group-87654321',
  };
  const analytics = {
    totalSpent: 250,
    totalOrders: 1,
    totalFulfillmentOrders: 1,
    totalProductsPurchased: 1,
    totalPendingOrders: 1,
    totalConfirmedOrders: 0,
    totalProcessingOrders: 0,
    totalDeliveredOrders: 0,
    totalCancelledOrders: 0,
    topFivePurchasedProducts: [
      {
        productId: product.id,
        productName: product.name,
        description: product.description,
        images: [],
        quantityPurchased: 1,
        totalSpent: product.price,
      },
    ],
    topFiveFavoriteCategories: [product.category],
  };

  await mockClientSession(page);
  await page.route('**/api/order/client', async (route) => {
    orderLoads++;
    await respondWithJson(route, [[order]]);
  });
  await page.route(`**/api/order/client/${order.id}`, (route) => respondWithJson(route, order));
  await page.route(`**/api/order/client/${order.orderGroupId}/cancel`, (route) =>
    route.fulfill({ status: 204 }),
  );
  await page.route('**/api/address', (route) => respondWithJson(route, [address]));
  await page.route('**/api/cart/my-cart', (route) =>
    respondWithJson(
      route,
      cartQuantity > 0 ? [{ ...product, productId: product.id, quantity: cartQuantity }] : [],
    ),
  );
  await page.route(`**/api/cart/add/item/${product.id}`, async (route) => {
    cartQuantity = 1;
    await route.fulfill({ status: 204 });
  });
  await page.route('**/api/order/create', async (route) => {
    reorderPayload = route.request().postDataJSON();
    cartQuantity = 0;
    await respondWithJson(route, [reorderedOrder]);
  });
  await page.route('**/api/analytics/client', async (route) => {
    analyticsLoads++;
    await respondWithJson(route, analytics);
  });

  await page.goto('/order-tracking');
  await expect(page.getByText(`Order group #${order.orderGroupId.slice(0, 8)}`)).toBeVisible();
  await page.getByRole('button', { name: 'View order summary' }).click();
  const summaryDialog = page.getByRole('dialog', { name: /Order #/ });
  await expect(summaryDialog).toContainText('250 MAD');
  await summaryDialog.getByRole('button', { name: 'Close order summary' }).click();

  await page.getByRole('button', { name: /Shipping address/ }).click();
  await expect(page.getByText(address.street)).toBeVisible();
  await page.locator('.shipping-address-dialog button.order-dialog-close').click();

  await page.getByRole('button', { name: 'Refresh' }).click();
  await expect.poll(() => orderLoads).toBe(2);
  await page.getByRole('button', { name: 'Cancel order' }).click();
  await expect(page.locator('.sub-order small')).toContainText('CANCELLED');

  await page.getByRole('button', { name: 'Redo order' }).click();
  await expect
    .poll(() => reorderPayload)
    .toEqual({
      addressId: address.id,
      selectedItems: [{
        productId: product.id,
        name: product.name,
        description: product.description,
        price: product.price,
      }],
    });
  await expect(
    page.getByText(`Order group #${reorderedOrder.orderGroupId.slice(0, 8)}`),
  ).toBeVisible();

  await page.getByRole('tab', { name: 'Customer analytics' }).click();
  await expect(page.getByText('Total spent')).toBeVisible();
  await expect(page.getByText(product.name)).toBeVisible();
  await page.getByRole('button', { name: 'Refresh' }).click();
  await expect.poll(() => analyticsLoads).toBe(2);
});
