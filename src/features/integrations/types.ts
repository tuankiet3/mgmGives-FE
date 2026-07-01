export interface WebexConnectionStatus {
  connected: boolean;
  webexEmail: string | null;
  webexPersonId: string | null;
  connectedAt: string | null;
}

export interface WebexAuthorizeResponse {
  authorizeUrl: string;
}
