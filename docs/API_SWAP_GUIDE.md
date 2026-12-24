# KCM Mobile — API swap guide

Goal: replace the mock API with the real server **without touching a screen, ViewModel, or repository**. Everything below the repositories (`core/api`) is the only layer that changes. Paths are identical for mock and real server and are all declared in `src/core/api/endpoints.ts` (`EP`).

DTO names refer to TypeScript types in `src/domain/models/*` (entities), `src/domain/models/views.ts` (screen-ready views) and `src/data/repositories/interfaces/*` (request inputs). **Money is integer paise. Dates/times are ISO-8601 UTC strings; the app formats them in IST.** Permission column = the user needs AT LEAST ONE of the listed permissions (server must enforce it — the app only hides UI).

## Endpoints (108)

### /auth

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| POST | `/auth/login` | public | { phone, password } | LoginResult { token, expiresAt, user } |
| POST | `/auth/logout` | any signed-in user | — | 204 |

### /me

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/me` | any signed-in user | — | User |
| GET | `/me/navigation` | any signed-in user | — | NavigationItem[] |
| GET | `/me/assignments` | `worklog.view` | ?date= | AssignmentView[] |
| GET | `/me/expenses` | `expense.view` | ?month= | Expense[] |
| GET | `/me/expense-balance` | `expense.view` | ?month= | ExpenseBalance { given, spent, staffGiven, balance = given - spent - staffGiven, ... } |
| GET | `/me/advances` | `expense.view` | ?month= | AdvanceView[] |
| POST | `/me/advances` | `advance.receive` | { amount (paise), givenBy (userId), date? } | ExpenseAdvance (money received from management; adds to in-hand) |
| GET | `/me/advance-givers` | `advance.receive` | - | { id, name, designation }[] (users who see finance amounts) |
| GET | `/me/payslips` | `payslip.view` | — | Payslip[] |
| GET | `/me/vehicle-documents` | `driverdoc.view` | — | VehicleDocView[] |

### /config

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/config` | any signed-in user | — | AppConfig (incl. notifications.quietStart/quietEnd/localReminders) |

### /dashboard

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/dashboard/widgets` | any signed-in user | — | DashboardWidget[] |

### /forms

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/forms/:id` | any signed-in user | — | FormSchema |

### /masters

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/masters/:type` | any signed-in user | ?search= | SelectOption[] |
| GET | `/masters/customer-bills` | `call.log` | ?customerId= | SelectOption[] |

### /assignments

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/assignments/:id` | `worklog.view` | — | AssignmentDetail |

### /worklogs

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| POST | `/worklogs/start` | `worklog.create` | StartWorkInput | WriteResult<WorkLog> |
| POST | `/worklogs/:id/end` | `worklog.create` | EndWorkInput | WriteResult<WorkLog> |
| GET | `/worklogs` | `worklog.view`, `vehicle.history.view` | ?vehicleId&from&to | WorkLog[] |

### /followups

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/followups/call-list` | `call.view`, `finance.view` | ?date= | CallListItem[] |
| POST | `/followups/calls` | `call.log` | LogCallInput | FollowUpCall |
| GET | `/followups/callbacks` | `call.view` | — | CallbackItem[] |

### /customers

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/customers/:id/bills` | `call.view`, `customer.history.view` | — | BillView[] |
| GET | `/customers/:id/followup` | `call.view` | — | CustomerFollowUp |
| GET | `/customers` | `customer.history.view` | ?search= | Customer[] / CustomerSearchItem[] |
| GET | `/customers/:id/history` | `customer.history.view` | ?tab= | CustomerHistory (tabbed) |

### /reminders

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/reminders/due` | `reminder.view` | ?from&to | DueReminder[] |

### /approvals

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/approvals/inbox` | `fund.view` | — | FundRequestView[] |
| GET | `/approvals` | `fund.view`, `movement.approve`, `purchase.approve`, `transfer.approve` | ?segment&type | ApprovalItem[] |

### /workflows

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/workflows/:id` | `fund.view`, `movement.approve`, `purchase.approve`, `transfer.approve` | — | WorkflowDefinition |

### /fund-requests

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/fund-requests/:id` | `fund.view` | — | FundRequestView |
| POST | `/fund-requests/:id/decision` | `fund.view` | { action: APPROVE\|REJECT, remark? } | FundRequestView |

### /machinery-movements

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/machinery-movements` | `movement.view` | ?process=NORMAL\|SPECIAL | MovementView[] |
| GET | `/machinery-movements/:id` | `movement.view` | — | MovementView |
| POST | `/machinery-movements/:id/decision` | `movement.approve` | { action, remark? } | MovementView |
| POST | `/machinery-movements/:id/arrival` | `movement.arrival` | { photo, reason? } | MovementView |

### /gadars

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/gadars` | `gadar.view` | — | Gadar[] |
| GET | `/gadars/summary` | `gadar.view` | — | GadarSummary |

