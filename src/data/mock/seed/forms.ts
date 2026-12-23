import { MockDatabase } from '../db';
import { FieldSchema, FieldType, FormSchema, FormSection } from '@/domain/models';

/** English labels for every form key (merged into the i18n "form" namespace). */
export const formLabelsEn: Record<string, Record<string, string>> = {};

type Extra = Partial<Omit<FieldSchema, 'key' | 'type' | 'labelKey'>>;

class FormBuilder {
  sections: FormSection[] = [{ fields: [] }];
  get fields(): FieldSchema[] { return this.sections[this.sections.length - 1].fields; }
  constructor(private id: string, private title: string, private submit: string) {
    formLabelsEn[id] = { title, submit };
  }

  /** Adds a field; the English label is registered under form.<id>.<key>. */
  f(key: string, type: FieldType, label: string, extra: Extra = {}): this {
    formLabelsEn[this.id][key] = label;
    this.fields.push({ key, type, labelKey: `form.${this.id}.${key}`, ...extra });
    return this;
  }

  /** Starts a collapsed "more details" section; the following fields go inside it. */
  more(label: string): this {
    formLabelsEn[this.id].more = label;
    this.sections.push({ titleKey: `form.${this.id}.more`, collapsible: true, fields: [] });
    return this;
  }

  /** Select with inline options. */
  sel(key: string, label: string, options: [string, string][], extra: Extra = {}): this {
    options.forEach(([v, l]) => (formLabelsEn[this.id][`${key}.${v}`] = l));
    return this.f(key, 'select', label, { options: options.map(([v]) => ({ value: v, labelKey: `form.${this.id}.${key}.${v}` })), ...extra });
  }

  build(): FormSchema & { id: string } {
    return { id: this.id, version: 1, titleKey: `form.${this.id}.title`, submitLabelKey: `form.${this.id}.submit`, sections: this.sections };
  }
}

const fb = (id: string, title: string, submit: string) => new FormBuilder(id, title, submit);

