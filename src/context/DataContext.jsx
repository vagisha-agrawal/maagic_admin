import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import {
  computeDashboardMetrics,
  dataService,
} from '../services/dataService.js';
import { useAuth } from './AuthContext.jsx';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const { user } = useAuth();
  const actorName = user?.name || 'MAAGIC Administrator';

  const [store, setStore] = useState(() => dataService.loadAll());

  const refresh = useCallback(() => {
    setStore(dataService.loadAll());
  }, []);

  const saveMember = useCallback(
    (payload) => {
      const saved = dataService.saveMember(payload, actorName);
      refresh();
      return saved;
    },
    [actorName, refresh]
  );

  const archiveMember = useCallback(
    (id) => {
      const res = dataService.archiveMember(id, actorName);
      refresh();
      return res;
    },
    [actorName, refresh]
  );

  const saveContribution = useCallback(
    (payload) => {
      const saved = dataService.saveContribution(payload, actorName);
      refresh();
      return saved;
    },
    [actorName, refresh]
  );

  const archiveContribution = useCallback(
    (id) => {
      const res = dataService.archiveContribution(id, actorName);
      refresh();
      return res;
    },
    [actorName, refresh]
  );

  const saveEvent = useCallback(
    (payload) => {
      const saved = dataService.saveEvent(payload, actorName);
      refresh();
      return saved;
    },
    [actorName, refresh]
  );

  const archiveEvent = useCallback(
    (id) => {
      const res = dataService.archiveEvent(id, actorName);
      refresh();
      return res;
    },
    [actorName, refresh]
  );

  const saveExpense = useCallback(
    (payload) => {
      const saved = dataService.saveExpense(payload, actorName);
      refresh();
      return saved;
    },
    [actorName, refresh]
  );

  const archiveExpense = useCallback(
    (id) => {
      const res = dataService.archiveExpense(id, actorName);
      refresh();
      return res;
    },
    [actorName, refresh]
  );

  const restoreRecord = useCallback(
    (entityType, id) => {
      const res = dataService.restoreRecord(entityType, id, actorName);
      refresh();
      return res;
    },
    [actorName, refresh]
  );

  const saveContact = useCallback(
    (payload) => {
      const saved = dataService.saveContact(payload, actorName);
      refresh();
      return saved;
    },
    [actorName, refresh]
  );

  const clearContact = useCallback(() => {
    dataService.clearContact(actorName);
    refresh();
  }, [actorName, refresh]);

  const savePrivacyPolicy = useCallback(
    (payload, createNewVersion = false) => {
      const saved = dataService.savePrivacyPolicy(payload, createNewVersion, actorName);
      refresh();
      return saved;
    },
    [actorName, refresh]
  );

  const commitMembersImport = useCallback(
    (validItems) => {
      const res = dataService.commitMembersImport(validItems, actorName);
      refresh();
      return res;
    },
    [actorName, refresh]
  );

  const commitGeneralContributionsImport = useCallback(
    (validItems) => {
      const res = dataService.commitGeneralContributionsImport(validItems, actorName);
      refresh();
      return res;
    },
    [actorName, refresh]
  );

  const clearSampleData = useCallback(() => {
    dataService.clearSampleData(actorName);
    refresh();
  }, [actorName, refresh]);

  const resetToSampleData = useCallback(() => {
    dataService.resetToSampleData(actorName);
    refresh();
  }, [actorName, refresh]);

  const activeMembers = useMemo(
    () => store.members.filter((m) => !m.isArchived),
    [store.members]
  );
  const activeEvents = useMemo(
    () => store.events.filter((e) => !e.isArchived),
    [store.events]
  );
  const activeContributions = useMemo(
    () => store.contributions.filter((c) => !c.isArchived),
    [store.contributions]
  );
  const activeExpenses = useMemo(
    () => store.expenses.filter((e) => !e.isArchived),
    [store.expenses]
  );

  const dashboardMetrics = useMemo(
    () =>
      computeDashboardMetrics({
        members: store.members,
        events: store.events,
        contributions: store.contributions,
        expenses: store.expenses,
      }),
    [store.members, store.events, store.contributions, store.expenses]
  );

  const value = {
    ...store,
    activeMembers,
    activeEvents,
    activeContributions,
    activeExpenses,
    dashboardMetrics,
    refresh,
    saveMember,
    archiveMember,
    saveContribution,
    archiveContribution,
    saveEvent,
    archiveEvent,
    saveExpense,
    archiveExpense,
    restoreRecord,
    saveContact,
    clearContact,
    savePrivacyPolicy,
    commitMembersImport,
    commitGeneralContributionsImport,
    clearSampleData,
    resetToSampleData,
  };

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