### /gadar-erections

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/gadar-erections` | `gadar.view` | — | GadarErectionView[] |
| POST | `/gadar-erections` | `gadar.create` | GadarInput | GadarErectionView |
| PUT | `/gadar-erections/:id` | `gadar.create` | GadarInput | GadarErectionView |

### /vehicles

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/vehicles` | `vehicle.history.view`, `vehicle.work.view`, `tracking.view`, `inventory.diesel`, `worklog.view` | ?search&filters | VehicleListItem[] / VehicleSearchItem[] |
| GET | `/vehicles/:id/history` | `vehicle.history.view`, `vehicle.work.view` | ?tab= (overview, sites, lifts, ...) | VehicleHistory (tabbed: VehicleOverviewTab, VehicleSitesTab, ...) |
| POST | `/vehicles/:id/lifts` | `lift.add` | LiftInput {date, load, tons, lifts?, remark?, photo?} | VehicleLift |
| GET | `/vehicles/:id/sites/:siteId/logs` | `vehicle.history.view`, `vehicle.work.view` | — | SiteWorkLogRow[] |

### /finance

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/finance/summary` | `finance.view` | ?month= | FinanceSummary / FinanceDashboard |
| GET | `/finance/vehicle-pnl` | `finance.view` | ?from&to | VehiclePnLRow[] |
| GET | `/finance/site-pnl` | `finance.view` | ?from&to | PnLNamedRow[] |
| GET | `/finance/customer-pnl` | `finance.view` | ?from&to | PnLNamedRow[] |
| GET | `/finance/vehicle-pnl/:id` | `finance.view`, `vehicle.history.view` | ?from&to | VehiclePnLDetail |

### /ledgers

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/ledgers` | `finance.view`, `customer.history.view` | ?type= | LedgerInfo[] |
| GET | `/ledgers/:id/entries` | `finance.view`, `customer.history.view` | ?from&to | LedgerStatement |
| GET | `/ledgers/:partyId` | `finance.view`, `customer.history.view` | — | LedgerRow[] |

### /expenses

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| POST | `/expenses` | `expense.create` | ExpenseInput | ExpenseWrite |
| PATCH | `/expenses/:id` | `expense.create` | ExpenseInput | Expense |
| DELETE | `/expenses/:id` | `expense.create` | — | 204 |
| GET | `/expenses/team` | `finance.amounts.view` | ?month= | TeamExpenseRow[] |
| GET | `/expenses/team/:employeeId` | `finance.amounts.view` | ?month= | TeamEmployeeExpenses |

### /payslips

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/payslips/:id` | `payslip.view` | — | PayslipDetail |

### /frontoffice

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/frontoffice/staff` | `attendance.view` | ?date=YYYY-MM-DD (not future; default today)&role&search | StaffAttendanceDay { date, summary, rows (people NOT on leave), onLeave } |
| POST | `/frontoffice/attendance/bulk` | `attendance.mark` | { marks: { employeeId, status: PRESENT\|ABSENT }[] } | { updated } (today; a person marked before is overwritten; 409 error.onLeave) |
| POST | `/frontoffice/leave/start` | `attendance.mark` | { employeeId, reason? } | StaffLeave (hides the person from the list; 409 error.alreadyOnLeave) |
| POST | `/frontoffice/leave/rejoin` | `attendance.mark` | { employeeId } | StaffLeave (person returns to the list, unmarked; 409 error.notOnLeave) |
| GET | `/frontoffice/staff/:employeeId/attendance` | `attendance.view` | ?month=YYYY-MM | StaffAttendanceMonth |
| GET | `/frontoffice/expenses` | `expense.proxy` | ?month=YYYY-MM \| ?date= ; optional ?employeeId= | (Expense & { employeeName })[] entered by the caller |
| POST | `/frontoffice/expenses` | `expense.proxy` | ProxyExpenseInput { employeeId, ...ExpenseInput } | Expense (enteredBy = caller; employee notified) |
| POST | `/frontoffice/employees` | `employee.add` | NewEmployeeInput { name, phone (10 digits), role (one of frontOffice.staffRoles), designation? } | Employee (also creates the login; 409 if phone exists) |
| GET | `/frontoffice/work-summary` | `vehicle.work.view` | — | WorkSummary {today, week, fleet, top[]} |
| GET | `/frontoffice/assign-options` | `work.assign` | ?date=, ?exclude=jobId | AssignOptions {customers, sites, vehicles(busy), people(jobs, onLeave)} |
| GET | `/frontoffice/assignments` | `work.assign` | ?date= | AssignedJob[] |
| POST | `/frontoffice/assignments` | `work.assign` | AssignmentInput {date, siteId, vehicleId, employeeId, startTime, endTime} | AssignedJob |
| PUT | `/frontoffice/assignments/:id` | `work.assign` | AssignmentInput | AssignedJob (only while ASSIGNED) |
| DELETE | `/frontoffice/assignments/:id` | `work.assign` | — | {ok} (only while ASSIGNED) |

