import { create } from 'zustand';
import {
  DEFAULT_API_CAPABILITIES,
  type ApiCapabilities,
  type ApiHealthStatus,
  type PlatformHealthState,
} from '@/lib/api/health';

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
  capabilities: ApiCapabilities;
  servicesLoading: boolean;
  setBannerStatus: (status: ApiHealthStatus) => void;
  setServices: (services: PlatformHealthState) => void;
  setCapabilities: (capabilities: ApiCapabilities) => void;
  setServicesLoading: (loading: boolean) => void;
}

export const useApiHealthStore = create<ApiHealthStore>((set) => ({
  bannerStatus: 'checking',
  services: DEFAULT_SERVICES,
  capabilities: DEFAULT_API_CAPABILITIES,
  servicesLoading: true,
  setBannerStatus: (bannerStatus) => set({ bannerStatus }),
  setServices: (services) => set({ services, servicesLoading: false }),
  setCapabilities: (capabilities) => set({ capabilities }),
  setServicesLoading: (servicesLoading) => set({ servicesLoading }),
}));
