import { getAdminDonations } from '@/features/donations/api';
import type { DonationAdminResponseData } from '@/features/donations/types/types';
import { apiClient } from '@/lib/apiClient';
import type { ApiResponse } from '@/shared/types';
import type {
  AdminCampaignResponse,
  AdminCategoryResponse,
  AdminDashboardOverview,
  CategoryMix,
  MonthlyActivity,
  PageResponse,
  RecentCampaignItem,
  RecentDonationItem,
} from '../types';
import type { GetCampaignsParams } from './adminCampaignApi';
import type { GetUsersParams } from './adminUserApi';

const CATEGORY_COLORS = [
  '#3B82F6', // blue
  '#10B981', // emerald
  '#F59E0B', // amber
  '#8B5CF6', // violet
  '#EF4444', // red
  '#06B6D4', // cyan
  '#EC4899', // pink
  '#14B8A6', // teal
  '#F97316', // orange
  '#6366F1', // indigo
];

export async function getAdminDashboardData() {
  const usersPromise = apiClient.get<ApiResponse<PageResponse<{ role: string }>>>('admin/users', {
    params: { page: 0, size: 1 } as GetUsersParams,
  });

  const campaignsPromise = apiClient.get<ApiResponse<PageResponse<AdminCampaignResponse>>>(
    'admin/campaigns',
    { params: { page: 0, size: 5, sort: 'createdAt,desc' } as GetCampaignsParams },
  );

  const pendingCampaignsPromise = apiClient.get<ApiResponse<PageResponse<AdminCampaignResponse>>>(
    'admin/campaigns',
    { params: { page: 0, size: 1, status: 'PENDING' } as GetCampaignsParams },
  );

  const donationsPromise = getAdminDonations({
    page: 0,
    size: 5,
    sort: 'createdAt,desc',
  });

  const categoriesPromise = apiClient.get<ApiResponse<PageResponse<AdminCategoryResponse>>>(
    'admin/categories',
    { params: { page: 0, size: 100 } },
  );

  const allUsersPromise = apiClient.get<ApiResponse<PageResponse<{ role: string }>>>(
    'admin/users',
    { params: { page: 0, size: 1, roles: 'ADMIN' } as GetUsersParams },
  );

  const [usersRes, campaignsRes, pendingRes, donationsRes, categoriesRes, adminUsersRes] =
    await Promise.all([
      usersPromise,
      campaignsPromise,
      pendingCampaignsPromise,
      donationsPromise,
      categoriesPromise,
      allUsersPromise,
    ]);

  const overview: AdminDashboardOverview = {
    totalEmployees: usersRes.data.result?.totalElements || 0,
    campaignAdmins: adminUsersRes.data.result?.totalElements || 0,
    totalCampaigns: campaignsRes.data.result?.totalElements || 0,
    pendingCampaigns: pendingRes.data.result?.totalElements || 0,
    totalDonation: 0,
    newUsersThisMonth: 0,
  };

  try {
    const allDonationsRes = await getAdminDonations({
      page: 0,
      size: 1,
    });

    const totalCount = allDonationsRes.result?.totalElements || 0;

    if (totalCount > 0) {
      const allBatch = await getAdminDonations({
        page: 0,
        size: Math.min(totalCount, 10000),
      });
      const currentYear = new Date().getFullYear();
      overview.totalDonation = (allBatch.result?.content || [])
        .filter((d) => {
          const status = d.status as string;
          if (status !== 'SUCCESSFUL' && status !== 'CONFIRMED') return false;
          if (!d.createdAt) return false;
          return new Date(d.createdAt).getFullYear() === currentYear;
        })
        .reduce((sum, d) => sum + Number(d.amount || 0), 0);
    }
  } catch {}

  const recentDonations: RecentDonationItem[] = (donationsRes.result?.content || []).map((d) => ({
    id: d.id,
    donorName: d.isAnonymous ? 'Anonymous' : d.userName || d.donorName || 'Unknown',
    donorEmail: d.isAnonymous ? '' : d.userEmail || '',
    campaignName: d.campaignName,
    amount: d.amount ?? null,
    detail: d.detail ?? null,
    type: d.type,
    status: d.status,
    isAnonymous: d.isAnonymous,
    createdAt: d.createdAt,
  }));

  const recentCampaigns: RecentCampaignItem[] = (campaignsRes.data.result?.content || []).map(
    (c) => ({
      id: c.id,
      title: c.title,
      categoryName: c.categories?.[0]?.name || 'Uncategorized',
      creatorName: c.creatorName,
      status: c.status,
      createdAt: c.createdAt,
    }),
  );

  const categories = categoriesRes.data.result?.content || [];
  const categoryMix: CategoryMix[] = categories
    .filter((cat) => (cat.campaignsCount ?? 0) > 0)
    .map((cat, index) => ({
      name: cat.name,
      count: cat.campaignsCount ?? 0,
      color: CATEGORY_COLORS[index % CATEGORY_COLORS.length] ?? '#3B82F6',
    }));

  // Build monthly activity (from donations creation dates)
  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const now = new Date();
  const monthlyActivity: MonthlyActivity[] = [];
  for (let i = 5; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
    monthlyActivity.push({
      month: monthNames[date.getMonth()] ?? 'Unknown',
      count: 0,
    });
  }

  try {
    const allDonations = await apiClient.get<ApiResponse<PageResponse<DonationAdminResponseData>>>(
      'admin/donations',
      { params: { page: 0, size: 100, sort: 'createdAt,desc' } },
    );
    const donations = allDonations.data.result?.content || [];
    for (const d of donations) {
      const createdDate = new Date(d.createdAt);
      for (const ma of monthlyActivity) {
        const maDate = new Date(now.getFullYear(), monthNames.indexOf(ma.month), 1);
        if (
          createdDate.getMonth() === maDate.getMonth() &&
          createdDate.getFullYear() === maDate.getFullYear()
        ) {
          ma.count++;
        }
      }
    }
  } catch {}

  return {
    overview,
    recentDonations,
    recentCampaigns,
    categoryMix,
    monthlyActivity,
  };
}