### /items

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/items` | `inventory.view` | ?search&category&store&page | Paged<ItemView> |
| GET | `/items/by-barcode/:code` | `inventory.view` | — | ItemLookup |
| GET | `/items/:id/stock` | `inventory.view` | — | StockByStore[] |
| GET | `/items/:id/history` | `inventory.view` | — | ItemHistoryEvent[] |

### /holdings

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/holdings` | `inventory.view` | ?itemId= | HoldingView[] |

### /purchase-requests

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/purchase-requests` | `inventory.view` | — | PurchaseRequestView[] |
| POST | `/purchase-requests` | `inventory.purchase.request` | PurchaseRequestInput | PurchaseRequest |
| POST | `/purchase-requests/:id/decision` | `purchase.approve` | { action, remark? } | PurchaseRequest |

### /purchase-orders

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/purchase-orders` | `inventory.grn`, `inventory.view` | ?status= | PurchaseOrderView[] |
| GET | `/purchase-orders/:id` | `inventory.grn`, `inventory.view` | — | PurchaseOrderDetail |
| POST | `/purchase-orders/:id/decision` | `purchase.approve` | { action, remark? } | PurchaseOrder |

### /stock

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| POST | `/stock/issues` | `inventory.issue` | IssueInput | StockIssue |
| POST | `/stock/returns` | `inventory.return` | ReturnInput | StockReturn |

### /diesel-issues

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| POST | `/diesel-issues` | `inventory.diesel` | DieselInput | DieselIssue |

### /goods-receipts

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| POST | `/goods-receipts` | `inventory.grn` | GrnInput | GoodsReceipt |

### /gate-passes

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/gate-passes/by-qr/:code` | `inventory.view`, `transfer.dispatch`, `transfer.receive` | — | GatePassView |
| GET | `/gate-passes/:id` | `inventory.view`, `transfer.dispatch`, `transfer.receive` | — | GatePassView |

### /returnables

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/returnables` | `inventory.view`, `transfer.receive` | ?overdue=1 | ReturnableView[] |

### /repairs

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/repairs` | `inventory.repair`, `inventory.view` | ?status= | RepairView[] |
| POST | `/repairs/:id/received` | `inventory.repair` | { status, oldPartNo?, newPartNo?, warrantyClaim?, batterySerial? } | RepairRecord |

### /lost-items

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| POST | `/lost-items` | `inventory.return`, `inventory.repair` | { itemId, employeeId, reason, chargeToEmployee? } | LostItemRecord |

### /transfers

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/transfers` | `inventory.view`, `transfer.request`, `transfer.approve` | ?status= | TransferView[] |
| POST | `/transfers` | `transfer.request` | TransferInput | TransferView |
| GET | `/transfers/:id` | `inventory.view`, `transfer.request`, `transfer.approve` | — | TransferView |
| POST | `/transfers/:id/approve` | `transfer.approve` | { remark? } | TransferView |
| POST | `/transfers/:id/reject` | `transfer.approve` | { remark } | TransferView |
| POST | `/transfers/:id/dispatch` | `transfer.dispatch` | DispatchInput | TransferView |
| POST | `/transfers/:id/receive` | `transfer.receive` | ReceiveInput | TransferView |

### /tracking

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/tracking/fleet` | `tracking.view` | ?status&type&site&search | FleetItem[] |
| GET | `/tracking/map-layers` | `tracking.view` | — | MapLayers |
| GET | `/tracking/devices/offline` | `tracking.view` | — | FleetItem[] |
| GET | `/tracking/vehicles/:id/live` | `tracking.view` | — | LiveVehicle |
| GET | `/tracking/vehicles/:id/day` | `tracking.view` | ?date= | DayHistory |

### /diesel-bills

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| POST | `/diesel-bills` | `diesel.entry` | { vehicleId, date?, litres, rate, station, photo } | DieselBillResult |

### /alerts

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/alerts` | `alert.view`, `alert.reason` | ?status&type&group&vehicleId | AlertView[] |
| GET | `/alerts/:id` | `alert.view`, `alert.reason` | — | AlertDetail |
| POST | `/alerts/:id/reason` | `alert.reason`, `alert.resolve` | { reason, remark, resolve? } | AlertView |
| POST | `/alerts/:id/ask-operator` | `alert.resolve` | — | AlertView |

### /notifications

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| GET | `/notifications` | any signed-in user | — | NotificationView[] |
| POST | `/notifications/:id/read` | any signed-in user | — | NotificationView |
| POST | `/notifications/read-all` | any signed-in user | — | { updated } |
| DELETE | `/notifications/:id` | any signed-in user | — | { id } |

