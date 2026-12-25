import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, PlusCircle, Save } from 'lucide-react';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { DateInput, FormInput, Select, Textarea } from '../components/common/FormControls.jsx';
import { useData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { validateMember } from '../utils/validators.js';

const EMPTY_MEMBER = {
  memberNo: '',
  name: '',
  membershipType: 'Life Member',
  email: '',
  passYear: '',
  dob: '',
  address: '',
  mobile: '',
  status: 'Active',
};

export function MemberFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const isEditing = Boolean(id);
  const navigate = useNavigate();
  const { members, saveMember } = useData();
  const { toast } = useToast();

  const preselectedType = searchParams.get('type');
  const [form, setForm] = useState(() => ({
    ...EMPTY_MEMBER,
    membershipType:
      preselectedType === 'General Member' || preselectedType === 'Life Member'
        ? preselectedType
        : 'Life Member',
  }));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isEditing) {
      const existing = members.find((m) => m.id === id);
      if (existing) {
        setForm({
          memberNo: existing.memberNo || '',
          name: existing.name || '',
          membershipType: existing.membershipType || 'Life Member',
          email: existing.email || '',
          passYear: existing.passYear || '',
          dob: existing.dob || '',
          address: existing.address || '',
          mobile: existing.mobile || '',
          status: existing.status || 'Active',
        });
      }
    }
  }, [id, isEditing, members]);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSave = (addAnother = false) => {
    const validationErrors = validateMember(form, members, isEditing ? id : null);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      toast.error('Please fix the highlighted validation errors before saving.');
      return;
    }

    const saved = saveMember(isEditing ? { ...form, id } : form);
    toast.success(
      isEditing
        ? `Updated ${saved.name} (${saved.memberNo}).`
        : `Added ${saved.name} (${saved.memberNo}) as ${saved.membershipType}.`
    );

    if (addAnother && !isEditing) {
      setForm({
        ...EMPTY_MEMBER,
        membershipType: form.membershipType,
      });
      setErrors({});
    } else {
      navigate(`/admin/members/${saved.id}`);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleSave(false);
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" size="sm" icon={ArrowLeft} onClick={() => navigate(-1)}>
          Back
        </Button>
      </div>

      <Card
        title={isEditing ? 'Edit Member Record' : 'Register New MAAGIC Member'}
        subtitle="Fields follow the official MAAGIC member register format. Leave unknown optional fields blank rather than inventing values."
      >
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <FormInput
              name="memberNo"
              label="Member No."
              required
              placeholder="e.g., A0001 or A0092"
              helperText="Must be unique. Preserved verbatim without auto-renumbering."
              value={form.memberNo}
              onChange={handleChange('memberNo')}
              error={errors.memberNo}
              inputClassName="font-mono"
            />

            <Select
              name="membershipType"
              label="Membership Type"
              required
              placeholder={null}
              options={['Life Member', 'General Member']}
              value={form.membershipType}
              onChange={handleChange('membershipType')}
              error={errors.membershipType}
            />

            <FormInput
              name="name"
              label="Full Name"
              required
              placeholder="Enter alumnus full name"
              value={form.name}
              onChange={handleChange('name')}
              error={errors.name}
              className="sm:col-span-2"
            />

            <FormInput
              name="email"
              type="email"
              label="Email Address"
              placeholder="Optional — leave blank if unavailable"
              value={form.email}
              onChange={handleChange('email')}
              error={errors.email}
            />

            <FormInput
              name="mobile"
              type="tel"
              label="Mobile Number"
              placeholder="e.g., 9839012345"
              value={form.mobile}
              onChange={handleChange('mobile')}
              error={errors.mobile}
              inputClassName="font-mono"
            />

            <FormInput
              name="passYear"
              type="number"
              label="Pass Year"
              placeholder="e.g., 1994"
              min="1940"
              max={new Date().getFullYear() + 2}
              value={form.passYear}
              onChange={handleChange('passYear')}
              error={errors.passYear}
              inputClassName="font-mono"
            />

            <DateInput
              name="dob"
              label="Date of Birth (DOB)"
              value={form.dob}
              onChange={handleChange('dob')}
              error={errors.dob}
            />

            <Textarea
              name="address"
              label="Residential / Correspondence Address"
              placeholder="Optional — enter street, locality, city, pin code"
              rows={3}
              value={form.address}
              onChange={handleChange('address')}
              error={errors.address}
              className="sm:col-span-2"
            />

            {isEditing && (
              <Select
                name="status"
                label="Membership Status"
                placeholder={null}
                options={['Active', 'Inactive']}
                value={form.status}
                onChange={handleChange('status')}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-5">
            <Button variant="outline" onClick={() => navigate('/admin/members')}>
              Cancel
            </Button>
            {!isEditing && (
              <Button
                type="button"
                variant="secondary"
                icon={PlusCircle}
                onClick={() => handleSave(true)}
              >
                Save &amp; Add Another
              </Button>
            )}
            <Button type="submit" variant="primary" icon={Save}>
              {isEditing ? 'Update Member' : 'Save Member'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