/** The 11 server-driven forms (GET /forms/:id). */
export function buildForms(): (FormSchema & { id: string })[] {
  return [
    fb('expense', 'Add expense', 'Save expense')
      .f('date', 'date', 'Date', { required: true })
      .f('category', 'select', 'Category', { required: true, optionsSource: 'expense-categories' })
      .f('categoryOther', 'text', 'What is this expense for?', { visibleWhen: { field: 'category', equals: 'OTHER' }, requiredWhen: { field: 'category', equals: 'OTHER' }, maxLength: 40, pattern: '^(?=(?:.*\\S){3}).{3,}$' })
      .f('amount', 'amount', 'Amount', { required: true, min: 100 })
      .more('More details (optional)')
      .f('vehicleId', 'select', 'Vehicle', { optionsSource: 'vehicles?scope=mine' })
      .f('siteId', 'select', 'Project site', { optionsSource: 'sites?scope=mine' })
      .f('remark', 'textarea', 'Remark', { maxLength: 200 })
      .f('billPhoto', 'photo', 'Bill photo', {})
      .build(),
    fb('liftRecord', 'Add crane work', 'Save record')
      .f('vehicleId', 'select', 'Vehicle', { required: true, optionsSource: 'vehicles?scope=mine' })
      .f('date', 'date', 'Date', { required: true })
      .f('load', 'text', 'What was lifted', { required: true, maxLength: 80 })
      .f('tons', 'number', 'Total tons', { required: true, min: 0.1, max: 1000 })
      .f('lifts', 'number', 'Number of lifts (optional)', { min: 1, max: 500 })
      .more('More details (optional)')
      .f('remark', 'textarea', 'Remark', { maxLength: 200 })
      .f('photo', 'photo', 'Photo', {})
      .build(),
    fb('gadarEntry', 'Gadar entry', 'Save entry')
      .f('date', 'date', 'Date', { required: true })
      .f('siteId', 'select', 'Project site', { required: true, optionsSource: 'sites?scope=mine' })
      .f('vehicleId', 'select', 'Vehicle', { required: true, optionsSource: 'vehicles?scope=mine' })
      .f('gadarCount', 'number', 'Gadar count', { required: true, min: 1, max: 100 })
      .f('totalDays', 'number', 'Total days', { required: true, min: 1, max: 366 })
      .f('totalTons', 'number', 'Total tons', { required: true, min: 0.1 })
      .f('remark', 'textarea', 'Remark', { maxLength: 300 })
      .f('photo', 'photo', 'Photo (optional)', {})
      .build(),
    fb('callResult', 'Call result', 'Save call')
      .sel('result', 'Result', [['PROMISED', 'Promised to pay'], ['NO_ANSWER', 'No answer'], ['DISPUTE', 'Dispute'], ['PAID', 'Paid'], ['CALL_LATER', 'Call later']], { required: true })
      .f('remark', 'textarea', 'Remark', { required: true, maxLength: 300 })
      .f('promisedDate', 'date', 'Promised date', { visibleWhen: { field: 'result', equals: 'PROMISED' }, requiredWhen: { field: 'result', equals: 'PROMISED' } })
      .f('promisedAmount', 'amount', 'Promised amount', { visibleWhen: { field: 'result', equals: 'PROMISED' }, requiredWhen: { field: 'result', equals: 'PROMISED' }, min: 100 })
      .f('callbackAt', 'datetime', 'Call back at', { visibleWhen: { field: 'result', in: ['CALL_LATER', 'NO_ANSWER'] }, requiredWhen: { field: 'result', equals: 'CALL_LATER' } })
      .build(),
    fb('dieselEntry', 'Diesel entry', 'Save diesel entry')
      .f('vehicleId', 'select', 'Vehicle', { required: true, optionsSource: 'vehicles?scope=mine' })
      .f('date', 'datetime', 'Date & time', { required: true })
      .f('litres', 'number', 'Litres', { required: true, min: 1, max: 500 })
      .f('rate', 'amount', 'Rate per litre', { required: true, min: 100 })
      .f('amount', 'computed', 'Amount', { computed: { expression: 'multiply', fields: ['litres', 'rate'], format: 'amount' } })
      .f('station', 'text', 'Fuel station', { required: true, maxLength: 80 })
      .f('photo', 'photo', 'Bill photo', { required: true })
      .f('reading', 'number', 'Odometer / engine hour reading (optional)', { min: 0 })
      .build(),
    fb('purchaseRequest', 'Purchase request', 'Send request')
      .f('itemId', 'select', 'Item', { required: true, optionsSource: 'items' })
      .f('qty', 'number', 'Quantity', { required: true, min: 1, max: 10000 })
      .f('reason', 'textarea', 'Reason', { required: true, maxLength: 200 })
      .f('siteId', 'select', 'Site', { required: true, optionsSource: 'sites?scope=mine' })
      .f('requiredDate', 'date', 'Required date', { required: true })
      .build(),
    fb('issueItem', 'Issue item', 'Issue')
      .f('barcode', 'barcode', 'Item barcode', { required: true })
      .f('qty', 'number', 'Quantity', { required: true, min: 1 })
      .sel('toType', 'Issue to', [['EMPLOYEE', 'Employee'], ['VEHICLE', 'Vehicle'], ['SITE', 'Site']], { required: true })
      .f('toId', 'select', 'Name', { required: true, optionsSource: 'issue-targets' })
      .f('photo', 'photo', 'Photo of issued item', { required: true })
      .build(),
    fb('returnItem', 'Return item', 'Record return')
      .f('barcode', 'barcode', 'Item barcode', { required: true })
      .f('qty', 'number', 'Quantity', { required: true, min: 1 })
      .sel('condition', 'Condition', [['OK', 'OK'], ['DAMAGED', 'Damaged – send for repair'], ['LOST', 'Lost']], { required: true })
      .f('remark', 'textarea', 'Remark', { maxLength: 200, visibleWhen: { field: 'condition', in: ['DAMAGED', 'LOST'] }, requiredWhen: { field: 'condition', in: ['DAMAGED', 'LOST'] } })
      .build(),
    fb('goodsReceiptLine', 'Goods received', 'Save receipt')
      .f('receivedQty', 'number', 'Received', { required: true, min: 0 })
      .f('damagedQty', 'number', 'Damaged', { min: 0, defaultValue: 0 })
      .f('shortQty', 'number', 'Short', { min: 0, defaultValue: 0 })
      .f('freeQty', 'number', 'Free of cost', { min: 0, defaultValue: 0 })
      .f('photo', 'photo', 'Photo of goods', { required: true })
      .build(),
    fb('transferRequest', 'Stock transfer request', 'Send request')
      .f('fromStoreId', 'select', 'From store', { required: true, optionsSource: 'stores' })
      .f('toStoreId', 'select', 'To store', { required: true, optionsSource: 'stores' })
      .f('itemId', 'select', 'Item', { required: true, optionsSource: 'items' })
      .f('qty', 'number', 'Quantity', { required: true, min: 1 })
      .f('returnable', 'switch', 'Returnable', { defaultValue: false })
      .f('returnDueDate', 'date', 'Return due date', { visibleWhen: { field: 'returnable', equals: true }, requiredWhen: { field: 'returnable', equals: true } })
      .build(),
    fb('alertReason', 'Alert reason', 'Save reason')
      .sel('reason', 'Reason', [['APPROVED_WORK', 'Approved work'], ['FUEL_TRANSFER', 'Fuel transferred'], ['REPAIR', 'Repair / service'], ['DEVICE_ISSUE', 'Device issue'], ['OTHER', 'Other']], { required: true })
      .f('remark', 'textarea', 'Remark', { required: true, maxLength: 300 })
      .build(),
    fb('alertResolve', 'Resolve alert', 'Reason checked - close alert')
      .sel('reason', 'Reason', [['APPROVED_WORK', 'Approved work'], ['FUEL_TRANSFER', 'Fuel transferred'], ['REPAIR', 'Repair / service'], ['DEVICE_ISSUE', 'Device issue'], ['OTHER', 'Other']], { required: true })
      .f('remark', 'textarea', 'Remark', { required: true, maxLength: 300 })
      .build(),
    fb('fundDecision', 'Decision', 'Submit decision')
      .sel('action', 'Decision', [['APPROVE', 'Approve'], ['REJECT', 'Reject']], { required: true })
      .f('remark', 'textarea', 'Remark', { maxLength: 300, visibleWhen: { field: 'action', equals: 'REJECT' }, requiredWhen: { field: 'action', equals: 'REJECT' } })
      .build(),
  ];
}

/** Insert forms into the db. */
export function seedForms(db: MockDatabase): void {
  db.collection('forms').insertMany(buildForms());
}

/** Fills the English form labels at import time, so they exist even when the saved mock DB is loaded without re-seeding. */
buildForms();
