import { Pencil, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { CategoryModal, useCategoryMutations, useCategoryQuery } from '@/features/admin';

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
import { checkCategoryDeletion } from '../api';
import type { AdminCategoryResponse } from '../types';

export default function CategoriesPage() {
  const {
    categories,
    isLoading,
    searchQuery,
    setSearchQuery,
    showDeleted,
    setShowDeleted,
    currentPage,
    setCurrentPage,
    totalPages,
    totalElements,
    pageSize,
    refetch,
  } = useCategoryQuery();

  const { handleRestore, handleDeleteConfirm, handleSaveCategory } = useCategoryMutations({
    onSuccess: refetch,
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<AdminCategoryResponse | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<AdminCategoryResponse | null>(null);
  const [categoryToRestore, setCategoryToRestore] = useState<{ id: number; name: string } | null>(
    null,
  );
  const [deleteCheckLoading, setDeleteCheckLoading] = useState(false);
  const [deleteCheckData, setDeleteCheckData] = useState<{
    assignedCampaignsCount: number;
    onlyCategoryCampaignsCount: number;
  } | null>(null);

  const handleOpenAdd = () => {
    setEditingCategory(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (category: AdminCategoryResponse) => {
    setEditingCategory(category);
    setIsModalOpen(true);
  };

  const handleOpenDelete = async (category: AdminCategoryResponse) => {
    setCategoryToDelete(category);
    setDeleteCheckLoading(true);
    try {
      const response = await checkCategoryDeletion(category.id);
      if (response.success && response.result) {
        setDeleteCheckData(response.result);
      }
    } catch {
      toast.error('Failed to retrieve category usage statistics');
    } finally {
      setDeleteCheckLoading(false);
    }
  };

  const closeAddEdit = () => {
    setIsModalOpen(false);
    setTimeout(() => setEditingCategory(null), 200);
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
            value={showDeleted ? 'Deleted' : 'Active'}
            onChange={(e) => setShowDeleted(e.target.value === 'Deleted')}
            className="w-full h-11 px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors cursor-pointer"
          >
            <option value="Active">Active</option>
            <option value="Deleted">Deleted</option>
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
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={4} className="h-48 text-center text-gray-500">
                  Loading categories...
                </TableCell>
              </TableRow>
            ) : categories.length > 0 ? (
              categories.map((category) => (
                <TableRow key={category.id}>
                  <TableCell className="font-medium text-gray-900">{category.name}</TableCell>
                  <TableCell className="text-gray-500">
                    <div
                      className="max-w-50 sm:max-w-xs md:max-w-md truncate"
                      title={category.description}
                    >
                      {category.description}
                    </div>
                  </TableCell>
                  <TableCell className="text-center text-gray-500 font-medium">
                    {category.campaignsCount ?? 0}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {category.deletedAt ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRestore(category.id)}
                          title="Restore Category"
                        >
                          <RotateCcw className="h-4 w-4 text-blue-600 hover:text-blue-700" />
                        </Button>
                      ) : (
                        <>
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
                            onClick={() => handleOpenDelete(category)}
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
                <TableCell colSpan={4} className="h-48 text-center">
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
                    {(searchQuery || showDeleted) && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSearchQuery('');
                          setShowDeleted(false);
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
        existingCategories={categories}
        onSave={async (data) => {
          const res = await handleSaveCategory(editingCategory, data);
          if (res?.success) {
            closeAddEdit();
            return true;
          } else if (res?.isDeletedCollision && res?.deletedId !== undefined) {
            setCategoryToRestore({ id: res.deletedId, name: res.name || '' });
            closeAddEdit();
            return true;
          }
          return false;
        }}
      />

      {/* Delete Confirmation Modal */}
      <Dialog
        isOpen={categoryToDelete !== null}
        onClose={() => {
          setCategoryToDelete(null);
          setDeleteCheckData(null);
        }}
        title="Delete Category"
      >
        <div className="mt-2 space-y-4">
          <p className="text-sm text-gray-500">
            Are you sure you want to delete the category{' '}
            <span className="font-semibold text-gray-900">"{categoryToDelete?.name}"</span>?
          </p>

          {deleteCheckLoading ? (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 flex items-center justify-center">
              <p className="text-xs text-amber-700 animate-pulse">Checking category usage...</p>
            </div>
          ) : deleteCheckData ? (
            <div className="rounded-lg bg-amber-50 border border-amber-200 p-4 text-sm text-amber-800 space-y-2">
              <p className="font-semibold flex items-center gap-1.5 text-amber-900">⚠️ Warning:</p>
              <p className="leading-relaxed">
                This category is assigned to{' '}
                <span className="font-bold">{deleteCheckData.assignedCampaignsCount}</span>{' '}
                campaigns, and is the only category for{' '}
                <span className="font-bold">{deleteCheckData.onlyCategoryCampaignsCount}</span>{' '}
                campaigns.
              </p>
            </div>
          ) : null}
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              setCategoryToDelete(null);
              setDeleteCheckData(null);
            }}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={deleteCheckLoading}
            onClick={async () => {
              if (categoryToDelete) {
                await handleDeleteConfirm(categoryToDelete.id);
                setCategoryToDelete(null);
                setDeleteCheckData(null);
              }
            }}
          >
            Delete
          </Button>
        </div>
      </Dialog>

      {/* Restore Confirmation Modal */}
      <Dialog
        isOpen={categoryToRestore !== null}
        onClose={() => setCategoryToRestore(null)}
        title="Restore Category"
      >
        <div className="mt-2 space-y-4">
          <p className="text-sm text-gray-500">
            A category named{' '}
            <span className="font-semibold text-gray-900">"{categoryToRestore?.name}"</span> already
            exists in the archives. Would you like to restore it instead of creating a new one?
          </p>
        </div>

        <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
          <Button type="button" variant="outline" onClick={() => setCategoryToRestore(null)}>
            Cancel
          </Button>
          <Button
            type="button"
            onClick={async () => {
              if (categoryToRestore) {
                await handleRestore(categoryToRestore.id);
                setCategoryToRestore(null);
              }
            }}
          >
            Restore
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
