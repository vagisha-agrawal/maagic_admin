import { useEffect, useState } from 'react';
import { Plus, Save, Trash2 } from 'lucide-react';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { EmptyState } from '../components/common/Feedback.jsx';
import { FormInput, Textarea } from '../components/common/FormControls.jsx';
import { ConfirmDialog } from '../components/common/Modal.jsx';
import { useData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDateTime } from '../utils/formatters.js';
import { validateContact } from '../utils/validators.js';

const EMPTY_CONTACT = {
  organizationName: 'MAAGIC – Members of Alumni Association of GIC BBK',
  address: '',
  phone: '',
  email: '',
  website: '',
  facebook: '',
  instagram: '',
  whatsapp: '',
  contactPerson: '',
  additionalInfo: '',
};

export function ContactPage() {
  const { contact, saveContact, clearContact } = useData();
  const { toast } = useToast();

  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(EMPTY_CONTACT);
  const [errors, setErrors] = useState({});
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  useEffect(() => {
    if (contact) {
      setForm({
        id: contact.id,
        organizationName: contact.organizationName || '',
        address: contact.address || '',
        phone: contact.phone || '',
        email: contact.email || '',
        website: contact.website || '',
        facebook: contact.facebook || '',
        instagram: contact.instagram || '',
        whatsapp: contact.whatsapp || '',
        contactPerson: contact.contactPerson || '',
        additionalInfo: contact.additionalInfo || '',
      });
      setCreating(false);
    }
  }, [contact]);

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

  const handleSubmit = (e) => {
    e.preventDefault();
    const validation = validateContact(form);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      toast.error('Please fix the highlighted contact details.');
      return;
    }
    saveContact(form);
    setCreating(false);
    toast.success('Organization contact information saved.');
  };

  const handleDelete = () => {
    clearContact();
    setForm(EMPTY_CONTACT);
    setConfirmClearOpen(false);
    toast.info('Organization contact record removed.');
  };

  if (!contact && !creating) {
    return (
      <div className="space-y-5 max-w-4xl">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Contact Information</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Official contact profile for MAAGIC – Members of Alumni Association of GIC BBK.
          </p>
        </div>
        <EmptyState
          title="No active organization contact record"
          description="Add official MAAGIC contact details including address, phone, email, and social channels."
          actionLabel="Create Contact Profile"
          onAction={() => {
            setForm(EMPTY_CONTACT);
            setCreating(true);
          }}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Contact Information</h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Single active organization contact settings for MAAGIC – GIC BBK.
            {contact?.updatedAt ? ` Last updated ${formatDateTime(contact.updatedAt)}.` : ''}
          </p>
        </div>
        {contact && (
          <Button
            variant="outline"
            size="sm"
            icon={Trash2}
            onClick={() => setConfirmClearOpen(true)}
            className="text-rose-600 border-rose-200 hover:bg-rose-50"
          >
            Delete Contact Record
          </Button>
        )}
      </div>

      <Card
        title="Organization Contact Settings"
        subtitle="Displayed as one authoritative record to prevent duplicate organization entries."
      >
        <form onSubmit={handleSubmit} className="space-y-5" noValidate>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <FormInput
              name="organizationName"
              label="Organization Name"
              required
              value={form.organizationName}
              onChange={(e) => updateField('organizationName', e.target.value)}
              error={errors.organizationName}
              className="sm:col-span-2"
            />

            <FormInput
              name="contactPerson"
              label="Contact Person / Office Bearer"
              placeholder="e.g., General Secretary, MAAGIC"
              value={form.contactPerson}
              onChange={(e) => updateField('contactPerson', e.target.value)}
            />

            <FormInput
              name="phone"
              type="tel"
              label="Phone Number"
              placeholder="+91 98390 12345"
              value={form.phone}
              onChange={(e) => updateField('phone', e.target.value)}
              error={errors.phone}
              inputClassName="font-mono"
            />

            <FormInput
              name="email"
              type="email"
              label="Official Email"
              placeholder="office@maagicgicbbk.org"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              error={errors.email}
            />

            <FormInput
              name="website"
              type="url"
              label="Website URL"
              placeholder="https://maagicgicbbk.org"
              value={form.website}
              onChange={(e) => updateField('website', e.target.value)}
            />

            <FormInput
              name="whatsapp"
              label="WhatsApp Number / Group Link"
              placeholder="+91 98390 12345"
              value={form.whatsapp}
              onChange={(e) => updateField('whatsapp', e.target.value)}
            />

            <FormInput
              name="facebook"
              label="Facebook Page"
              placeholder="https://facebook.com/maagicgicbbk"
              value={form.facebook}
              onChange={(e) => updateField('facebook', e.target.value)}
            />

            <FormInput
              name="instagram"
              label="Instagram Profile"
              placeholder="https://instagram.com/maagicgicbbk"
              value={form.instagram}
              onChange={(e) => updateField('instagram', e.target.value)}
              className="sm:col-span-2"
            />

            <Textarea
              name="address"
              label="Official Postal Address"
              rows={3}
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
              className="sm:col-span-2"
            />

            <Textarea
              name="additionalInfo"
              label="Additional Contact Information"
              rows={3}
              placeholder="Office hours, correspondence notes, bank inquiry instructions..."
              value={form.additionalInfo}
              onChange={(e) => updateField('additionalInfo', e.target.value)}
              className="sm:col-span-2"
            />
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-5">
            {creating && (
              <Button variant="outline" onClick={() => setCreating(false)}>
                Cancel
              </Button>
            )}
            <Button type="submit" variant="primary" icon={creating ? Plus : Save}>
              Save Contact Information
            </Button>
          </div>
        </form>
      </Card>

      <ConfirmDialog
        isOpen={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={handleDelete}
        title="Delete Organization Contact"
        message="Are you sure you want to remove the active contact record?"
        detail="You can create a new contact record immediately afterwards if needed."
        confirmLabel="Delete"
      />
    </div>
  );
}
