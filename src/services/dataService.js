/**
 * MAAGIC Data Service Layer
 * Centralizes all CRUD, relational lookups, soft-archiving, audit logs,
 * financial aggregations, and CSV import/export logic.
 */

import { INITIAL_SEED_DATA } from '../data/seedData.js';
import { generateId, todayISO } from '../utils/formatters.js';
import { validateMember } from '../utils/validators.js';
import { storageAdapter } from './storageAdapter.js';

const KEYS = {
  MEMBERS: 'members',
  EVENTS: 'events',
  CONTRIBUTIONS: 'contributions',
  EXPENSES: 'expenses',
  CONTACT: 'contact',
  PRIVACY_POLICIES: 'privacy_policies',
  AUDIT_LOGS: 'audit_logs',
  INITIALIZED: 'initialized_flag',
};

function ensureInitialized() {
  if (!storageAdapter.has(KEYS.INITIALIZED)) {
    storageAdapter.set(KEYS.MEMBERS, INITIAL_SEED_DATA.members);
    storageAdapter.set(KEYS.EVENTS, INITIAL_SEED_DATA.events);
    storageAdapter.set(KEYS.CONTRIBUTIONS, INITIAL_SEED_DATA.contributions);
    storageAdapter.set(KEYS.EXPENSES, INITIAL_SEED_DATA.expenses);
    storageAdapter.set(KEYS.CONTACT, INITIAL_SEED_DATA.contact);
    storageAdapter.set(KEYS.PRIVACY_POLICIES, INITIAL_SEED_DATA.privacyPolicies);
    storageAdapter.set(KEYS.AUDIT_LOGS, INITIAL_SEED_DATA.auditLogs);
    storageAdapter.set(KEYS.INITIALIZED, true);
  }
}

