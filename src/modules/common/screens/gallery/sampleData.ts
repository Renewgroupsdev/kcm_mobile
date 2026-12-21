import { FormSchema } from '@/components/dynamic-form';
import { ListConfig, ListRow } from '@/components/dynamic-list';

/** Local sample schema (the real one comes from /forms/:id in Phase 3). */
export const expenseSchema: FormSchema = {
  id: 'expense-demo',
  version: 1,
  titleKey: 'demo.expense.title',
  submitLabelKey: 'demo.expense.submit',
  sections: [
    {
      titleKey: 'demo.expense.details',
      fields: [
        { key: 'date', type: 'date', labelKey: 'demo.expense.date', required: true, defaultValue: new Date().toISOString() },
        {
          key: 'category', type: 'select', labelKey: 'demo.expense.category', required: true,
          options: [
            { value: 'FUEL', labelKey: 'demo.expense.fuel' }, { value: 'FOOD', labelKey: 'demo.expense.food' },
            { value: 'REPAIR', labelKey: 'demo.expense.repair' }, { value: 'OTHER', labelKey: 'demo.expense.other' },
          ],
        },
        {
          key: 'note', type: 'text', labelKey: 'demo.expense.otherNote', maxLength: 60,
          visibleWhen: { field: 'category', equals: 'OTHER' }, requiredWhen: { field: 'category', equals: 'OTHER' },
        },
      ],
    },
    {
      titleKey: 'demo.expense.amounts',
      fields: [
        { key: 'qty', type: 'number', labelKey: 'demo.expense.qty', required: true, min: 1, max: 1000, colSpan: 1 },
        { key: 'rate', type: 'amount', labelKey: 'demo.expense.rate', required: true, min: 100, colSpan: 1 },
        { key: 'total', type: 'computed', labelKey: 'demo.expense.total', computed: { expression: 'multiply', fields: ['qty', 'rate'], format: 'amount' } },
        { key: 'paid', type: 'switch', labelKey: 'demo.expense.paid', defaultValue: true },
        { key: 'bill', type: 'photo', labelKey: 'demo.expense.bill', required: true },
        { key: 'remark', type: 'textarea', labelKey: 'demo.expense.remark', placeholderKey: 'demo.expense.remarkHint', maxLength: 200 },
      ],
    },
  ],
};

export const listConfig: ListConfig = {
  titleField: 'customer',
  subtitleField: 'site',
  leadingIcon: { field: 'status', map: { OVERDUE: 'alert-circle', PENDING: 'clock-outline', PAID: 'check-circle' } },
  rightTopField: { key: 'balance', format: 'amount' },
  rightBottomField: { key: 'status', format: 'status' },
  metaFields: [
    { key: 'overdueDays', labelKey: 'demo.list.overdue', format: 'text' },
    { key: 'dueDate', labelKey: 'demo.list.due', format: 'date' },
  ],
  permissionByField: { balance: 'finance.amounts.view' },
};

const customers = ['Sri Ram Builders', 'KVR Constructions', 'Tamil Infra', 'Shakthi Projects', 'Anand & Co'];
const sites = ['Oragadam', 'Sriperumbudur', 'Maraimalai Nagar', 'Hosur', 'Chengalpattu'];
const statuses = ['OVERDUE', 'PENDING', 'PAID'];

/** 20 fake rows. */
export const fakeRows: ListRow[] = Array.from({ length: 20 }, (_, i) => ({
  id: `row-${i + 1}`,
  customer: `${customers[i % 5]} ${i + 1}`,
  site: sites[(i * 3) % 5],
  status: statuses[i % 3],
  balance: (54380 + i * 12345) * 100,
  overdueDays: i % 3 === 2 ? 0 : 3 + i,
  dueDate: new Date(2026, 11, 1 + i).toISOString(),
}));
