import { useEffect, useState } from 'react';
import { CheckCircle2, FilePlus2, History, Save, ShieldCheck, XCircle } from 'lucide-react';
import { StatusBadge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { Card } from '../components/common/Card.jsx';
import { DateInput, FormInput, Select, Textarea } from '../components/common/FormControls.jsx';
import { Modal } from '../components/common/Modal.jsx';
import { useData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatDateTime, todayISO } from '../utils/formatters.js';
import { validatePrivacyPolicy } from '../utils/validators.js';

export function PrivacyPolicyPage() {
  const { privacyPolicies, savePrivacyPolicy } = useData();
  const { toast } = useToast();

  const [selectedId, setSelectedId] = useState(() => privacyPolicies[0]?.id || '');
  const [form, setForm] = useState({
    id: '',
    title: '',
    version: '1.0',
    effectiveDate: todayISO(),
    status: 'Draft',
    content: '',
  });
  const [errors, setErrors] = useState({});
  const [historyModalPolicy, setHistoryModalPolicy] = useState(null);

  const selectedPolicy =
    privacyPolicies.find((p) => p.id === selectedId) || privacyPolicies[0] || null;

  useEffect(() => {
    if (selectedPolicy) {
      setForm({
        id: selectedPolicy.id,
        title: selectedPolicy.title || '',
        version: selectedPolicy.version || '1.0',
        effectiveDate: selectedPolicy.effectiveDate || todayISO(),
        status: selectedPolicy.status || 'Draft',
        content: selectedPolicy.content || '',
      });
    }
  }, [selectedPolicy]);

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

  const handleSave = (createNewVersion = false, forcedStatus = null) => {
    const payload = {
      ...form,
      status: forcedStatus || form.status,
    };
    const validation = validatePrivacyPolicy(payload);
    if (Object.keys(validation).length > 0) {
      setErrors(validation);
      toast.error('Please fill in all required Privacy Policy fields.');
      return;
    }

    const saved = savePrivacyPolicy(payload, createNewVersion);
    setSelectedId(saved.id);
    toast.success(
      createNewVersion
        ? `Created Privacy Policy version ${saved.version}.`
        : forcedStatus === 'Published'
          ? `Published Privacy Policy v${saved.version}.`
          : forcedStatus === 'Draft'
            ? `Unpublished Privacy Policy v${saved.version}.`
            : `Saved Privacy Policy v${saved.version}.`
    );
  };

  const startNewVersion = () => {
    const currentNum = parseFloat(form.version) || 1.0;
    const nextVersion = (currentNum + 0.1).toFixed(1);
    setForm((prev) => ({
      ...prev,
      id: '',
      version: nextVersion,
      effectiveDate: todayISO(),
      status: 'Draft',
    }));
    toast.info(`Drafting version ${nextVersion}. Save to add it to version history.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">
            Privacy Policy Management
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Govern handling of member personal data, financial records, and admin accounts. Member
            personal information is private by default.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" icon={FilePlus2} onClick={startNewVersion}>
            New Version
          </Button>
          {form.status === 'Published' ? (
            <Button
              variant="warning"
              size="sm"
              icon={XCircle}
              onClick={() => handleSave(false, 'Draft')}
            >
              Unpublish
            </Button>
          ) : (
            <Button
              variant="success"
              size="sm"
              icon={CheckCircle2}
              onClick={() => handleSave(!form.id, 'Published')}
            >
              Publish Policy
            </Button>
          )}
        </div>
      </div>

      {/* Privacy Notice Banner */}
      <div className="flex items-start gap-3 rounded-xl border border-navy-100 bg-navy-50/70 px-4 py-3.5 text-xs text-navy-900">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-navy-800" />
        <p className="leading-relaxed">
          <strong>Data Protection Policy:</strong> Member mobile numbers, email addresses, dates of
          birth, residential addresses, contribution histories, and donation records are restricted
          to authenticated MAAGIC administrators and are never exposed on public routes.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Editor */}
        <Card
          title={form.id ? `Editing Version ${form.version}` : `New Policy Version ${form.version}`}
          subtitle={
            selectedPolicy && form.id
              ? `Last updated ${formatDateTime(selectedPolicy.lastUpdated)} by ${selectedPolicy.updatedBy}`
              : 'Unsaved new version draft'
          }
          action={<StatusBadge status={form.status} />}
          className="xl:col-span-8"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSave(!form.id);
            }}
            className="space-y-5"
            noValidate
          >
            <FormInput
              name="title"
              label="Policy Title"
              required
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
              error={errors.title}
            />

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <FormInput
                name="version"
                label="Version"
                required
                placeholder="e.g., 1.0"
                value={form.version}
                onChange={(e) => updateField('version', e.target.value)}
                error={errors.version}
                inputClassName="font-mono"
              />
              <DateInput
                name="effectiveDate"
                label="Effective Date"
                required
                value={form.effectiveDate}
                onChange={(e) => updateField('effectiveDate', e.target.value)}
                error={errors.effectiveDate}
              />
              <Select
                name="status"
                label="Status"
                placeholder={null}
                options={['Draft', 'Published', 'Archived']}
                value={form.status}
                onChange={(e) => updateField('status', e.target.value)}
              />
            </div>

            <Textarea
              name="content"
              label="Policy Content"
              required
              rows={16}
              helperText="Must explain handling of member names, emails, mobile numbers, DOB, addresses, membership, contributions, event donations, and admin accounts."
              value={form.content}
              onChange={(e) => updateField('content', e.target.value)}
              error={errors.content}
            />

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
              <Button type="submit" variant="primary" icon={Save}>
                {form.id ? 'Save Policy Changes' : 'Create Policy Version'}
              </Button>
            </div>
          </form>
        </Card>

        {/* Version History */}
        <Card
          title="Version History"
          subtitle="Select a version to edit or inspect previous editions"
          className="xl:col-span-4"
        >
          <ul className="divide-y divide-slate-100">
            {privacyPolicies.map((pol) => (
              <li key={pol.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-navy-900">
                      Version {pol.version}
                    </p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900">{pol.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Effective {formatDate(pol.effectiveDate)}
                    </p>
                  </div>
                  <StatusBadge status={pol.status} showIcon={false} />
                </div>
                <div className="mt-2.5 flex items-center gap-2">
                  <Button
                    variant={pol.id === form.id ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setSelectedId(pol.id)}
                  >
                    {pol.id === form.id ? 'Editing' : 'Load in Editor'}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    icon={History}
                    onClick={() => setHistoryModalPolicy(pol)}
                  >
                    Preview
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Modal
        isOpen={Boolean(historyModalPolicy)}
        onClose={() => setHistoryModalPolicy(null)}
        title={historyModalPolicy?.title || 'Policy Preview'}
        subtitle={
          historyModalPolicy
            ? `Version ${historyModalPolicy.version} · Effective ${formatDate(historyModalPolicy.effectiveDate)} · ${historyModalPolicy.status}`
            : ''
        }
        size="lg"
        footer={
          <Button variant="primary" onClick={() => setHistoryModalPolicy(null)}>
            Close
          </Button>
        }
      >
        {historyModalPolicy && (
          <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {historyModalPolicy.content}
          </div>
        )}
      </Modal>
    </div>
  );
}
