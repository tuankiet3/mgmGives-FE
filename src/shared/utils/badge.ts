/**
 * Tailwind class names for campaign status badges.
 */
export const getStatusClassName = (status: string): string => {
  switch (status) {
    case 'APPROVED':
    case 'ACTIVE':
      return 'bg-green-50 text-green-700 border-green-200';
    case 'PENDING':
      return 'bg-yellow-50 text-yellow-700 border-yellow-200';
    case 'CLOSED':
      return 'bg-gray-100 text-gray-700 border-gray-200';
    case 'REJECTED':
      return 'bg-red-50 text-red-700 border-red-200';
    default:
      return 'bg-blue-50 text-blue-700 border-blue-200';
  }
};

/**
 * Tailwind class names for campaign priority badges.
 */
export const getPriorityClassName = (priority: string): string => {
  switch (priority) {
    case 'HIGH':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'MEDIUM':
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'LOW':
      return 'bg-gray-50 text-gray-700 border-gray-200';
    default:
      return 'bg-blue-50 text-blue-700 border-blue-200';
  }
};
