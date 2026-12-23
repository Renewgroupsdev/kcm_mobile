import { MockDatabase } from '../db';
import { permissionsForRoles } from '@/core/permissions';
import { AppConfig, Account, Branch, Company, Customer, Employee, ProjectSite, Role, Store, User, Vendor } from '@/domain/models';
import { ID, siteCenters } from './ids';
import { at, boundary, rs } from './helpers';
import { workflowDefs } from './workflows';

export const appConfig: AppConfig = {
  overtime: { divisorDays: 26, divisorHours: 21 },
  eway: { minLimitPaise: 5_000_000, machinerySpecialLimitPaise: 5_000_000_000 },
  expense: { monthlyLimitPaise: 3_000_000, mode: 'LIMIT', noBillCategories: ['FOOD'], noBillBelowPaise: 20_000, billMandatory: false },
  worklog: { allowGallery: false },
  inventory: { lowStockQty: 3, idleDays: 90, grnChecklist: ['invoiceReceived', 'ewayNoted', 'vehicleNoted', 'packagingOk'] },
  taxReminder: { periodDays: 45, fromDay: 30, toDay: 40 },
  renewalLeadDays: 15, emiLeadDays: 5, gatePassValidityHours: 24, monthCloseDay: 15,
  fuel: { dropAlertLitres: 10, lowFuelPercent: 15, billToleranceLitres: 2 },
  tracking: { noSignalMinutes: 30 },
  notifications: { quietStart: '21:00', quietEnd: '07:00', localReminders: true },
  alertRecipients: { DEFAULT: ['MD', 'SITE_INCHARGE'], NO_READINGS: ['SITE_INCHARGE'], LOW_FUEL: ['SITE_INCHARGE'], FUEL_BILL_DIFF: ['MD', 'SITE_INCHARGE'] },
  fundWorkflow: [
    { stage: 1, role: 'STORES_APPROVER' }, { stage: 2, role: 'PURCHASE_APPROVER' },
    { stage: 3, role: 'CHIEF_ACCOUNTANT' }, { stage: 4, role: 'MD' },
  ],
  frontOffice: { staffRoles: ['OPERATOR', 'DRIVER', 'EMPLOYEE'], assignRoles: ['OPERATOR', 'DRIVER'] },
  languages: ['en', 'ta', 'hi', 'bn'], callListHourLocal: '09:00', workflows: workflowDefs, ewayReminderHours: 6, serviceIntervalHours: 250,
};

const centers = siteCenters;

interface Demo { id: string; name: string; phone: string; roles: Role[]; scope?: Partial<User['scope']>; designation: string; salary: number; lang?: User['language'] }

const demos: Demo[] = [
  { id: ID.uMD, name: 'Karthik M', phone: '9000000001', roles: ['MD'], designation: 'Managing Director', salary: 250000 },
  { id: ID.uChief, name: 'Priya S', phone: '9000000002', roles: ['CHIEF_ACCOUNTANT'], designation: 'Chief Accountant', salary: 90000 },
  { id: ID.uAcc, name: 'Lakshmi R', phone: '9000000003', roles: ['ACCOUNTANT'], designation: 'Accountant', salary: 45000 },
  { id: ID.uSite, name: 'Senthil K', phone: '9000000004', roles: ['SITE_INCHARGE'], designation: 'Site In-charge', salary: 55000, scope: { siteIds: [ID.site1, ID.site2], storeIds: [ID.storeS1, ID.storeS2], vehicleIds: '*' } },
  { id: ID.uStore, name: 'Murugan P', phone: '9000000005', roles: ['STOREKEEPER'], designation: 'Storekeeper', salary: 32000, scope: { storeIds: [ID.storeMain, ID.storeS1] } },
  { id: ID.uStores, name: 'Ravi T', phone: '9000000006', roles: ['STORES_APPROVER'], designation: 'Stores Manager', salary: 60000 },
  { id: ID.uPurchase, name: 'Anand V', phone: '9000000007', roles: ['PURCHASE_APPROVER'], designation: 'Purchase Manager', salary: 60000 },
  { id: ID.uOperator, name: 'Selvam', phone: '9000000008', roles: ['OPERATOR'], designation: 'Crane Operator', salary: 28000, scope: { vehicleIds: [ID.craneA], siteIds: [ID.site1], storeIds: [] }, lang: 'ta' },
  { id: ID.uDriver, name: 'Prakash', phone: '9000000009', roles: ['DRIVER'], designation: 'Truck Driver', salary: 26000, scope: { vehicleIds: [ID.truckB], siteIds: [ID.site2], storeIds: [] } },
  { id: ID.uEmployee, name: 'Divya', phone: '9000000010', roles: ['EMPLOYEE'], designation: 'Office Assistant', salary: 22000 },
  { id: ID.uFront, name: 'Meena', phone: '9000000011', roles: ['FRONT_OFFICE'], designation: 'Front Office Executive', salary: 24000 },
];

