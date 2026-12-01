import { create } from 'zustand';
import { apiUrl } from '../lib/api';

export interface Incident {
  id: string;
  timestamp: string;
  equipment_id: string;
  title: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  root_cause: string;
  oem_part: string;
  confidence_score: number;
}

interface MaintenanceState {
  incidents: Incident[];
  severityFilter: string;
  sortBy: string;
  fetchIncidents: () => Promise<void>;
  setSeverityFilter: (severity: string) => void;
  setSortBy: (sortBy: string) => void;
}

export const useMaintenanceStore = create<MaintenanceState>((set) => ({
  incidents: [],
  severityFilter: 'ALL',
  sortBy: 'latest',

  fetchIncidents: async () => {
    try {
      const res = await fetch(apiUrl('/api/incidents'));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      set({ incidents: Array.isArray(data) ? data : [] });
    } catch (err) {
      console.error('Gagal fetch incidents:', err);
    }
  },

  setSeverityFilter: (severity) => set({ severityFilter: severity }),
  setSortBy: (sortBy) => set({ sortBy }),
}));