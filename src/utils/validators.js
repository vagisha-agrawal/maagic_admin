/**
 * Validation utilities for MAAGIC Admin forms and imports
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^[+]?[\d\s\-()]{10,16}$/;

export function isValidEmail(email) {
  if (!email || !String(email).trim()) return true;
  return EMAIL_REGEX.test(String(email).trim());
}

export function isValidMobile(mobile) {
  if (!mobile || !String(mobile).trim()) return true;
  const trimmed = String(mobile).trim();
  const digits = trimmed.replace(/\D/g, '');
  return MOBILE_REGEX.test(trimmed) && digits.length >= 10 && digits.length <= 15;
}

export function validateMember(data, existingMembers = [], editingId = null) {
  const errors = {};
  const memberNo = String(data.memberNo || '').trim();
  const name = String(data.name || '').trim();

  if (!memberNo) {
    errors.memberNo = 'Member No. is required (e.g., A0001).';
  } else {
    const duplicate = existingMembers.find(
      (m) =>
        !m.isArchived &&
        m.id !== editingId &&
        String(m.memberNo || '').trim().toLowerCase() === memberNo.toLowerCase()
    );
    if (duplicate) {
      errors.memberNo = `Member No. "${memberNo}" already exists for ${duplicate.name}.`;
    }
  }

  if (!name) {
    errors.name = 'Full name is required.';
  } else if (name.length < 2) {
    errors.name = 'Name must be at least 2 characters.';
  }

  if (!data.membershipType || !['Life Member', 'General Member'].includes(data.membershipType)) {
    errors.membershipType = 'Please select Life Member or General Member.';
  }

  if (data.email && !isValidEmail(data.email)) {
    errors.email = 'Please enter a valid email address.';
  }

  if (data.mobile && !isValidMobile(data.mobile)) {
    errors.mobile = 'Please enter a valid mobile number (at least 10 digits).';
  }

  if (data.passYear !== undefined && data.passYear !== null && String(data.passYear).trim() !== '') {
    const yr = Number(data.passYear);
    const maxYear = new Date().getFullYear() + 2;
    if (!Number.isInteger(yr) || yr < 1940 || yr > maxYear) {
      errors.passYear = `Pass Year must be a 4-digit year between 1940 and ${maxYear}.`;
    }
  }

  return errors;
}

export function validateContribution(data) {
  const errors = {};
  const amount = Number(data.amount);

  if (data.contributionType === 'event_donation') {
    if (!data.eventId) {
      errors.eventId = 'Please select an event.';
    }
    if (data.isMemberDonor && !data.memberId) {
      errors.memberId = 'Please select a MAAGIC member.';
    }
    if (!data.isMemberDonor && !String(data.donorName || '').trim()) {
      errors.donorName = 'Donor name is required for non-member donations.';
    }
  } else if (!data.memberId) {
    errors.memberId = 'Please select a member.';
  }

  if (data.amount === '' || data.amount === null || data.amount === undefined || Number.isNaN(amount)) {
    errors.amount = 'Contribution amount is required.';
  } else if (amount < 0) {
    errors.amount = 'Amount must be greater than or equal to ₹0.';
  }

  if (!data.date) {
    errors.date = 'Date is required.';
  }

  if (!data.paymentMethod) {
    errors.paymentMethod = 'Payment method is required.';
  }

  return errors;
}

export function validateEvent(data) {
  const errors = {};
  if (!String(data.name || '').trim()) {
    errors.name = 'Event name is required.';
  }
  if (!data.date) {
    errors.date = 'Event date is required.';
  }
  if (!String(data.address || '').trim()) {
    errors.address = 'Event address or venue is required.';
  }
  const donationRequired = Number(data.donationRequired);
  if (
    data.donationRequired !== '' &&
    data.donationRequired !== null &&
    data.donationRequired !== undefined &&
    (Number.isNaN(donationRequired) || donationRequired < 0)
  ) {
    errors.donationRequired = 'Donation required must be ₹0 or greater.';
  }
  if (!String(data.organiser || '').trim()) {
    errors.organiser = 'Organiser name is required.';
  }
  if (!String(data.purpose || '').trim()) {
    errors.purpose = 'Please describe why this event is happening.';
  }
  if (!data.status) {
    errors.status = 'Status is required.';
  }
  return errors;
}

export function validateExpense(data) {
  const errors = {};
  if (!data.eventId) {
    errors.eventId = 'Please select an associated event.';
  }
  if (!data.date) {
    errors.date = 'Expense date is required.';
  }
  if (!data.category) {
    errors.category = 'Expense category is required.';
  }
  if (!String(data.description || '').trim()) {
    errors.description = 'Expense description is required.';
  }
  const amount = Number(data.amount);
  if (data.amount === '' || data.amount === null || data.amount === undefined || Number.isNaN(amount)) {
    errors.amount = 'Expense amount is required.';
  } else if (amount < 0) {
    errors.amount = 'Expense amount must be ₹0 or greater.';
  }
  if (!String(data.paidTo || '').trim()) {
    errors.paidTo = 'Payee ("Paid To") is required.';
  }
  if (!data.paymentMethod) {
    errors.paymentMethod = 'Payment method is required.';
  }
  return errors;
}

export function validateContact(data) {
  const errors = {};
  if (!String(data.organizationName || '').trim()) {
    errors.organizationName = 'Organization name is required.';
  }
  if (data.email && !isValidEmail(data.email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (data.phone && !isValidMobile(data.phone)) {
    errors.phone = 'Please enter a valid phone number.';
  }
  return errors;
}

export function validatePrivacyPolicy(data) {
  const errors = {};
  if (!String(data.title || '').trim()) {
    errors.title = 'Policy title is required.';
  }
  if (!String(data.content || '').trim()) {
    errors.content = 'Policy content cannot be empty.';
  }
  if (!data.effectiveDate) {
    errors.effectiveDate = 'Effective date is required.';
  }
  if (!String(data.version || '').trim()) {
    errors.version = 'Version number is required (e.g., 1.0).';
  }
  return errors;
}
