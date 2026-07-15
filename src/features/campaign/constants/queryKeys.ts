export const campaignQueryKeys = {
  all: ['campaign'] as const,
  lists: ['campaigns'] as const,
  list: (params?: unknown) => ['campaigns', params] as const,
  detail: (id: number | string) => ['campaign', id] as const,
  followed: ['followed-campaigns'] as const,
};
