# src/ layout

Rule (MVVM): **View -> ViewModel -> Repository**. Views only render; ViewModels hold screen
state and call repositories via react-query; repositories talk to ApiClient (Mock now, HTTP later).

- `app/` – App root, providers, bootstrap.
- `config/` – env flags and constants.
- `core/api/` – ApiClient, endpoints, Mock/Http adapters, errors.
- `core/navigation/` – screen registry and runtime-built navigator.
- `core/permissions/` – permission constants, `usePermission`, `<Can>`, scope.
- `core/i18n/` – i18next setup and en/ta/hi locales.
- `core/theme/` – design tokens and ThemeProvider.
- `core/services/` – camera, location, notifications, files, share, phone.
- `core/storage/` – typed AsyncStorage wrapper.
- `core/utils/` – money (INR), date (IST), ids/doc numbers, logger.
- `components/` – shared UI (atoms, molecules, organisms, dynamic form/list).
- `domain/models/` – entity types and enums.
- `domain/rules/` – pure business rules with unit tests.
- `data/mock/` – mock DB, seed data, request handlers.
- `data/repositories/` – interfaces and implementations.
- `data/mappers/` – DTO to model mapping.
- `data/queries/` – react-query keys and hooks.
- `modules/<name>/` – auth, dashboard, accounts, inventory, tracking, common: screens, viewmodels, components.
