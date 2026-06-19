import { Check, Pencil, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Dialog } from '@/shared/components/ui/Dialog';
import { Input } from '@/shared/components/ui/Input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/Table';
import { CategoryModal } from '../components/CategoryModal';
import { useCategoryMutations } from '../hooks/useCategoryMutations';
import { useCategoryQuery } from '../hooks/useCategoryQuery';
import type { AdminCategoryResponse, CategoryStatus } from '../types';

const STATUS_LABELS: Record<CategoryStatus, string> = {
  APPROVED: 'Approved',
  PENDING: 'Pending',
  REJECTED: 'Rejected',
  HIDDEN: 'Hidden',
};

export default function CategoriesPage() {
  const {
    categories,
    isLoading,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    currentPage,
    setCurrentPage,
    totalPages,
    totalElements,
    pageSize,
    refetch,
  } = useCategoryQuery();

  const { handleApprove, handleReject, handleRestore, handleDeleteConfirm, handleSaveCategory } =
    useCategoryMutations({ onSuccess: refetch });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<AdminCategoryResponse | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<AdminCategoryResponse | null>(null);

  const handleOpenAdd = () => {
    setEditingCategory(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (category: AdminCategoryResponse) => {
    setEditingCategory(category);
    setIsModalOpen(true);
  };

  const closeAddEdit = () => {
    setIsModalOpen(false);
    setEditingCategory(null);
  };

  const getStatusBadgeVariant = (status: CategoryStatus) => {
    switch (status) {
      case 'APPROVED':
        return 'success';
      case 'PENDING':
        return 'warning';
      case 'REJECTED':
        return 'destructive';
      case 'HIDDEN':
        return 'secondary';
      default:
        return 'default';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-gray-900">Categories</h1>
          <p className="text-gray-500 mt-1">
            Curate the campaign taxonomy employees see when browsing and creating campaigns.
          </p>
        </div>
        <Button
          onClick={handleOpenAdd}
          className="bg-blue-600 hover:bg-blue-700 text-white shrink-0"
        >
          <Plus className="h-4 w-4 mr-2" />
          New category
        </Button>
      </div>

      {/* Toolbar / Search (Wrapped in a distinct box) */}
      <div className="bg-gray-50 border border-gray-200 p-4 rounded-xl shadow-sm flex flex-col sm:flex-row gap-4">
        {/* Search Input with Clear Button */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <Input
            placeholder="Search by name or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 pr-10 w-full bg-white"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Status Filter */}
        <div className="w-full sm:w-48 shrink-0">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as CategoryStatus | 'All')}
            className="w-full h-11 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors cursor-pointer"
          >
            <option value="All">All Statuses</option>
            <option value="APPROVED">Approved</option>
            <option value="PENDING">Pending</option>
            <option value="REJECTED">Rejected</option>
            <option value="HIDDEN">Hidden</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border shadow-sm">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Category Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-center">Campaigns</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={5} className="h-48 text-center text-gray-500">
                  Loading categories...
                </TableCell>
              </TableRow>
            ) : categories.length > 0 ? (
              categories.map((category) => (
                <TableRow key={category.id}>
                  <TableCell className="font-medium text-gray-900">{category.name}</TableCell>
                  <TableCell className="text-gray-500">
                    <div
                      className="max-w-[200px] sm:max-w-xs md:max-w-md truncate"
                      title={category.description}
                    >
                      {category.description}
                    </div>
                  </TableCell>
                  <TableCell className="text-center text-gray-500 font-medium">
                    {category.campaignsCount ?? 0}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(category.status)}>
                      {STATUS_LABELS[category.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {category.status === 'HIDDEN' ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRestore(category)}
                          title="Restore Category"
                        >
                          <RotateCcw className="h-4 w-4 text-blue-600 hover:text-blue-700" />
                        </Button>
                      ) : (
                        <>
                          {category.status === 'PENDING' && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleApprove(category)}
                                title="Approve Category"
                              >
                                <Check className="h-4 w-4 text-emerald-600 hover:text-emerald-700" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleReject(category)}
                                title="Reject Category"
                              >
                                <X className="h-4 w-4 text-rose-600 hover:text-rose-700" />
                              </Button>
                            </>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleOpenEdit(category)}
                          >
                            <Pencil className="h-4 w-4 text-gray-500 hover:text-blue-600" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setCategoryToDelete(category)}
                          >
                            <Trash2 className="h-4 w-4 text-gray-500 hover:text-red-600" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-48 text-center">
                  <div className="flex flex-col items-center justify-center text-slate-500 space-y-3 py-6">
                    <div className="rounded-full bg-slate-100 p-3 dark:bg-slate-800">
                      <Search className="h-6 w-6 text-slate-400" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-semibold text-slate-900 text-base">No categories found</p>
                      <p className="text-sm text-slate-500 max-w-xs mx-auto">
                        Your search query didn't match any categories in our taxonomy.
                      </p>
                    </div>
                    {(searchQuery || statusFilter !== 'All') && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSearchQuery('');
                          setStatusFilter('All');
                        }}
                        className="mt-2 text-xs font-semibold cursor-pointer border-slate-200 hover:bg-slate-50"
                      >
                        Reset filters
                      </Button>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border border-gray-200 bg-white px-4 py-3 sm:px-6 rounded-lg shadow-sm">
          <div className="flex flex-1 justify-between sm:hidden">
            <Button
              onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 0))}
              disabled={currentPage === 0}
              variant="outline"
              size="sm"
            >
              Previous
            </Button>
            <Button
              onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages - 1))}
              disabled={currentPage === totalPages - 1}
              variant="outline"
              size="sm"
            >
              Next
            </Button>
          </div>
          <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
            <div>
              <p className="text-sm text-gray-700">
                Showing <span className="font-medium">{currentPage * pageSize + 1}</span> to{' '}
                <span className="font-medium">
                  {Math.min((currentPage + 1) * pageSize, totalElements)}
                </span>{' '}
                of <span className="font-medium">{totalElements}</span> results
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 0))}
                disabled={currentPage === 0}
                variant="outline"
                size="sm"
              >
                Previous
              </Button>
              <span className="text-sm text-gray-700 font-medium">
                Page {currentPage + 1} of {totalPages}
              </span>
              <Button
                onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages - 1))}
                disabled={currentPage === totalPages - 1}
                variant="outline"
                size="sm"
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Add/Edit Modal */}
      <CategoryModal
        isOpen={isModalOpen}
        onClose={closeAddEdit}
        category={editingCategory}
        onSave={(data) => handleSaveCategory(editingCategory, data)}
      />

      {/* Delete Confirmation Modal */}
      <Dialog
        isOpen={categoryToDelete !== null}
        onClose={() => setCategoryToDelete(null)}
        title="Delete Category"
      >
        <div className="mt-2">
          <p className="text-sm text-gray-500">
            Are you sure you want to delete the category{' '}
            <span className="font-semibold text-gray-900">"{categoryToDelete?.name}"</span>? This
            action cannot be undone.
          </p>
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button type="button" variant="outline" onClick={() => setCategoryToDelete(null)}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={async () => {
              if (categoryToDelete) {
                await handleDeleteConfirm(categoryToDelete.id);
                setCategoryToDelete(null);
              }
            }}
          >
            Delete
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
