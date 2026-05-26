import { create } from 'zustand';
import type { ApiHealthStatus, PlatformHealthState } from '@/lib/api/health';

export type { PlatformHealthState, ServiceStatus } from '@/lib/api/health';

const DEFAULT_SERVICES: PlatformHealthState = {
  api: 'down',
  database: 'down',
  redis: 'down',
  meilisearch: 'down',
};

interface ApiHealthStore {
  bannerStatus: ApiHealthStatus;
  services: PlatformHealthState;
  servicesLoading: boolean;
  setBannerStatus: (status: ApiHealthStatus) => void;
  setServices: (services: PlatformHealthState) => void;
  setServicesLoading: (loading: boolean) => void;
}

export const useApiHealthStore = create<ApiHealthStore>((set) => ({
  bannerStatus: 'checking',
  services: DEFAULT_SERVICES,
  servicesLoading: true,
  setBannerStatus: (bannerStatus) => set({ bannerStatus }),
  setServices: (services) => set({ services, servicesLoading: false }),
  setServicesLoading: (servicesLoading) => set({ servicesLoading }),
}));
