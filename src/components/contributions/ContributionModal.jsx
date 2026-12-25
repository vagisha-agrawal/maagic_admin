import { useEffect, useMemo, useState } from 'react';
import { Save } from 'lucide-react';
import { useData } from '../../context/DataContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { PAYMENT_METHODS } from '../../data/seedData.js';
import { todayISO } from '../../utils/formatters.js';
import { validateContribution } from '../../utils/validators.js';
import { Button } from '../common/Button.jsx';
import {
  CurrencyInput,
  DateInput,
  FormInput,
  Select,
  Textarea,
} from '../common/FormControls.jsx';
import { Modal } from '../common/Modal.jsx';

export function ContributionModal({
  isOpen,
  onClose,
  initialRecord = null,
  defaultType = 'general', // 'general' | 'life' | 'event_donation'
  lockedType = false,
  defaultMemberId = '',
  defaultEventId = '',
  lockedEventId = false,
}) {
  const { activeMembers, activeEvents, saveContribution } = useData();
  const { toast } = useToast();

  const [form, setForm] = useState({
    contributionType: defaultType,
    isMemberDonor: true,
    memberId: defaultMemberId,
    donorName: '',
    eventId: defaultEventId,
    amount: '',
    date: todayISO(),
    paymentMethod: 'UPI',
    referenceNo: '',
    notes: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    setErrors({});
    if (initialRecord) {
      setForm({
        contributionType: initialRecord.contributionType || defaultType,
        isMemberDonor:
          initialRecord.contributionType === 'event_donation'
            ? Boolean(initialRecord.isMemberDonor)
            : true,
        memberId: initialRecord.memberId || '',
        donorName: initialRecord.donorName || '',
        eventId: initialRecord.eventId || defaultEventId || '',
        amount: initialRecord.amount !== undefined ? String(initialRecord.amount) : '',
        date: initialRecord.date || todayISO(),
        paymentMethod: initialRecord.paymentMethod || 'UPI',
        referenceNo: initialRecord.referenceNo || '',
        notes: initialRecord.notes || '',
      });
    } else {
      setForm({
        contributionType: defaultType,
        isMemberDonor: true,
        memberId: defaultMemberId || '',
        donorName: '',
        eventId: defaultEventId || '',
        amount: '',
        date: todayISO(),
        paymentMethod: 'UPI',
        referenceNo: '',
        notes: '',
      });
    }
  }, [isOpen, initialRecord, defaultType, defaultMemberId, defaultEventId]);

  const selectableMembers = useMemo(() => {
    if (form.contributionType === 'life') {
      return activeMembers.filter((m) => m.membershipType === 'Life Member');
    }
    if (form.contributionType === 'general') {
      return activeMembers.filter((m) => m.membershipType === 'General Member');
    }
    return activeMembers;
  }, [activeMembers, form.contributionType]);

  const updateField = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'contributionType') {
        if (value !== 'event_donation') {
          next.eventId = '';
          next.isMemberDonor = true;
        }
        // Reset memberId if incompatible with selected category
        if (next.memberId) {
          const m = activeMembers.find((x) => x.id === next.memberId);
          if (
            (value === 'life' && m?.membershipType !== 'Life Member') ||
            (value === 'general' && m?.membershipType !== 'General Member')
          ) {
            next.memberId = '';
          }
        }
      }
      if (field === 'isMemberDonor' && !value) {
        next.memberId = '';
      }
      return next;
    });
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validation = validateContribution(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      return;
    }

    const payload = {
      ...form,
      ...(initialRecord?.id ? { id: initialRecord.id } : {}),
    };
    const saved = saveContribution(payload);
    toast.success(
      initialRecord
        ? `Updated record for ${saved.donorName}.`
        : `Recorded ₹${Number(saved.amount).toLocaleString('en-IN')} from ${saved.donorName}.`
    );
    onClose();
  };

  const isEventDonation = form.contributionType === 'event_donation';
  const modalTitle = initialRecord
    ? isEventDonation
      ? 'Edit Event Donation'
      : 'Edit Contribution Record'
    : isEventDonation
      ? 'Record Event Donation'
      : form.contributionType === 'life'
        ? 'Add Life Member Contribution'
        : 'Add General Member Contribution';

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={modalTitle}
      subtitle="All totals and reports update dynamically from saved transactions."
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="contribution-form" variant="primary" icon={Save}>
            {initialRecord ? 'Save Changes' : 'Save Record'}
          </Button>
        </>
      }
    >
      <form id="contribution-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        {!lockedType && (
          <Select
            name="contributionType"
            label="Contribution Category"
            required
            placeholder={null}
            options={[
              { value: 'general', label: 'General Member Contribution' },
              { value: 'life', label: 'Life Member Contribution' },
              { value: 'event_donation', label: 'Event Donation' },
            ]}
            value={form.contributionType}
            onChange={(e) => updateField('contributionType', e.target.value)}
          />
        )}

        {isEventDonation && (
          <>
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

            <div className="space-y-1.5">
              <span className="block text-sm font-medium text-slate-700">
                Is donor a MAAGIC Member?
              </span>
              <div className="inline-flex rounded-lg bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => updateField('isMemberDonor', true)}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    form.isMemberDonor
                      ? 'bg-white text-navy-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Yes — MAAGIC Member
                </button>
                <button
                  type="button"
                  onClick={() => updateField('isMemberDonor', false)}
                  className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    !form.isMemberDonor
                      ? 'bg-white text-navy-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  No — Non-Member / Well-Wisher
                </button>
              </div>
            </div>
          </>
        )}

        {(!isEventDonation || form.isMemberDonor) ? (
          <Select
            name="memberId"
            label={
              form.contributionType === 'life'
                ? 'Select Life Member'
                : form.contributionType === 'general'
                  ? 'Select General Member'
                  : 'Select MAAGIC Member'
            }
            required
            placeholder="Choose a registered member"
            options={selectableMembers.map((m) => ({
              value: m.id,
              label: `${m.memberNo} — ${m.name} (${m.membershipType})`,
            }))}
            value={form.memberId}
            onChange={(e) => updateField('memberId', e.target.value)}
            error={errors.memberId}
          />
        ) : (
          <FormInput
            name="donorName"
            label="Donor Name"
            required
            placeholder="Enter donor or organization name"
            value={form.donorName}
            onChange={(e) => updateField('donorName', e.target.value)}
            error={errors.donorName}
          />
        )}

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

          <DateInput
            name="date"
            label={isEventDonation ? 'Donation Date' : 'Contribution Date'}
            required
            value={form.date}
            onChange={(e) => updateField('date', e.target.value)}
            error={errors.date}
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
            label="Transaction / Reference No."
            placeholder="e.g., UPI / NEFT / Receipt No."
            value={form.referenceNo}
            onChange={(e) => updateField('referenceNo', e.target.value)}
            inputClassName="font-mono"
          />
        </div>

        <Textarea
          name="notes"
          label="Notes"
          rows={2}
          placeholder="Optional payment remarks or receipt details"
          value={form.notes}
          onChange={(e) => updateField('notes', e.target.value)}
        />
      </form>
    </Modal>
  );
}
