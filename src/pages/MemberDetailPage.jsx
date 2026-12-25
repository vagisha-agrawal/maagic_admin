import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarDays,
  Edit3,
  HandCoins,
  Mail,
  MapPin,
  Phone,
  Plus,
  Trash2,
} from 'lucide-react';
import { StatusBadge } from '../components/common/Badge.jsx';
import { Button } from '../components/common/Button.jsx';
import { Card, StatCard } from '../components/common/Card.jsx';
import { EmptyState } from '../components/common/Feedback.jsx';
import { ConfirmDialog } from '../components/common/Modal.jsx';
import { ContributionModal } from '../components/contributions/ContributionModal.jsx';
import { useData } from '../context/DataContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { computeMemberFinancials } from '../services/dataService.js';
import { formatDate, formatINR } from '../utils/formatters.js';

export function MemberDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    members,
    activeContributions,
    activeEvents,
    archiveMember,
    archiveContribution,
  } = useData();
  const { toast } = useToast();

  const [contribModalOpen, setContribModalOpen] = useState(false);
  const [editingContribution, setEditingContribution] = useState(null);
  const [deleteMemberOpen, setDeleteMemberOpen] = useState(false);
  const [deleteContribTarget, setDeleteContribTarget] = useState(null);

  const member = members.find((m) => m.id === id);

  const financials = useMemo(
    () =>
      member
        ? computeMemberFinancials(member.id, activeContributions)
        : { totalContribution: 0, totalEventDonations: 0, grandTotal: 0, entries: [] },
    [member, activeContributions]
  );

  const associatedEvents = useMemo(() => {
    if (!member) return [];
    const donatedEventIds = new Set(
      financials.entries.filter((e) => e.eventId).map((e) => e.eventId)
    );
    return activeEvents.filter(
      (ev) =>
        ev.organiserMemberId === member.id ||
        ev.organiser.toLowerCase() === member.name.toLowerCase() ||
        donatedEventIds.has(ev.id)
    );
  }, [member, activeEvents, financials.entries]);

  if (!member) {
    return (
      <EmptyState
        title="Member record not found"
        description="This member may have been archived or removed."
        actionLabel="Back to Members"
        onAction={() => navigate('/admin/members')}
      />
    );
  }

  const eventMap = Object.fromEntries(activeEvents.map((e) => [e.id, e]));

  const handleDeleteMember = () => {
    archiveMember(member.id);
    toast.success(`Archived member ${member.name}.`);
    navigate('/admin/members');
  };

  const handleDeleteContribution = () => {
    if (!deleteContribTarget) return;
    archiveContribution(deleteContribTarget.id);
    toast.success('Contribution record archived.');
    setDeleteContribTarget(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" icon={ArrowLeft} onClick={() => navigate(-1)}>
            Back
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-xl font-bold text-slate-900">{member.name}</h2>
              <StatusBadge status={member.membershipType} />
              <StatusBadge status={member.status || 'Active'} showIcon={false} />
            </div>
            <p className="mt-0.5 font-mono text-xs text-slate-500">
              Member No. {member.memberNo}
              {member.passYear ? ` · Batch of ${member.passYear}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <Button
            variant="primary"
            size="sm"
            icon={Plus}
            onClick={() => {
              setEditingContribution(null);
              setContribModalOpen(true);
            }}
          >
            Add Contribution
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={Edit3}
            onClick={() => navigate(`/admin/members/${member.id}/edit`)}
          >
            Edit Profile
          </Button>
          <Button
            variant="danger"
            size="sm"
            icon={Trash2}
            onClick={() => setDeleteMemberOpen(true)}
          >
            Delete
          </Button>
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Member Contributions"
          value={formatINR(financials.totalContribution)}
          subtext={`${member.membershipType} fund contributions`}
          icon={HandCoins}
          accent={member.membershipType === 'Life Member' ? 'green' : 'amber'}
        />
        <StatCard
          label="Event Donations"
          value={formatINR(financials.totalEventDonations)}
          subtext="Direct event sponsorships & donations"
          icon={CalendarDays}
          accent="navy"
        />
        <StatCard
          label="Cumulative Total"
          value={formatINR(financials.grandTotal)}
          subtext={`Across ${financials.entries.length} recorded transaction(s)`}
          icon={HandCoins}
          accent="green"
        />
      </div>

      {/* Profile Info Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card title="Personal & Membership Information">
          <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
            <div>
              <dt className="text-xs font-medium text-slate-500">Member No.</dt>
              <dd className="mt-1 font-mono font-semibold text-slate-900">{member.memberNo}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Membership Category</dt>
              <dd className="mt-1">
                <StatusBadge status={member.membershipType} />
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Full Name</dt>
              <dd className="mt-1 font-medium text-slate-900">{member.name}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Pass Year</dt>
              <dd className="mt-1 font-mono text-slate-900">{member.passYear || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Date of Birth</dt>
              <dd className="mt-1 text-slate-900">{formatDate(member.dob)}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-500">Membership Status</dt>
              <dd className="mt-1 text-slate-900">{member.status || 'Active'}</dd>
            </div>
          </dl>
        </Card>

        <Card title="Contact Information">
          <dl className="space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
              <div>
                <dt className="text-xs font-medium text-slate-500">Email Address</dt>
                <dd className="mt-0.5 text-slate-900">{member.email || '—'}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
              <div>
                <dt className="text-xs font-medium text-slate-500">Mobile Number</dt>
                <dd className="mt-0.5 font-mono text-slate-900">{member.mobile || '—'}</dd>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="mt-0.5 h-4 w-4 text-slate-400 shrink-0" />
              <div>
                <dt className="text-xs font-medium text-slate-500">Residential Address</dt>
                <dd className="mt-0.5 text-slate-900 whitespace-pre-line">
                  {member.address || '—'}
                </dd>
              </div>
            </div>
          </dl>
        </Card>
      </div>

      {/* Contribution History */}
      <Card
        title="Contribution & Donation History"
        subtitle="All active member contributions and event donations recorded under this profile"
        action={
          <Button
            variant="outline"
            size="sm"
            icon={Plus}
            onClick={() => {
              setEditingContribution(null);
              setContribModalOpen(true);
            }}
          >
            Record Payment
          </Button>
        }
      >
        {financials.entries.length === 0 ? (
          <EmptyState
            title="No contributions recorded yet"
            description="Record a member contribution or event donation for this member."
            actionLabel="Add Contribution"
            onAction={() => setContribModalOpen(true)}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                  <th className="py-2.5 pr-4">Date</th>
                  <th className="py-2.5 px-4">Type / Event</th>
                  <th className="py-2.5 px-4">Payment Method</th>
                  <th className="py-2.5 px-4">Reference</th>
                  <th className="py-2.5 px-4 text-right">Amount</th>
                  <th className="py-2.5 pl-4 text-right no-print">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {financials.entries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-4 text-xs whitespace-nowrap">{formatDate(entry.date)}</td>
                    <td className="py-3 px-4 text-xs">
                      {entry.contributionType === 'event_donation' ? (
                        <Link
                          to={`/admin/events/${entry.eventId}`}
                          className="font-medium text-navy-800 hover:underline"
                        >
                          Event: {eventMap[entry.eventId]?.name || 'Event Donation'}
                        </Link>
                      ) : (
                        <span className="font-medium text-slate-800">
                          {entry.contributionType === 'life'
                            ? 'Life Member Contribution'
                            : 'General Member Contribution'}
                        </span>
                      )}
                      {entry.notes && <p className="mt-0.5 text-slate-500">{entry.notes}</p>}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">{entry.paymentMethod}</td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600">
                      {entry.referenceNo || '—'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-emerald-800">
                      {formatINR(entry.amount)}
                    </td>
                    <td className="py-3 pl-4 text-right no-print">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingContribution(entry);
                            setContribModalOpen(true);
                          }}
                          className="rounded p-1.5 text-slate-500 hover:bg-slate-100 hover:text-navy-900 cursor-pointer"
                          aria-label="Edit contribution"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteContribTarget(entry)}
                          className="rounded p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          aria-label="Archive contribution"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Associated Events */}
      <Card
        title="Associated Events"
        subtitle="Events organised or financially supported by this member"
      >
        {associatedEvents.length === 0 ? (
          <p className="text-sm text-slate-500">
            No events linked with this member yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {associatedEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <Link
                    to={`/admin/events/${ev.id}`}
                    className="text-sm font-semibold text-slate-900 hover:text-navy-700 hover:underline"
                  >
                    {ev.name}
                  </Link>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {formatDate(ev.date)} · Organiser: {ev.organiser}
                  </p>
                </div>
                <StatusBadge status={ev.status} />
              </div>
            ))}
          </div>
        )}
      </Card>

      <ContributionModal
        isOpen={contribModalOpen}
        onClose={() => {
          setContribModalOpen(false);
          setEditingContribution(null);
        }}
        initialRecord={editingContribution}
        defaultMemberId={member.id}
        defaultType={member.membershipType === 'Life Member' ? 'life' : 'general'}
      />

      <ConfirmDialog
        isOpen={deleteMemberOpen}
        onClose={() => setDeleteMemberOpen(false)}
        onConfirm={handleDeleteMember}
        title="Archive Member"
        message={`Are you sure you want to delete ${member.name}?`}
        detail="Historical financial contributions will remain preserved in the audit log."
        confirmLabel="Delete"
      />

      <ConfirmDialog
        isOpen={Boolean(deleteContribTarget)}
        onClose={() => setDeleteContribTarget(null)}
        onConfirm={handleDeleteContribution}
        title="Archive Contribution"
        message="Are you sure you want to delete this contribution record?"
        detail="Financial entries are soft-archived and can be restored from Settings."
        confirmLabel="Delete"
      />
    </div>
  );
}
