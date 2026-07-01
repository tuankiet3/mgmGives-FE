import type {
  WebexAuthorizeResponse,
  WebexConnectionStatus,
} from '@/features/integrations/types.ts';
import { apiClient } from '@/lib/apiClient';
import type { ApiResponse } from '@/shared/types';

const WEBEX_BASE = 'integrations/webex';

export const getWebexStatus = async (): Promise<WebexConnectionStatus> => {
  const response = await apiClient.get<ApiResponse<WebexConnectionStatus>>(`${WEBEX_BASE}/status`);
  return response.data.result;
};

export const getWebexAuthorizeUrl = async (): Promise<WebexAuthorizeResponse> => {
  const response = await apiClient.get<ApiResponse<WebexAuthorizeResponse>>(
    `${WEBEX_BASE}/oauth/authorize`,
  );
  return response.data.result;
};

export const disconnectWebex = async (): Promise<void> => {
  await apiClient.delete<ApiResponse<void>>(WEBEX_BASE);
};

export const webexIntegrationApi = {
  getWebexStatus,
  getWebexAuthorizeUrl,
  disconnectWebex,
};