export const dataService = {
  loadAll() {
    ensureInitialized();
    return {
      members: storageAdapter.get(KEYS.MEMBERS, []),
      events: storageAdapter.get(KEYS.EVENTS, []),
      contributions: storageAdapter.get(KEYS.CONTRIBUTIONS, []),
      expenses: storageAdapter.get(KEYS.EXPENSES, []),
      contact: storageAdapter.get(KEYS.CONTACT, INITIAL_SEED_DATA.contact),
      privacyPolicies: storageAdapter.get(KEYS.PRIVACY_POLICIES, INITIAL_SEED_DATA.privacyPolicies),
      auditLogs: storageAdapter.get(KEYS.AUDIT_LOGS, []),
    };
  },

  addAuditLog({ action, category, user, recordId = '', recordLabel = '', description = '' }) {
    ensureInitialized();
    const logs = storageAdapter.get(KEYS.AUDIT_LOGS, []);
    const entry = {
      id: generateId('aud'),
      action,
      category,
      user: user || 'MAAGIC Administrator',
      timestamp: new Date().toISOString(),
      recordId,
      recordLabel,
      description,
      dataSource: 'manual',
    };
    const updated = [entry, ...logs].slice(0, 500);
    storageAdapter.set(KEYS.AUDIT_LOGS, updated);
    return entry;
  },

  // ---------------- MEMBERS ----------------
  saveMember(payload, actorName = 'MAAGIC Administrator') {
    ensureInitialized();
    const members = storageAdapter.get(KEYS.MEMBERS, []);
    const now = new Date().toISOString();

    if (payload.id) {
      let existing = null;
      const updated = members.map((m) => {
        if (m.id === payload.id) {
          existing = m;
          return {
            ...m,
            memberNo: String(payload.memberNo || '').trim(),
            name: String(payload.name || '').trim(),
            membershipType: payload.membershipType,
            email: String(payload.email || '').trim(),
            passYear: String(payload.passYear || '').trim(),
            dob: String(payload.dob || '').trim(),
            address: String(payload.address || '').trim(),
            mobile: String(payload.mobile || '').trim(),
            status: payload.status || m.status || 'Active',
            updatedAt: now,
          };
        }
        return m;
      });
      storageAdapter.set(KEYS.MEMBERS, updated);
      const saved = updated.find((m) => m.id === payload.id);
      this.addAuditLog({
        action: 'Member Updated',
        category: 'Member',
        user: actorName,
        recordId: saved.id,
        recordLabel: `${saved.memberNo} — ${saved.name}`,
        description: `Updated member record (${existing?.membershipType} -> ${saved.membershipType}).`,
      });
      return saved;
    }

    const created = {
      id: generateId('mem'),
      memberNo: String(payload.memberNo || '').trim(),
      name: String(payload.name || '').trim(),
      membershipType: payload.membershipType,
      email: String(payload.email || '').trim(),
      passYear: String(payload.passYear || '').trim(),
      dob: String(payload.dob || '').trim(),
      address: String(payload.address || '').trim(),
      mobile: String(payload.mobile || '').trim(),
      status: payload.status || 'Active',
      dataSource: payload.dataSource || 'manual',
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    };
    storageAdapter.set(KEYS.MEMBERS, [created, ...members]);
    this.addAuditLog({
      action: 'Member Created',
      category: 'Member',
      user: actorName,
      recordId: created.id,
      recordLabel: `${created.memberNo} — ${created.name}`,
      description: `Added new ${created.membershipType} (${created.memberNo}).`,
    });
    return created;
  },

  archiveMember(id, actorName = 'MAAGIC Administrator') {
    ensureInitialized();
    const members = storageAdapter.get(KEYS.MEMBERS, []);
    const target = members.find((m) => m.id === id);
    if (!target) return null;
    const updated = members.map((m) =>
      m.id === id ? { ...m, isArchived: true, archivedAt: new Date().toISOString() } : m
    );
    storageAdapter.set(KEYS.MEMBERS, updated);
    this.addAuditLog({
      action: 'Member Archived',
      category: 'Member',
      user: actorName,
      recordId: id,
      recordLabel: `${target.memberNo} — ${target.name}`,
      description: `Archived member record ${target.name} (${target.memberNo}).`,
    });
    return target;
  },

  // ---------------- CONTRIBUTIONS & EVENT DONATIONS ----------------
  saveContribution(payload, actorName = 'MAAGIC Administrator') {
    ensureInitialized();
    const contributions = storageAdapter.get(KEYS.CONTRIBUTIONS, []);
    const members = storageAdapter.get(KEYS.MEMBERS, []);
    const events = storageAdapter.get(KEYS.EVENTS, []);
    const now = new Date().toISOString();

    const linkedMember = payload.memberId ? members.find((m) => m.id === payload.memberId) : null;
    const linkedEvent = payload.eventId ? events.find((e) => e.id === payload.eventId) : null;

    const recordBody = {
      contributionType: payload.contributionType, // 'general' | 'life' | 'event_donation'
      isMemberDonor:
        payload.contributionType === 'event_donation' ? Boolean(payload.isMemberDonor) : true,
      memberId: linkedMember ? linkedMember.id : '',
      donorName: linkedMember ? linkedMember.name : String(payload.donorName || '').trim(),
      membershipType: linkedMember ? linkedMember.membershipType : 'Non-Member',
      eventId: linkedEvent ? linkedEvent.id : '',
      amount: Number(payload.amount) || 0,
      date: payload.date || todayISO(),
      paymentMethod: payload.paymentMethod || 'UPI',
      referenceNo: String(payload.referenceNo || '').trim(),
      notes: String(payload.notes || '').trim(),
    };

    const isDonation = recordBody.contributionType === 'event_donation';

    if (payload.id) {
      const updated = contributions.map((c) =>
        c.id === payload.id ? { ...c, ...recordBody, updatedAt: now } : c
      );
      storageAdapter.set(KEYS.CONTRIBUTIONS, updated);
      const saved = updated.find((c) => c.id === payload.id);
      this.addAuditLog({
        action: isDonation ? 'Donation Updated' : 'Contribution Updated',
        category: isDonation ? 'Donation' : 'Contribution',
        user: actorName,
        recordId: saved.id,
        recordLabel: saved.donorName,
        description: `Updated ${isDonation ? 'event donation' : 'member contribution'} to ₹${saved.amount.toLocaleString('en-IN')}${linkedEvent ? ` (${linkedEvent.name})` : ''}.`,
      });
      return saved;
    }

    const created = {
      id: generateId('cnt'),
      ...recordBody,
      dataSource: payload.dataSource || 'manual',
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    };
    storageAdapter.set(KEYS.CONTRIBUTIONS, [created, ...contributions]);
    this.addAuditLog({
      action: isDonation ? 'Donation Added' : 'Contribution Added',
      category: isDonation ? 'Donation' : 'Contribution',
      user: actorName,
      recordId: created.id,
      recordLabel: created.donorName,
      description: `Recorded ₹${created.amount.toLocaleString('en-IN')} ${isDonation ? `event donation for ${linkedEvent?.name || 'Event'}` : `${recordBody.membershipType} contribution`}.`,
    });
    return created;
  },

  archiveContribution(id, actorName = 'MAAGIC Administrator') {
    ensureInitialized();
    const contributions = storageAdapter.get(KEYS.CONTRIBUTIONS, []);
    const target = contributions.find((c) => c.id === id);
    if (!target) return null;
    const updated = contributions.map((c) =>
      c.id === id ? { ...c, isArchived: true, archivedAt: new Date().toISOString() } : c
    );
    storageAdapter.set(KEYS.CONTRIBUTIONS, updated);
    const isDonation = target.contributionType === 'event_donation';
    this.addAuditLog({
      action: isDonation ? 'Donation Archived' : 'Contribution Archived',
      category: isDonation ? 'Donation' : 'Contribution',
      user: actorName,
      recordId: id,
      recordLabel: target.donorName,
      description: `Archived ₹${Number(target.amount).toLocaleString('en-IN')} ${isDonation ? 'donation' : 'contribution'} record.`,
    });
    return target;
  },

  // ---------------- EVENTS ----------------
  saveEvent(payload, actorName = 'MAAGIC Administrator') {
    ensureInitialized();
    const events = storageAdapter.get(KEYS.EVENTS, []);
    const now = new Date().toISOString();

    const body = {
      name: String(payload.name || '').trim(),
      date: payload.date || todayISO(),
      address: String(payload.address || '').trim(),
      donationRequired: Number(payload.donationRequired) || 0,
      organiser: String(payload.organiser || '').trim(),
      organiserMemberId: payload.organiserMemberId || '',
      purpose: String(payload.purpose || '').trim(),
      description: String(payload.description || '').trim(),
      status: payload.status || 'Upcoming',
      notes: String(payload.notes || '').trim(),
    };

    if (payload.id) {
      const updated = events.map((e) =>
        e.id === payload.id ? { ...e, ...body, updatedAt: now } : e
      );
      storageAdapter.set(KEYS.EVENTS, updated);
      const saved = updated.find((e) => e.id === payload.id);
      this.addAuditLog({
        action: 'Event Updated',
        category: 'Event',
        user: actorName,
        recordId: saved.id,
        recordLabel: saved.name,
        description: `Updated event "${saved.name}" (Status: ${saved.status}).`,
      });
      return saved;
    }

    const created = {
      id: generateId('evt'),
      ...body,
      dataSource: 'manual',
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    };
    storageAdapter.set(KEYS.EVENTS, [created, ...events]);
    this.addAuditLog({
      action: 'Event Created',
      category: 'Event',
      user: actorName,
      recordId: created.id,
      recordLabel: created.name,
      description: `Created event "${created.name}" scheduled for ${created.date}.`,
    });
    return created;
  },

  archiveEvent(id, actorName = 'MAAGIC Administrator') {
    ensureInitialized();
    const events = storageAdapter.get(KEYS.EVENTS, []);
    const target = events.find((e) => e.id === id);
    if (!target) return null;
    const updated = events.map((e) =>
      e.id === id ? { ...e, isArchived: true, archivedAt: new Date().toISOString() } : e
    );
    storageAdapter.set(KEYS.EVENTS, updated);
    this.addAuditLog({
      action: 'Event Archived',
      category: 'Event',
      user: actorName,
      recordId: id,
      recordLabel: target.name,
      description: `Archived event "${target.name}".`,
    });
    return target;
  },

  // ---------------- EXPENSES ----------------
  saveExpense(payload, actorName = 'MAAGIC Administrator') {
    ensureInitialized();
    const expenses = storageAdapter.get(KEYS.EXPENSES, []);
    const events = storageAdapter.get(KEYS.EVENTS, []);
    const linkedEvent = events.find((e) => e.id === payload.eventId);
    const now = new Date().toISOString();

    const body = {
      eventId: payload.eventId,
      date: payload.date || todayISO(),
      category: payload.category || 'Miscellaneous',
      description: String(payload.description || '').trim(),
      amount: Number(payload.amount) || 0,
      paidTo: String(payload.paidTo || '').trim(),
      paymentMethod: payload.paymentMethod || 'UPI',
      referenceNo: String(payload.referenceNo || '').trim(),
      notes: String(payload.notes || '').trim(),
      receiptName: String(payload.receiptName || '').trim(),
    };

    if (payload.id) {
      const updated = expenses.map((ex) =>
        ex.id === payload.id ? { ...ex, ...body, updatedAt: now } : ex
      );
      storageAdapter.set(KEYS.EXPENSES, updated);
      const saved = updated.find((ex) => ex.id === payload.id);
      this.addAuditLog({
        action: 'Expense Updated',
        category: 'Expense',
        user: actorName,
        recordId: saved.id,
        recordLabel: `${saved.category} — ${saved.paidTo}`,
        description: `Updated expense of ₹${saved.amount.toLocaleString('en-IN')} for ${linkedEvent?.name || 'Event'}.`,
      });
      return saved;
    }

    const created = {
      id: generateId('exp'),
      ...body,
      dataSource: 'manual',
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    };
    storageAdapter.set(KEYS.EXPENSES, [created, ...expenses]);
    this.addAuditLog({
      action: 'Expense Added',
      category: 'Expense',
      user: actorName,
      recordId: created.id,
      recordLabel: `${created.category} — ${created.paidTo}`,
      description: `Recorded ₹${created.amount.toLocaleString('en-IN')} ${created.category} expense for ${linkedEvent?.name || 'Event'}.`,
    });
    return created;
  },

  archiveExpense(id, actorName = 'MAAGIC Administrator') {
    ensureInitialized();
    const expenses = storageAdapter.get(KEYS.EXPENSES, []);
    const target = expenses.find((e) => e.id === id);
    if (!target) return null;
    const updated = expenses.map((e) =>
      e.id === id ? { ...e, isArchived: true, archivedAt: new Date().toISOString() } : e
    );
    storageAdapter.set(KEYS.EXPENSES, updated);
    this.addAuditLog({
      action: 'Expense Archived',
      category: 'Expense',
      user: actorName,
      recordId: id,
      recordLabel: `${target.category} — ${target.paidTo}`,
      description: `Archived ₹${Number(target.amount).toLocaleString('en-IN')} expense record.`,
    });
    return target;
  },

  // ---------------- RESTORE ARCHIVED ----------------
  restoreRecord(entityType, id, actorName = 'MAAGIC Administrator') {
    ensureInitialized();
    const map = {
      member: KEYS.MEMBERS,
      event: KEYS.EVENTS,
      contribution: KEYS.CONTRIBUTIONS,
      expense: KEYS.EXPENSES,
    };
    const key = map[entityType];
    if (!key) return false;
    const list = storageAdapter.get(key, []);
    const updated = list.map((item) =>
      item.id === id ? { ...item, isArchived: false, archivedAt: null } : item
    );
    storageAdapter.set(key, updated);
    this.addAuditLog({
      action: 'Record Restored',
      category: entityType.charAt(0).toUpperCase() + entityType.slice(1),
      user: actorName,
      recordId: id,
      recordLabel: id,
      description: `Restored archived ${entityType} record.`,
    });
    return true;
  },

  // ---------------- CONTACT ----------------
  saveContact(payload, actorName = 'MAAGIC Administrator') {
    ensureInitialized();
    const saved = {
      id: payload.id || 'org_contact_primary',
      organizationName: String(payload.organizationName || '').trim(),
      address: String(payload.address || '').trim(),
      phone: String(payload.phone || '').trim(),
      email: String(payload.email || '').trim(),
      website: String(payload.website || '').trim(),
      facebook: String(payload.facebook || '').trim(),
      instagram: String(payload.instagram || '').trim(),
      whatsapp: String(payload.whatsapp || '').trim(),
      contactPerson: String(payload.contactPerson || '').trim(),
      additionalInfo: String(payload.additionalInfo || '').trim(),
      updatedAt: new Date().toISOString(),
    };
    storageAdapter.set(KEYS.CONTACT, saved);
    this.addAuditLog({
      action: 'Contact Updated',
      category: 'Contact',
      user: actorName,
      recordId: saved.id,
      recordLabel: saved.organizationName,
      description: 'Updated organization contact information.',
    });
    return saved;
  },

  clearContact(actorName = 'MAAGIC Administrator') {
    ensureInitialized();
    storageAdapter.set(KEYS.CONTACT, null);
    this.addAuditLog({
      action: 'Contact Cleared',
      category: 'Contact',
      user: actorName,
      recordId: 'org_contact_primary',
      recordLabel: 'Organization Contact',
      description: 'Removed organization contact record.',
    });
  },

  // ---------------- PRIVACY POLICY ----------------
  savePrivacyPolicy(payload, createNewVersion = false, actorName = 'MAAGIC Administrator') {
    ensureInitialized();
    const policies = storageAdapter.get(KEYS.PRIVACY_POLICIES, []);
    const now = new Date().toISOString();

    if (!createNewVersion && payload.id) {
      let updated = policies.map((p) => {
        if (p.id === payload.id) {
          return {
            ...p,
            title: String(payload.title || '').trim(),
            content: String(payload.content || '').trim(),
            effectiveDate: payload.effectiveDate || todayISO(),
            version: String(payload.version || '').trim(),
            status: payload.status || 'Draft',
            lastUpdated: now,
            updatedBy: actorName,
          };
        }
        return p;
      });
      // Ensure only one policy is Published at a time
      if (payload.status === 'Published') {
        updated = updated.map((p) =>
          p.id !== payload.id && p.status === 'Published' ? { ...p, status: 'Archived' } : p
        );
      }
      storageAdapter.set(KEYS.PRIVACY_POLICIES, updated);
      const saved = updated.find((p) => p.id === payload.id);
      this.addAuditLog({
        action: payload.status === 'Published' ? 'Policy Published' : 'Policy Updated',
        category: 'Policy',
        user: actorName,
        recordId: saved.id,
        recordLabel: `Privacy Policy v${saved.version}`,
        description: `Updated Privacy Policy v${saved.version} (${saved.status}).`,
      });
      return saved;
    }

    const created = {
      id: generateId('pol'),
      title: String(payload.title || '').trim(),
      content: String(payload.content || '').trim(),
      effectiveDate: payload.effectiveDate || todayISO(),
      version: String(payload.version || '1.1').trim(),
      status: payload.status || 'Draft',
      lastUpdated: now,
      updatedBy: actorName,
    };

    const nextList = [
      created,
      ...policies.map((p) =>
        created.status === 'Published' && p.status === 'Published'
          ? { ...p, status: 'Archived' }
          : p
      ),
    ];
    storageAdapter.set(KEYS.PRIVACY_POLICIES, nextList);
    this.addAuditLog({
      action: 'Policy Version Created',
      category: 'Policy',
      user: actorName,
      recordId: created.id,
      recordLabel: `Privacy Policy v${created.version}`,
      description: `Created Privacy Policy version ${created.version} (${created.status}).`,
    });
    return created;
  },

  // ---------------- CSV IMPORT ----------------
  /**
   * Preserves source data verbatim: never invents missing email/DOB/address/mobile
   * and never renumbers irregular Member Nos.
   */
  previewMembersImport(parsedRows) {
    ensureInitialized();
    const existingMembers = storageAdapter.get(KEYS.MEMBERS, []);
    const seenNos = new Set();

    return parsedRows.map((raw, index) => {
      const getCol = (keys) => {
        for (const k of keys) {
          const foundKey = Object.keys(raw).find(
            (rk) => rk.trim().toLowerCase() === k.toLowerCase()
          );
          if (foundKey !== undefined) return raw[foundKey];
        }
        return '';
      };

      const rawType = String(
        getCol(['Membership Type', 'Type', 'Life Member / General Member', 'Membership'])
      ).trim();
      let membershipType = rawType;
      if (/^life/i.test(rawType)) membershipType = 'Life Member';
      else if (/^general/i.test(rawType)) membershipType = 'General Member';

      const record = {
        memberNo: String(getCol(['Member No.', 'Member No', 'MemberNo', 'No.'])).trim(),
        name: String(getCol(['Name', 'Member Name', 'Full Name'])).trim(),
        membershipType,
        email: String(getCol(['Email', 'Email Address', 'E-mail'])).trim(),
        passYear: String(getCol(['Pass Year', 'PassYear', 'Batch', 'Year'])).trim(),
        dob: String(getCol(['DOB', 'Date of Birth', 'Birth Date'])).trim(),
        address: String(getCol(['Address', 'Residential Address'])).trim(),
        mobile: String(getCol(['Mobile', 'Phone', 'Mobile No', 'Mobile No.'])).trim(),
      };

      const errors = validateMember(record, existingMembers);
      const lowerNo = record.memberNo.toLowerCase();
      if (lowerNo && seenNos.has(lowerNo)) {
        errors.memberNo = `Duplicate Member No. "${record.memberNo}" inside CSV file.`;
      }
      if (lowerNo) seenNos.add(lowerNo);

      return {
        rowNumber: index + 2,
        record,
        errors,
        isValid: Object.keys(errors).length === 0,
      };
    });
  },

  commitMembersImport(validItems, actorName = 'MAAGIC Administrator') {
    ensureInitialized();
    const existing = storageAdapter.get(KEYS.MEMBERS, []);
    const now = new Date().toISOString();
    const newRecords = validItems.map((item) => ({
      id: generateId('mem'),
      memberNo: item.record.memberNo,
      name: item.record.name,
      membershipType: item.record.membershipType,
      email: item.record.email,
      passYear: item.record.passYear,
      dob: item.record.dob,
      address: item.record.address,
      mobile: item.record.mobile,
      status: 'Active',
      dataSource: 'imported',
      isArchived: false,
      createdAt: now,
      updatedAt: now,
    }));

    storageAdapter.set(KEYS.MEMBERS, [...newRecords, ...existing]);
    this.addAuditLog({
      action: 'Members Imported (CSV)',
      category: 'Import',
      user: actorName,
      recordId: 'csv_import_members',
      recordLabel: `${newRecords.length} Members`,
      description: `Imported ${newRecords.length} member records from CSV preserving original Member Nos. and blank fields.`,
    });
    return newRecords;
  },

  previewGeneralContributionsImport(parsedRows) {
    ensureInitialized();
    const activeMembers = storageAdapter
      .get(KEYS.MEMBERS, [])
      .filter((m) => !m.isArchived);

    return parsedRows.map((raw, index) => {
      const getCol = (keys) => {
        for (const k of keys) {
          const foundKey = Object.keys(raw).find(
            (rk) => rk.trim().toLowerCase() === k.toLowerCase()
          );
          if (foundKey !== undefined) return raw[foundKey];
        }
        return '';
      };

      const memberName = String(getCol(['Member Name', 'Name', 'Member'])).trim();
      const rawAmount = String(getCol(['Amount', 'Contribution', 'Credit', 'Amount (INR)']))
        .replace(/[₹,\s]/g, '')
        .trim();
      const amount = rawAmount === '' ? NaN : Number(rawAmount);
      const date = String(getCol(['Date', 'Contribution Date'])).trim() || todayISO();
      const paymentMethod = String(getCol(['Payment Method', 'Mode'])).trim() || 'Bank Transfer';
      const referenceNo = String(getCol(['Reference', 'Reference No', 'Transaction No'])).trim();
      const notes = String(getCol(['Notes', 'Remarks'])).trim();

      const matchedMember = activeMembers.find(
        (m) => m.name.trim().toLowerCase() === memberName.toLowerCase()
      );

      const errors = {};
      if (!memberName) errors.memberName = 'Member Name is required.';
      if (Number.isNaN(amount) || amount < 0) {
        errors.amount = 'Amount must be a valid number ≥ 0.';
      }

      const warnings = [];
      if (memberName && !matchedMember) {
        warnings.push('No exact existing member match — will create a General Member entry on import.');
      }

      return {
        rowNumber: index + 2,
        record: {
          memberName,
          matchedMemberId: matchedMember ? matchedMember.id : '',
          amount: Number.isNaN(amount) ? 0 : amount,
          date,
          paymentMethod,
          referenceNo,
          notes,
        },
        errors,
        warnings,
        isValid: Object.keys(errors).length === 0,
      };
    });
  },

  commitGeneralContributionsImport(validItems, actorName = 'MAAGIC Administrator') {
    ensureInitialized();
    const members = storageAdapter.get(KEYS.MEMBERS, []);
    const contributions = storageAdapter.get(KEYS.CONTRIBUTIONS, []);
    const now = new Date().toISOString();

    const updatedMembers = [...members];
    const newContributions = [];
    let autoSeq = updatedMembers.length + 1;

    validItems.forEach(({ record }) => {
      let member = updatedMembers.find(
        (m) =>
          !m.isArchived &&
          (m.id === record.matchedMemberId ||
            m.name.trim().toLowerCase() === record.memberName.trim().toLowerCase())
      );

      if (!member) {
        const newNo = `IMP-G${String(autoSeq).padStart(4, '0')}`;
        autoSeq += 1;
        member = {
          id: generateId('mem'),
          memberNo: newNo,
          name: record.memberName,
          membershipType: 'General Member',
          email: '',
          passYear: '',
          dob: '',
          address: '',
          mobile: '',
          status: 'Active',
          dataSource: 'imported',
          isArchived: false,
          createdAt: now,
          updatedAt: now,
        };
        updatedMembers.unshift(member);
      }

      newContributions.push({
        id: generateId('cnt'),
        contributionType: 'general',
        isMemberDonor: true,
        memberId: member.id,
        donorName: member.name,
        membershipType: member.membershipType,
        eventId: '',
        amount: Number(record.amount) || 0,
        date: record.date || todayISO(),
        paymentMethod: record.paymentMethod || 'Bank Transfer',
        referenceNo: record.referenceNo || '',
        notes: record.notes || 'Imported from General Member Contributions CSV',
        dataSource: 'imported',
        isArchived: false,
        createdAt: now,
        updatedAt: now,
      });
    });

    storageAdapter.set(KEYS.MEMBERS, updatedMembers);
    storageAdapter.set(KEYS.CONTRIBUTIONS, [...newContributions, ...contributions]);

    const importedTotal = newContributions.reduce((acc, c) => acc + c.amount, 0);
    this.addAuditLog({
      action: 'Contributions Imported (CSV)',
      category: 'Import',
      user: actorName,
      recordId: 'csv_import_contributions',
      recordLabel: `${newContributions.length} Contributions`,
      description: `Imported ${newContributions.length} General Member contributions totalling ₹${importedTotal.toLocaleString('en-IN')}.`,
    });

    return { count: newContributions.length, total: importedTotal };
  },

  // ---------------- DEMO DATA MANAGEMENT ----------------
  clearSampleData(actorName = 'MAAGIC Administrator') {
    ensureInitialized();
    const filterOutSample = (arr) => arr.filter((item) => item.dataSource !== 'sample');
    storageAdapter.set(KEYS.MEMBERS, filterOutSample(storageAdapter.get(KEYS.MEMBERS, [])));
    storageAdapter.set(KEYS.EVENTS, filterOutSample(storageAdapter.get(KEYS.EVENTS, [])));
    storageAdapter.set(
      KEYS.CONTRIBUTIONS,
      filterOutSample(storageAdapter.get(KEYS.CONTRIBUTIONS, []))
    );
    storageAdapter.set(KEYS.EXPENSES, filterOutSample(storageAdapter.get(KEYS.EXPENSES, [])));
    this.addAuditLog({
      action: 'Sample Data Cleared',
      category: 'Settings',
      user: actorName,
      recordId: 'clear_sample',
      recordLabel: 'Demo Records',
      description: 'Removed all sample/demo records while keeping manual and imported MAAGIC records.',
    });
  },

  resetToSampleData(actorName = 'MAAGIC Administrator') {
    storageAdapter.set(KEYS.MEMBERS, INITIAL_SEED_DATA.members);
    storageAdapter.set(KEYS.EVENTS, INITIAL_SEED_DATA.events);
    storageAdapter.set(KEYS.CONTRIBUTIONS, INITIAL_SEED_DATA.contributions);
    storageAdapter.set(KEYS.EXPENSES, INITIAL_SEED_DATA.expenses);
    storageAdapter.set(KEYS.CONTACT, INITIAL_SEED_DATA.contact);
    storageAdapter.set(KEYS.PRIVACY_POLICIES, INITIAL_SEED_DATA.privacyPolicies);
    storageAdapter.set(KEYS.AUDIT_LOGS, INITIAL_SEED_DATA.auditLogs);
    storageAdapter.set(KEYS.INITIALIZED, true);
    this.addAuditLog({
      action: 'Demo Data Restored',
      category: 'Settings',
      user: actorName,
      recordId: 'reset_sample',
      recordLabel: 'Demo Dataset',
      description: 'Restored initial sample dataset for testing.',
    });
  },
};

