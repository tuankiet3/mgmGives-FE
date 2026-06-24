export interface FollowedCampaignResponse {
  campaignId: number;
  title: string;
  description: string;
  status: string;
  startDate: string;
  endDate: string;
  target: number;
  priority: string;
  followedAt: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export interface ApiResponse<T> {
  message?: string;
  result: T;
}
