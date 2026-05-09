import { createSignal, createContext, useContext } from "solid-js";
import type { MockUser, MockBatch, MockReagent, MockAlert } from "./mockData";
import { mockUsers, mockBatches, mockReagents, mockAlerts } from "./mockData";

type AppStore = {
  currentUser: () => MockUser | null;
  setCurrentUser: (user: MockUser | null) => void;
  batches: () => MockBatch[];
  setBatches: (batches: MockBatch[]) => void;
  reagents: () => MockReagent[];
  alerts: () => MockAlert[];
  setAlerts: (alerts: MockAlert[]) => void;
  selectedBatches: () => Set<string>;
  toggleBatchSelection: (id: string) => void;
  selectAllBatches: (ids: string[]) => void;
  clearSelection: () => void;
  notifications: () => { id: string; type: string; message: string }[];
  addNotification: (type: string, message: string) => void;
  removeNotification: (id: string) => void;
};

const AppContext = createContext<AppStore>();

export function AppProvider(props: { children: any }) {
  const [currentUser, setCurrentUser] = createSignal<MockUser | null>(mockUsers[0]);
  const [batches, setBatches] = createSignal<MockBatch[]>([...mockBatches]);
  const [reagents] = createSignal<MockReagent[]>([...mockReagents]);
  const [alerts, setAlerts] = createSignal<MockAlert[]>([...mockAlerts]);
  const [selectedBatches, setSelectedBatches] = createSignal<Set<string>>(new Set());
  const [notifications, setNotifications] = createSignal<{ id: string; type: string; message: string }[]>([]);

  const toggleBatchSelection = (id: string) => {
    const current = new Set(selectedBatches());
    if (current.has(id)) {
      current.delete(id);
    } else {
      current.add(id);
    }
    setSelectedBatches(current);
  };

  const selectAllBatches = (ids: string[]) => {
    const current = selectedBatches();
    const allSelected = ids.every(id => current.has(id));
    if (allSelected) {
      setSelectedBatches(new Set());
    } else {
      setSelectedBatches(new Set(ids));
    }
  };

  const clearSelection = () => {
    setSelectedBatches(new Set());
  };

  const addNotification = (type: string, message: string) => {
    const id = `notif-${Date.now()}`;
    setNotifications(prev => [...prev, { id, type, message }]);
    setTimeout(() => removeNotification(id), 3000);
  };

  const removeNotification = (id: string) => {
    setNotifications(prev => prev.filter(n => n.id !== id));
  };

  const store: AppStore = {
    currentUser,
    setCurrentUser,
    batches,
    setBatches,
    reagents,
    alerts,
    setAlerts,
    selectedBatches,
    toggleBatchSelection,
    selectAllBatches,
    clearSelection,
    notifications,
    addNotification,
    removeNotification
  };

  return (
    <AppContext.Provider value={store}>
      {props.children}
    </AppContext.Provider>
  );
}

export function useAppStore() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppStore must be used within AppProvider");
  }
  return ctx;
}