/**
 * Dynamic Financial & Analytics Calculators (Zero Hardcoding)
 */
export function computeEventFinancials(event, contributions, expenses) {
  const activeDonations = contributions.filter(
    (c) => !c.isArchived && c.contributionType === 'event_donation' && c.eventId === event.id
  );
  const activeExpenses = expenses.filter((e) => !e.isArchived && e.eventId === event.id);

  const totalDonations = activeDonations.reduce((sum, d) => sum + (Number(d.amount) || 0), 0);
  const totalExpenses = activeExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const donationRequired = Number(event.donationRequired) || 0;
  const remainingRequirement = Math.max(0, donationRequired - totalDonations);
  const balance = totalDonations - totalExpenses;

  return {
    donationRequired,
    totalDonations,
    totalExpenses,
    remainingRequirement,
    balance,
    donorCount: activeDonations.length,
    expenseCount: activeExpenses.length,
    donations: activeDonations,
    expenses: activeExpenses,
  };
}

export function computeMemberFinancials(memberId, contributions) {
  const memberEntries = contributions.filter(
    (c) => !c.isArchived && c.memberId === memberId
  );
  const memberContributionsOnly = memberEntries.filter(
    (c) => c.contributionType === 'general' || c.contributionType === 'life'
  );
  const eventDonationsOnly = memberEntries.filter(
    (c) => c.contributionType === 'event_donation'
  );

  const totalContribution = memberContributionsOnly.reduce(
    (sum, c) => sum + (Number(c.amount) || 0),
    0
  );
  const totalEventDonations = eventDonationsOnly.reduce(
    (sum, c) => sum + (Number(c.amount) || 0),
    0
  );

  return {
    totalContribution,
    totalEventDonations,
    grandTotal: totalContribution + totalEventDonations,
    entries: memberEntries,
    contributionCount: memberEntries.length,
  };
}

