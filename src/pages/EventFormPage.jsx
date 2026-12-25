import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Save } from 'lucide-react';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import {
  CurrencyInput,
  DateInput,
  FormInput,
  Select,
  Textarea,
} from '../components/common/FormControls.jsx';
import { useData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { EVENT_STATUSES } from '../data/seedData.js';
import { todayISO } from '../utils/formatters.js';
import { validateEvent } from '../utils/validators.js';

export function EventFormPage() {
  const { id } = useParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { events, activeMembers, saveEvent } = useData();
  const { toast } = useToast();

  const [form, setForm] = useState({
    name: '',
    date: todayISO(),
    address: '',
    donationRequired: '',
    organiserMemberId: '',
    organiser: '',
    purpose: '',
    description: '',
    status: 'Upcoming',
    notes: '',
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (!isEditing) return;
    const existing = events.find((e) => e.id === id);
    if (existing) {
      setForm({
        name: existing.name || '',
        date: existing.date || todayISO(),
        address: existing.address || '',
        donationRequired:
          existing.donationRequired !== undefined ? String(existing.donationRequired) : '',
        organiserMemberId: existing.organiserMemberId || '',
        organiser: existing.organiser || '',
        purpose: existing.purpose || '',
        description: existing.description || '',
        status: existing.status || 'Upcoming',
        notes: existing.notes || '',
      });
    }
  }, [id, isEditing, events]);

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

  const handleOrganiserMemberPick = (memberId) => {
    if (!memberId) {
      updateField('organiserMemberId', '');
      return;
    }
    const found = activeMembers.find((m) => m.id === memberId);
    setForm((prev) => ({
      ...prev,
      organiserMemberId: memberId,
      organiser: found ? found.name : prev.organiser,
    }));
    if (errors.organiser) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.organiser;
        return next;
      });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const validation = validateEvent(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      toast.error('Please complete the required event fields.');
      return;
    }

    const saved = saveEvent(isEditing ? { ...form, id } : form);
    toast.success(isEditing ? `Updated "${saved.name}".` : `Created event "${saved.name}".`);
    navigate(`/admin/events/${saved.id}`);
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div>
        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => navigate(-1)}>
          Back
        </Button>
      </div>

      <Card
        title={isEditing ? 'Edit Event Details' : 'Create Alumni Event'}
        subtitle="Define event schedule, venue, target donation budget, organiser, and purpose."
      >
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <FormInput
              name="name"
              label="Event Name"
              required
              placeholder="e.g., Annual GIC BBK Alumni Reunion 2027"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              error={errors.name}
              className="sm:col-span-2"
            />

            <DateInput
              name="date"
              label="Event Date"
              required
              value={form.date}
              onChange={(e) => updateField('date', e.target.value)}
              error={errors.date}
            />

            <Select
              name="status"
              label="Event Status"
              required
              placeholder={null}
              options={EVENT_STATUSES}
              value={form.status}
              onChange={(e) => updateField('status', e.target.value)}
              error={errors.status}
            />

            <CurrencyInput
              name="donationRequired"
              label="Donation Required (INR)"
              placeholder="e.g., 100000"
              helperText="Target fundraising budget needed for this event."
              value={form.donationRequired}
              onChange={(e) => updateField('donationRequired', e.target.value)}
              error={errors.donationRequired}
            />

            <Select
              name="organiserMemberId"
              label="Select Member as Organiser (Optional)"
              placeholder="Choose a MAAGIC member or enter custom name below"
              options={activeMembers.map((m) => ({
                value: m.id,
                label: `${m.memberNo} — ${m.name}`,
              }))}
              value={form.organiserMemberId}
              onChange={(e) => handleOrganiserMemberPick(e.target.value)}
            />

            <FormInput
              name="organiser"
              label="Who is Organising It"
              required
              placeholder="Enter organiser name, committee, or selected member"
              value={form.organiser}
              onChange={(e) => updateField('organiser', e.target.value)}
              error={errors.organiser}
              className="sm:col-span-2"
            />

            <Textarea
              name="address"
              label="Event Address / Venue"
              required
              rows={2}
              placeholder="Full venue address and landmark"
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              error={errors.address}
              className="sm:col-span-2"
            />

            <Textarea
              name="purpose"
              label="Why is it Happening (Purpose / Reason)"
              required
              rows={3}
              placeholder="Explain the objective and benefit of this alumni event"
              value={form.purpose}
              onChange={(e) => updateField('purpose', e.target.value)}
              error={errors.purpose}
              className="sm:col-span-2"
            />

            <Textarea
              name="description"
              label="Event Description (Optional)"
              rows={3}
              placeholder="Programme schedule, guest details, or execution plan"
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
              className="sm:col-span-2"
            />

            <Textarea
              name="notes"
              label="Internal Administrative Notes (Optional)"
              rows={2}
              placeholder="Vendor coordination notes or budget remarks"
              value={form.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              className="sm:col-span-2"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-5">
            <Button variant="outline" onClick={() => navigate('/admin/events')}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" icon={Save}>
              {isEditing ? 'Update Event' : 'Create Event'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
