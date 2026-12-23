/** Every API path in one place (same paths for mock and real server). */
export const EP = {
  login: '/auth/login', logout: '/auth/logout', me: '/me', myNavigation: '/me/navigation', config: '/config',
  widgets: '/dashboard/widgets', form: (id: string) => `/forms/${id}`, masters: (type: string) => `/masters/${type}`,

  myAssignments: '/me/assignments', assignment: (id: string) => `/assignments/${id}`, workStart: '/worklogs/start',
  workEnd: (id: string) => `/worklogs/${id}/end`, workLogs: '/worklogs',

  callList: '/followups/call-list', customerBills: (id: string) => `/customers/${id}/bills`, calls: '/followups/calls',
  callbacks: '/followups/callbacks', customerFollowup: (id: string) => `/customers/${id}/followup`, reminders: '/reminders/due',

  approvalsInbox: '/approvals/inbox', approvals: '/approvals', workflow: (id: string) => `/workflows/${id}`, fundRequest: (id: string) => `/fund-requests/${id}`, fundDecision: (id: string) => `/fund-requests/${id}/decision`,

  movements: '/machinery-movements', movement: (id: string) => `/machinery-movements/${id}`,
  movementDecision: (id: string) => `/machinery-movements/${id}/decision`, movementArrival: (id: string) => `/machinery-movements/${id}/arrival`,

  gadars: '/gadars', holdings: '/holdings', siteLogs: (vid: string, sid: string) => `/vehicles/${vid}/sites/${sid}/logs`, sitePnl: '/finance/site-pnl', customerPnl: '/finance/customer-pnl', vehiclePnlDetail: (id: string) => `/finance/vehicle-pnl/${id}`, ledgers: '/ledgers', ledgerEntries: (id: string) => `/ledgers/${id}/entries`, gadarSummary: '/gadars/summary', gadarErection: (id: string) => `/gadar-erections/${id}`, gadarErections: '/gadar-erections',

  vehicles: '/vehicles', vehicleHistory: (id: string) => `/vehicles/${id}/history`, vehicleLifts: (id: string) => `/vehicles/${id}/lifts`, customers: '/customers', customerHistory: (id: string) => `/customers/${id}/history`,

  financeSummary: '/finance/summary', vehiclePnl: '/finance/vehicle-pnl', ledger: (partyId: string) => `/ledgers/${partyId}`,

  myExpenses: '/me/expenses', expense: (id: string) => `/expenses/${id}`, myAdvances: '/me/advances', advanceGivers: '/me/advance-givers', teamExpenses: '/expenses/team', teamEmployeeExpenses: (id: string) => `/expenses/team/${id}`, expenses: '/expenses', expenseBalance: '/me/expense-balance', myPayslips: '/me/payslips',
  staffRoster: '/frontoffice/staff', attendanceBulk: '/frontoffice/attendance/bulk', leaveStart: '/frontoffice/leave/start', leaveRejoin: '/frontoffice/leave/rejoin',
  staffMonthAttendance: (employeeId: string) => `/frontoffice/staff/${employeeId}/attendance`, proxyExpenses: '/frontoffice/expenses', staffEmployees: '/frontoffice/employees', workSummary: '/frontoffice/work-summary', assignOptions: '/frontoffice/assign-options', assignedJobs: '/frontoffice/assignments', assignedJob: (id: string) => `/frontoffice/assignments/${id}`,
  payslip: (id: string) => `/payslips/${id}`, myVehicleDocs: '/me/vehicle-documents',

  items: '/items', itemByBarcode: (code: string) => `/items/by-barcode/${code}`, itemStock: (id: string) => `/items/${id}/stock`,
  itemHistory: (id: string) => `/items/${id}/history`, stockIssues: '/stock/issues', stockReturns: '/stock/returns', dieselIssues: '/diesel-issues',
  purchaseRequests: '/purchase-requests', purchaseOrders: '/purchase-orders', purchaseOrder: (id: string) => `/purchase-orders/${id}`,
  goodsReceipts: '/goods-receipts', transfers: '/transfers', transfer: (id: string) => `/transfers/${id}`,
  transferApprove: (id: string) => `/transfers/${id}/approve`, transferDispatch: (id: string) => `/transfers/${id}/dispatch`,
  transferReject: (id: string) => `/transfers/${id}/reject`, gatePassByQr: (code: string) => `/gate-passes/by-qr/${code}`, returnables: '/returnables', repairs: '/repairs', prDecision: (id: string) => `/purchase-requests/${id}/decision`, poDecision: (id: string) => `/purchase-orders/${id}/decision`, transferReceive: (id: string) => `/transfers/${id}/receive`,
  gatePass: (id: string) => `/gate-passes/${id}`, lostItems: '/lost-items', repairReceived: (id: string) => `/repairs/${id}/received`,

  trackingFleet: '/tracking/fleet', trackingLayers: '/tracking/map-layers', trackingOffline: '/tracking/devices/offline', notificationsReadAll: '/notifications/read-all', notification: (id: string) => `/notifications/${id}`, devicesRegister: '/devices/register', alertAsk: (id: string) => `/alerts/${id}/ask-operator`, trackingLive: (id: string) => `/tracking/vehicles/${id}/live`, trackingDay: (id: string) => `/tracking/vehicles/${id}/day`,
  alerts: '/alerts', alert: (id: string) => `/alerts/${id}`, alertReason: (id: string) => `/alerts/${id}/reason`, dieselBills: '/diesel-bills',

  notifications: '/notifications', notificationRead: (id: string) => `/notifications/${id}/read`,
} as const;