export function computeDashboardMetrics({ members, events, contributions, expenses }) {
  const activeMembers = members.filter((m) => !m.isArchived);
  const activeEvents = events.filter((e) => !e.isArchived);
  const activeContributions = contributions.filter((c) => !c.isArchived);
  const activeExpenses = expenses.filter((e) => !e.isArchived);

  const lifeMembers = activeMembers.filter((m) => m.membershipType === 'Life Member');
  const generalMembers = activeMembers.filter((m) => m.membershipType === 'General Member');

  const memberContributions = activeContributions.filter(
    (c) => c.contributionType === 'general' || c.contributionType === 'life'
  );
  const lifeContributions = activeContributions.filter((c) => c.contributionType === 'life');
  const generalContributions = activeContributions.filter((c) => c.contributionType === 'general');
  const eventDonations = activeContributions.filter(
    (c) => c.contributionType === 'event_donation'
  );

  const totalMemberContributions = memberContributions.reduce(
    (sum, c) => sum + (Number(c.amount) || 0),
    0
  );
  const totalLifeContributions = lifeContributions.reduce(
    (sum, c) => sum + (Number(c.amount) || 0),
    0
  );
  const totalGeneralContributions = generalContributions.reduce(
    (sum, c) => sum + (Number(c.amount) || 0),
    0
  );
  const totalEventDonations = eventDonations.reduce((sum, c) => sum + (Number(c.amount) || 0), 0);
  const totalExpenses = activeExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const availableBalance = totalMemberContributions + totalEventDonations - totalExpenses;

  const upcomingEvents = activeEvents.filter(
    (e) => e.status === 'Upcoming' || e.status === 'Ongoing'
  );
  const completedEvents = activeEvents.filter((e) => e.status === 'Completed');

  // Monthly contributions chart data (last 12 months / existing dates sorted chronologically)
  const monthMap = {};
  activeContributions.forEach((c) => {
    if (!c.date) return;
    const d = new Date(c.date);
    if (Number.isNaN(d.getTime())) return;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
    if (!monthMap[key]) {
      monthMap[key] = { key, month: label, contributions: 0, donations: 0, total: 0 };
    }
    const amt = Number(c.amount) || 0;
    if (c.contributionType === 'event_donation') {
      monthMap[key].donations += amt;
    } else {
      monthMap[key].contributions += amt;
    }
    monthMap[key].total += amt;
  });

  const monthlyContributions = Object.values(monthMap).sort((a, b) => a.key.localeCompare(b.key));

  // Event-wise financial summary
  const eventFinancialSeries = activeEvents.map((ev) => {
    const fin = computeEventFinancials(ev, activeContributions, activeExpenses);
    const shortName = ev.name.length > 22 ? `${ev.name.slice(0, 20)}…` : ev.name;
    return {
      id: ev.id,
      name: ev.name,
      shortName,
      required: fin.donationRequired,
      donations: fin.totalDonations,
      expenses: fin.totalExpenses,
      balance: fin.balance,
    };
  });

  return {
    totalMembers: activeMembers.length,
    totalLifeMembers: lifeMembers.length,
    totalGeneralMembers: generalMembers.length,
    totalMemberContributions,
    totalLifeContributions,
    totalGeneralContributions,
    totalEventDonations,
    totalExpenses,
    availableBalance,
    totalEvents: activeEvents.length,
    upcomingEventsCount: upcomingEvents.length,
    completedEventsCount: completedEvents.length,
    membershipSplit: [
      { name: 'Life Members', value: lifeMembers.length, color: '#15803d' },
      { name: 'General Members', value: generalMembers.length, color: '#d97706' },
    ],
    monthlyContributions,
    eventFinancialSeries,
  };
}
