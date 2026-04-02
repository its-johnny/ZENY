import { Role, EventVisibility, VenueLayoutType, Language, Theme } from './enums';

export interface NotificationPreferences {
  email: boolean;
  push: boolean;
  sms: boolean;
}

export interface CompanyRole {
  company: Company;
  role: Role;
  createdAt: string;
}

export interface User {
  id: string;
  email: string;
  username: string;
  phone?: string;
  phoneVerified: boolean;
  avatarUrl?: string;
  language: Language;
  theme: Theme;
  notificationPreferences: NotificationPreferences;
  globalRole: Role;
  companyRoles: CompanyRole[];
  verified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Company {
  id: string;
  name: string;
  description?: string;
  logoUrl?: string;
  contactEmail: string;
  website?: string;
  settings: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface Venue {
  id: string;
  company: Company;
  name: string;
  address: string;
  capacity?: number;
  layoutType?: VenueLayoutType;
  latitude?: number;
  longitude?: number;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface Event {
  id: string;
  company: Company;
  venue?: Venue;
  title: string;
  description?: string;
  category?: string;
  tags: string[];
  startDate: string;
  endDate: string;
  visibility: EventVisibility;
  metadata: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface Session {
  id: string;
  deviceType?: string;
  deviceName?: string;
  ipAddress?: string;
  userAgent?: string;
  lastActiveAt: string;
  createdAt: string;
}

export interface AuthPayload {
  accessToken: string;
  refreshToken: string;
  user: User;
}
