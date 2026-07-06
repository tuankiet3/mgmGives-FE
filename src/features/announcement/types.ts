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
}

export interface UpdateAnnouncementRequest {
  title: string;
  content: string;
}

export interface AnnouncementPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  empty: boolean;
}
