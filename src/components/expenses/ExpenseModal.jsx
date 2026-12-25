import { useEffect, useState } from 'react';
import { Paperclip, Save } from 'lucide-react';
import { useData } from '../../context/DataContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from '../../data/seedData.js';
import { todayISO } from '../../utils/formatters.js';
import { validateExpense } from '../../utils/validators.js';
import { Button } from '../common/Button.jsx';
import {
  CurrencyInput,
  DateInput,
  FormInput,
  Select,
  Textarea,
} from '../common/FormControls.jsx';
import { Modal } from '../common/Modal.jsx';

export function ExpenseModal({
  isOpen,
  onClose,
  initialRecord = null,
  defaultEventId = '',
  lockedEventId = false,
}) {
  const { activeEvents, saveExpense } = useData();
  const { toast } = useToast();

  const [form, setForm] = useState({
    eventId: defaultEventId,
    date: todayISO(),
    category: 'Venue',
    description: '',
    amount: '',
    paidTo: '',
    paymentMethod: 'UPI',
    referenceNo: '',
    notes: '',
    receiptName: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    if (initialRecord) {
      setForm({
        eventId: initialRecord.eventId || defaultEventId || '',
        date: initialRecord.date || todayISO(),
        category: initialRecord.category || 'Venue',
        description: initialRecord.description || '',
        amount: initialRecord.amount !== undefined ? String(initialRecord.amount) : '',
        paidTo: initialRecord.paidTo || '',
        paymentMethod: initialRecord.paymentMethod || 'UPI',
        referenceNo: initialRecord.referenceNo || '',
        notes: initialRecord.notes || '',
        receiptName: initialRecord.receiptName || '',
      });
    } else {
      setForm({
        eventId: defaultEventId || (activeEvents[0]?.id || ''),
        date: todayISO(),
        category: 'Venue',
        description: '',
        amount: '',
        paidTo: '',
        paymentMethod: 'UPI',
        referenceNo: '',
        notes: '',
        receiptName: '',
      });
    }
  }, [isOpen, initialRecord, defaultEventId, activeEvents]);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleReceiptPick = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      updateField('receiptName', file.name);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validation = validateExpense(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    const saved = saveExpense(initialRecord?.id ? { ...form, id: initialRecord.id } : form);
    toast.success(
      initialRecord
        ? `Updated ${saved.category} expense.`
        : `Recorded ₹${Number(saved.amount).toLocaleString('en-IN')} expense paid to ${saved.paidTo}.`
    );
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialRecord ? 'Edit Expense Record' : 'Add Event Expense'}
      subtitle="Expenses automatically update event net balance and financial reports."
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="expense-form" variant="primary" icon={Save}>
            {initialRecord ? 'Save Changes' : 'Save Expense'}
          </Button>
        </>
      }
    >
      <form id="expense-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        <Select
          name="eventId"
          label="Event"
          required
          disabled={lockedEventId}
          placeholder="Select an event"
          options={activeEvents.map((ev) => ({ value: ev.id, label: ev.name }))}
          value={form.eventId}
          onChange={(e) => updateField('eventId', e.target.value)}
          error={errors.eventId}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <DateInput
            name="date"
            label="Expense Date"
            required
            value={form.date}
            onChange={(e) => updateField('date', e.target.value)}
            error={errors.date}
          />
          <Select
            name="category"
            label="Expense Category"
            required
            placeholder={null}
            options={EXPENSE_CATEGORIES}
            value={form.category}
            onChange={(e) => updateField('category', e.target.value)}
            error={errors.category}
          />
        </div>

        <FormInput
          name="description"
          label="Expense Description"
          required
          placeholder="e.g., Auditorium seating, catering, banner printing"
          value={form.description}
          onChange={(e) => updateField('description', e.target.value)}
          error={errors.description}
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <CurrencyInput
            name="amount"
            label="Amount (INR)"
            required
            placeholder="0.00"
            value={form.amount}
            onChange={(e) => updateField('amount', e.target.value)}
            error={errors.amount}
          />
          <FormInput
            name="paidTo"
            label="Paid To (Vendor / Payee)"
            required
            placeholder="Vendor or recipient name"
            value={form.paidTo}
            onChange={(e) => updateField('paidTo', e.target.value)}
            error={errors.paidTo}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            name="paymentMethod"
            label="Payment Method"
            required
            placeholder={null}
            options={PAYMENT_METHODS}
            value={form.paymentMethod}
            onChange={(e) => updateField('paymentMethod', e.target.value)}
            error={errors.paymentMethod}
          />
          <FormInput
            name="referenceNo"
            label="Transaction / Bill Reference No."
            placeholder="Invoice or UTR number"
            value={form.referenceNo}
            onChange={(e) => updateField('referenceNo', e.target.value)}
            inputClassName="font-mono"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-slate-700">
            Receipt / Bill Attachment (Optional)
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <Paperclip className="h-4 w-4 text-slate-500" />
              <span>Attach Receipt File</span>
              <input
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleReceiptPick}
                className="sr-only"
              />
            </label>
            {form.receiptName && (
              <span className="font-mono text-xs text-slate-600 truncate max-w-[260px]">
                {form.receiptName}
              </span>
            )}
          </div>
        </div>

        <Textarea
          name="notes"
          label="Notes"
          rows={2}
          placeholder="Optional approval notes or bill remarks"
          value={form.notes}
          onChange={(e) => updateField('notes', e.target.value)}
        />
      </form>
    </Modal>
  );
}
