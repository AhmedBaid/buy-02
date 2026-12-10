# FrontEnd

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.2.2.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

The Playwright E2E tests use the real backend through the frontend Caddy reverse proxy at
`https://localhost:4200/api`. Start the Compose stack from the repository root first:

```bash
make run-dev
```

Then run the tests from `frontend/`:

```bash
npx playwright install --with-deps chromium
npm run e2e
```

On Linux, `--with-deps` installs the system libraries Chromium needs (including `libglib-2.0.so.0`). In CI, the Jenkins E2E stage installs these dependencies automatically.

The Angular test server proxies `/api` to Caddy without removing the prefix; Caddy's `handle_path`
then removes it before forwarding requests to the API gateway. This avoids connecting to the
gateway's development-only host port directly.

Before running tests, Playwright checks that the product, user, and order services are reachable.
It retries every two seconds for up to three minutes, and reports the last response statuses if
the services do not become ready.

The tests create uniquely named users, products, addresses, and orders in the backend. Run them
against a local test environment; the data is not automatically removed.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