### /devices

| Method | Path | Permission (any of) | Request | Response |
|---|---|---|---|---|
| POST | `/devices/register` | any signed-in user | { token, platform: android\|ios } | { id } |

## Error format the app expects

Non-2xx responses: `{ "code": "VALIDATION|CONFLICT|FORBIDDEN|NOT_FOUND|UNAUTHORIZED", "message": "...", "fields": { "field": "message" } }` (see `core/api/errors.ts`). `401` clears the session and returns to Login; `403` shows the Not-allowed screen; `422` fields map onto form fields.

## Writing the HttpAdapter

1. Create `src/core/api/adapters/HttpAdapter.ts` implementing the same `ApiAdapter` interface as `MockAdapter` (`request<T>(method, path, { query, body, userId })`).
2. Base URL from `ENV.API_BASE_URL`; header `Authorization: Bearer <token>`; JSON in/out; timeout 20 s.
3. Token: `LoginResult.token` is stored with `core/storage/secureStorage` (Android Keystore / iOS Keychain) — replace the mock "token = userId" in `core/session/sessionStore.ts`. Never store it in AsyncStorage.
4. Map HTTP status → `ApiError` exactly as above. Network failure → `ApiError('NETWORK')` so the offline outbox keeps queuing writes.
5. Keep sending `Idempotency-Key` (outbox id) on POST/PUT/PATCH/DELETE so replays after reconnect are safe.
6. Register it in `core/api/adapters/index.ts` when `ENV.USE_MOCK_API === false`.

## Photo upload

Today a `Photo` is `{ uri, takenAt, location?, ... }` embedded in the body. For the real server: before the main call, upload each local `uri` with `POST /uploads` (multipart, returns `{ url }`) inside the HttpAdapter request pipeline, replace `uri` with the returned URL, then send the JSON. The repositories and ViewModels stay unchanged. Keep EXIF-free, compressed (≤ 1600 px) images.

## Server time is the source of truth

Server must set `createdAt`/`decidedAt`/`takenAt` itself and return `Date`/`X-Server-Time` header. The app compares the header to device time and warns when the drift is > 5 minutes (use it for work-log start/end and month-close checks). Business dates (`date` fields) are IST calendar dates.

## Push notifications replace the local scheduler

Local reminders (`core/services/reminders`) exist only because the mock has no server. When the backend sends pushes:

1. Set `AppConfig.notifications.localReminders = false` in `GET /config` — the scheduler then cancels every local reminder on the next run and stops scheduling.
2. The app calls `POST /devices/register { token, platform }` after login (`core/services/push`); plug the FCM/APNs token in with `setPushTokenProvider(...)` (needs `@react-native-firebase/messaging` + `google-services.json` / APNs key — not installed yet).
3. Push `data` payload: `{ "type": "<NOTIFICATION_TYPE>", "entityId": "<id>" }`. `type` must be one of the keys in `src/core/navigation/notificationRouter.ts` (or a legacy alias). The app deep-links via that config only.
4. Android channel ids: `kcm-approvals`, `kcm-alerts`, `kcm-reminders`, `kcm-general`. Set `android.channelId` accordingly; do not push non-critical items between 21:00–07:00 IST (the app also suppresses them locally).
5. Never include money amounts in the push text for roles without `finance.amounts.view`.

## Vehicle telemetry

The simulator (`data/mock/telemetry`, started by `modules/tracking/services/liveTelemetry.ts`) must be switched off: it only runs when `ENV.USE_MOCK_API` is true. The server must provide `/tracking/*` + `/alerts*` (alert detection moves to the server) and push `TRACKING_ALERT_*` types.

## Swap checklist (9 steps)

1. Implement and register `HttpAdapter` (above); set `USE_MOCK_API=false`, `API_BASE_URL` per environment.
2. Run the Jest API tests against a staging server by pointing the adapter at it — response shapes must satisfy the same assertions.
3. Move the token to Keychain (`secureStorage`) and drop the mock userId token.
4. Implement photo upload (`/uploads`) in the adapter.
5. Server enforces every permission in the tables above and applies scope (sites/stores/vehicles) per user; sensitive money fields are removed server-side for users without `finance.amounts.view`.
6. Server owns time (`X-Server-Time`), workflow rules (4-stage fund approval, month-close lock) and numbering.
7. Turn on push (FCM/APNs), send `localReminders=false`.
8. Remove from production builds: Dev Menu, demo login chips (`ENV.SHOW_DEMO_LOGIN` / `__DEV__` guard), the telemetry simulator, mock DB seeding.
9. Run `docs/QA_CHECKLIST.md` end-to-end on Android + iOS in EN and TA, then ship via the Gradle/Fastlane pipeline.
