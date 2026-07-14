import { formatDistanceToNow } from 'date-fns';
import { Bell, Check, ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';
import type React from 'react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  useDeleteNotificationMutation,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
} from '@/features/notification/hooks';
import { navigateNotification } from '@/shared/utils/navigation';

export default function NotificationsPage() {
  const [page, setPage] = useState(0);
  const navigate = useNavigate();
  const pageSize = 10;

  const { data, isLoading } = useNotificationsQuery(page, pageSize);
  const markReadMutation = useMarkNotificationReadMutation();
  const markAllReadMutation = useMarkAllNotificationsReadMutation();
  const deleteMutation = useDeleteNotificationMutation();

  const handleNotificationClick = (id: number, linkUrl: string | null, isRead: boolean) => {
    if (!isRead) {
      markReadMutation.mutate(id);
    }
    if (linkUrl) {
      navigateNotification(navigate, linkUrl);
    }
  };

  const handleDelete = (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    deleteMutation.mutate(id);
  };

  const handleMarkAllRead = () => {
    markAllReadMutation.mutate();
  };

  const totalPages = data?.totalPages || 0;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="h-9 w-9 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
              <Bell className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Notifications</h1>
          </div>
          <p className="text-sm text-gray-500 mt-1">Your activity and updates in one place.</p>
        </div>

        {data && data.content.length > 0 && (
          <button
            type="button"
            onClick={handleMarkAllRead}
            className="flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 hover:bg-blue-100/50 rounded-xl transition-all cursor-pointer disabled:opacity-50 self-start sm:self-auto"
            disabled={markAllReadMutation.isPending}
          >
            <Check className="w-4 h-4" />
            Mark all as read
          </button>
        )}
      </div>

      {/* Main Content */}
      <div className="bg-white rounded-2xl border border-gray-150 shadow-sm overflow-hidden">
        {isLoading ? (
          <div className="p-16 text-center text-gray-500 flex flex-col items-center justify-center">
            <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mb-3"></div>
            <p className="text-sm font-medium">Loading notifications...</p>
          </div>
        ) : !data || data.content.length === 0 ? (
          <div className="p-16 text-center text-gray-400 flex flex-col items-center justify-center">
            <Bell className="w-12 h-12 mb-3 text-gray-300 stroke-[1.5]" />
            <p className="text-base font-semibold text-gray-900 mb-1">No notifications yet</p>
            <p className="text-sm max-w-xs text-gray-400">
              We will notify you when something important happens.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-150">
            {/* List */}
            <div className="divide-y divide-gray-50">
              {data.content.map((notification) => (
                <div
                  key={notification.id}
                  className={`flex justify-between items-start group transition-all duration-200 hover:bg-gray-50/50 px-6 py-4 ${
                    notification.isRead ? 'opacity-70' : 'bg-blue-50/10'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      handleNotificationClick(
                        notification.id,
                        notification.linkUrl,
                        notification.isRead,
                      )
                    }
                    className="flex-1 min-w-0 text-left cursor-pointer focus:outline-none"
                  >
                    <div className="pr-4">
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-sm truncate ${
                            notification.isRead
                              ? 'font-semibold text-gray-700'
                              : 'font-bold text-gray-950'
                          }`}
                        >
                          {notification.title}
                        </span>
                        {!notification.isRead && (
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0"></span>
                        )}
                      </div>
                      <p
                        className={`text-sm mt-1 leading-relaxed ${
                          notification.isRead
                            ? 'text-gray-500 font-normal'
                            : 'text-gray-700 font-medium'
                        }`}
                      >
                        {notification.message}
                      </p>
                      <p className="text-[11px] text-gray-400 mt-2 font-medium">
                        {formatDistanceToNow(new Date(notification.createdAt), {
                          addSuffix: true,
                        })}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center self-center pl-2">
                    <button
                      type="button"
                      onClick={(e) => handleDelete(e, notification.id)}
                      className="text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity p-2 hover:bg-red-50 rounded-xl cursor-pointer"
                      title="Delete notification"
                      disabled={deleteMutation.isPending}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="px-6 py-4 bg-gray-50/30 flex items-center justify-between gap-4 border-t border-gray-100">
                <span className="text-xs font-semibold text-gray-500">
                  Page {page + 1} of {totalPages}
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setPage((prev) => Math.max(0, prev - 1))}
                    disabled={page === 0}
                    className="p-1.5 border border-gray-250 rounded-lg hover:bg-white transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPage((prev) => Math.min(totalPages - 1, prev + 1))}
                    disabled={page === totalPages - 1}
                    className="p-1.5 border border-gray-250 rounded-lg hover:bg-white transition-colors disabled:opacity-40 disabled:hover:bg-transparent cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
