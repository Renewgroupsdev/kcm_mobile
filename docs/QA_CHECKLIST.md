# KCM Mobile — QA checklist

Run each role on **Android** and **iOS**, in **English** and **Tamil** (Profile → Language), light and dark (Profile → Appearance). Demo password is `1234` (mock build only). Tick the box when it passes; note build number + date.

## 1. Role × platform × language matrix

| Role | Phone | Key flows to cover | Android EN | Android TA | iOS EN | iOS TA |
|---|---|---|---|---|---|---|
| MD | 9000000001 | Dashboard widgets incl. profit; approve fund (stage), special movement; finance, ledgers; fleet map + alerts resolve; PR/PO approve | ☐ | ☐ | ☐ | ☐ |
| Chief Accountant | 9000000002 | Fund stage approval; finance summary; ledgers; call list overview; expenses team | ☐ | ☐ | ☐ | ☐ |
| Accountant | 9000000003 | Call list → log call; callbacks; reminders; fund request create; expenses | ☐ | ☐ | ☐ | ☐ |
| Site In-charge | 9000000004 | Assignments; movement arrival; gadar erection; **no ₹ profit/ledger anywhere**; alert reason | ☐ | ☐ | ☐ | ☐ |
| Storekeeper | 9000000005 | Scan item; issue; return; diesel; GRN (partial); transfer dispatch/receive; returnables; repairs (field mode on) | ☐ | ☐ | ☐ | ☐ |
| Stores Approver | 9000000006 | Transfer approve/reject; inventory approvals inbox | ☐ | ☐ | ☐ | ☐ |
| Purchase Approver | 9000000007 | PR / PO approve & reject | ☐ | ☐ | ☐ | ☐ |
| Operator | 9000000008 | Start/End work with photo (field mode: large text, XL buttons); own expenses; payslip | ☐ | ☐ | ☐ | ☐ |
| Driver | 9000000009 | Start/End work; vehicle documents; diesel bill (field mode) | ☐ | ☐ | ☐ | ☐ |
| Employee | 9000000010 | Expenses + balance; advances; payslip view | ☐ | ☐ | ☐ | ☐ |
| Front Office | 9000000011 | Vehicle work history (search, overview, sites, day logs; no service/finance tabs); Staff Attendance: opens with nothing selected: pick Present / Absent (or Select all present) then Save; long leave hides the person, Rejoin brings them back; month history; add expense for staff; staff gets notification | ☐ | ☐ | ☐ | ☐ |

Per role also check: login/logout, role picker (multi-role), permission-hidden menu items, pull-to-refresh, offline banner + queued write replays, empty/error/loading states, back navigation.

## 2. Notification deep-link matrix

Source of truth: `src/core/navigation/notificationRouter.ts` (unit-tested). Verify from the in-app bell list **and** from a tapped system notification (app foreground, background, killed).

| Type | Opens (SCREEN id) | Priority | Android channel | Tap from list | Tap from push |
|---|---|---|---|---|---|
| FUND_PENDING_STAGE | fundDetail | normal | kcm-approvals | ☐ | ☐ |
| FUND_REJECTED | fundDetail | normal | kcm-approvals | ☐ | ☐ |
| MOVEMENT_SPECIAL_PENDING | movementDetail | normal | kcm-approvals | ☐ | ☐ |
| EWAY_EXPIRING | movementDetail | critical | kcm-reminders | ☐ | ☐ |
| CALL_BACK_DUE | callListCustomer | normal | kcm-reminders | ☐ | ☐ |
| PROMISE_DUE | callListCustomer | normal | kcm-reminders | ☐ | ☐ |
| DAILY_CALL_LIST | callList | low | kcm-reminders | ☐ | ☐ |
| EMI_DUE | reminders | normal | kcm-reminders | ☐ | ☐ |
| RENEWAL_DUE | reminders | normal | kcm-reminders | ☐ | ☐ |
| TAX_WINDOW_OPEN | reminders | normal | kcm-reminders | ☐ | ☐ |
| OVERTIME_RECORDED | worklog | low | kcm-general | ☐ | ☐ |
| WORK_ASSIGNED | worklog | normal | kcm-general | ☐ | ☐ |
| PR_PENDING | prDetail | normal | kcm-approvals | ☐ | ☐ |
| PR_DECIDED | prDetail | low | kcm-general | ☐ | ☐ |
| TRANSFER_PENDING | transferDetail | normal | kcm-approvals | ☐ | ☐ |
| TRANSFER_INCOMING | transferDetail | normal | kcm-general | ☐ | ☐ |
| TRANSFER_DISCREPANCY | transferDetail | critical | kcm-alerts | ☐ | ☐ |
| RETURNABLE_OVERDUE | returnables | normal | kcm-reminders | ☐ | ☐ |
| TRACKING_ALERT | alertDetail | critical | kcm-alerts | ☐ | ☐ |
| ALERT_REASON_REQUESTED | alertDetail | critical | kcm-alerts | ☐ | ☐ |
| `TRACKING_ALERT_*` (any suffix) | alertDetail | critical | kcm-alerts | ☐ | ☐ |
| Unknown type | notifications (list) | low | kcm-general | ☐ | ☐ |

Also: mark-all-read, swipe-to-delete, unread badge; quiet hours 21:00–07:00 IST (non-critical suppressed/shifted; critical delivered); iOS call-back notification shows a **Call** action and never an Approve action.

## 3. Money, privacy and locks

- [ ] Site In-charge: no ₹ amounts for profit, ledgers, finance (automated: `sensitiveAudit.test.ts`; verify visually too).
- [ ] Bank account numbers are masked (•••• 1234) until "reveal" is tapped (fund detail).
- [ ] Amounts use Indian grouping (12,34,567) in EN, TA and HI.
- [ ] Closed month: expenses/gadar etc. are read-only everywhere (no edit/delete buttons).
- [ ] Session survives app restart ("remember me"), expires after 12 h, logout clears it; token lives in Keychain/Keystore.

## 4. UX / accessibility

- [ ] Operator/Driver/Storekeeper get field mode (text ×1.15, XL buttons); others do not.
- [ ] Dark mode readable on every screen; light is default.
- [ ] Tamil strings fit at 360 dp width (no clipping on buttons/headers/tabs); check long labels on Fund detail, Transfer detail, Alert detail.
- [ ] TalkBack / VoiceOver reads buttons, amounts, status chips; touch targets ≥ 48 dp.
- [ ] Hindi shows `[HI]` placeholders until translations are approved (`npm run i18n:check` prints the count).

## 5. Performance

- [ ] Lists with 1000 rows (needs a large seeded dataset; not yet automated) scroll smoothly (FlashList / virtualized).
- [ ] Cold start to login/dashboard < 3 s on a mid-range Android (release build).
- [ ] Fleet map with all vehicles stays responsive; live telemetry updates without jank.

## 6. Automated checks before each release

```
npx tsc --noEmit
npx eslint src --ext .ts,.tsx
npx jest
npm run i18n:check
npx react-native bundle --platform android --dev false --entry-file index.js --bundle-output /tmp/a.bundle
npx react-native bundle --platform ios --dev false --entry-file index.js --bundle-output /tmp/i.bundle
maestro test .maestro
```
