import type { CampaignMedia } from '@/features/campaign/types';

export interface AnnouncementUserSummary {
  id: number;
  name: string | null;
  email: string | null;
}

export interface Announcement {
  id: number;
  campaignId: number;
  title: string;
  content: string;
  createdBy: AnnouncementUserSummary | null;
  createdAt: string;
  updatedAt: string;
  media?: CampaignMedia[];
}

export interface AudienceFilter {
  includeMembers: boolean;
  includeFollowers: boolean;
  includeDonors: boolean;
}

export interface CreateAnnouncementRequest {
  title: string;
  content: string;
  audienceFilter?: AudienceFilter | null;
  mediaIds?: number[];
}

export interface UpdateAnnouncementRequest {
  title: string;
  content: string;
  mediaIds?: number[];
}

export interface AnnouncementPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  empty: boolean;
}