/** Demo users (password "1234"), org, parties and master config. */
export function seedCore(db: MockDatabase): void {
  db.collection('config').insert({ id: 'app', ...appConfig });
  db.collection('companies').insert({ id: ID.company, name: 'KCM Enterprises', gstin: '33AAKCM1234A1Z5', address: 'Sriperumbudur, Tamil Nadu' } satisfies Company);
  db.collection('branches').insert({ id: ID.branch, companyId: ID.company, name: 'Sriperumbudur', location: centers.main } satisfies Branch);

  db.collection('stores').insertMany([
    { id: ID.storeMain, name: 'Main store', type: 'MAIN_STORE', location: centers.main },
    { id: ID.storeS1, name: 'Site 1 store', type: 'SITE_STORE', siteId: ID.site1, location: centers.site1 },
    { id: ID.storeS2, name: 'Site 2 store', type: 'SITE_STORE', siteId: ID.site2, location: centers.site2 },
  ] satisfies Store[]);

  db.collection('sites').insertMany([
    { id: ID.site1, name: 'Project site 1 – Oragadam', address: 'Oragadam, Kancheepuram', customerId: ID.custA, center: centers.site1, boundary: boundary(centers.site1), status: 'RUNNING', startDate: at('00:00', -120) },
    { id: ID.site2, name: 'Project site 2 – Irungattukottai', address: 'Irungattukottai, Sriperumbudur', customerId: ID.custB, center: centers.site2, boundary: boundary(centers.site2), status: 'RUNNING', startDate: at('00:00', -90) },
    { id: ID.site3, name: 'Project site 3 – Chennai Port', address: 'Chennai Port Trust, Chennai', customerId: ID.custC, center: centers.site3, boundary: boundary(centers.site3, 400), status: 'COMPLETED', startDate: at('00:00', -300), endDate: at('00:00', -60) },
  ] satisfies ProjectSite[]);

  db.collection('customers').insertMany([
    { id: ID.custA, name: 'Customer A – Sri Ram Builders', gstin: '33AAAAA0000A1Z5', address: 'Oragadam, Kancheepuram', contactPerson: 'Ramesh', phone: '9840011111', creditDays: 30 },
    { id: ID.custB, name: 'Customer B – KVR Constructions', gstin: '33BBBBB1111B1Z6', address: 'Irungattukottai, Sriperumbudur', contactPerson: 'Venkat', phone: '9840022222', creditDays: 45 },
    { id: ID.custC, name: 'Customer C – Chennai Port Infra', gstin: '33CCCCC2222C1Z7', address: 'Chennai Port, Chennai', contactPerson: 'Subramani', phone: '9840033333', creditDays: 60 },
    { id: ID.custD, name: 'Customer D – Tamil Infra', gstin: '33DDDDD3333D1Z8', address: 'Guindy, Chennai', contactPerson: 'Anbu', phone: '9840044444', creditDays: 30 },
    { id: ID.custE, name: 'Customer E – Shakthi Projects', gstin: '33EEEEE4444E1Z9', address: 'Hosur, Krishnagiri', contactPerson: 'Mohan', phone: '9840055555', creditDays: 15 },
  ] satisfies Customer[]);

  db.collection('vendors').insertMany([
    { id: 'ven-tyre', name: 'United Tyres', gstin: '33UTYRE1111U1Z1', address: 'Ambattur, Chennai', contactPerson: 'Irfan', phone: '9444011111', accountNo: '50100123456789', ifsc: 'HDFC0001234' },
    { id: 'ven-spares', name: 'Sri Balaji Spares', gstin: '33SBSPA2222S1Z2', address: 'Sriperumbudur', contactPerson: 'Balaji', phone: '9444022222', accountNo: '60200234567890', ifsc: 'ICIC0004321' },
    { id: 'ven-diesel', name: 'Indian Oil Bunk – Oragadam', gstin: '33IOCLB3333I1Z3', address: 'Oragadam', contactPerson: 'Manager', phone: '9444033333' },
    { id: 'ven-power', name: 'Power Gen Traders', gstin: '33PGENT4444P1Z4', address: 'Guindy, Chennai', contactPerson: 'Kumar', phone: '9444044444', accountNo: '70300345678901', ifsc: 'SBIN0005678' },
  ] satisfies Vendor[]);

  const users: User[] = [];
  const accounts: Account[] = [];
  const employees: Employee[] = [];
  for (const d of demos) {
    users.push({
      id: d.id, name: d.name, phone: d.phone, roles: d.roles, permissions: permissionsForRoles(d.roles),
      scope: { siteIds: '*', storeIds: '*', vehicleIds: '*', ...d.scope }, language: d.lang ?? 'en', employeeId: `emp-${d.id}`,
    });
    accounts.push({ id: d.id, phone: d.phone, password: '1234' });
    employees.push({ id: `emp-${d.id}`, name: d.name, phone: d.phone, designation: d.designation, monthlySalary: rs(d.salary) });
  }
  db.collection('users').insertMany(users);
  db.collection('accounts').insertMany(accounts);
  db.collection('employees').insertMany(employees);
}
