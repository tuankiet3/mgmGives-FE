import { Check, Pencil, Plus, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { CategoryModal } from '@/features/admin';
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

type CategoryStatus = 'Approved' | 'Pending' | 'Rejected' | 'Hidden';

interface Category {
  id: string;
  name: string;
  description: string;
  campaignsCount: number;
  status: CategoryStatus;
}

const mockCategories: Category[] = [
  {
    id: '1',
    name: 'Education',
    description: 'Books, scholarships, school supplies, mentoring.',
    campaignsCount: 8,
    status: 'Approved',
  },
  {
    id: '2',
    name: 'Health',
    description: 'Medical treatment, health camps, equipment.',
    campaignsCount: 5,
    status: 'Approved',
  },
  {
    id: '3',
    name: 'Environment',
    description: 'Reforestation, cleanups, climate action.',
    campaignsCount: 6,
    status: 'Pending',
  },
  {
    id: '4',
    name: 'Community',
    description: 'Local outreach, shelters, family support.',
    campaignsCount: 11,
    status: 'Approved',
  },
  {
    id: '5',
    name: 'Disaster Relief',
    description: 'Emergency response for floods, storms, fires.',
    campaignsCount: 3,
    status: 'Rejected',
  },
];

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>(mockCategories);

  // Search and Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<CategoryStatus | 'All'>('All');

  // Modals State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);

  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);

  const filteredCategories = useMemo(() => {
    return categories.filter((c) => {
      // 1. Text Search (Name + Description)
      const matchesText =
        searchQuery === '' ||
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.description.toLowerCase().includes(searchQuery.toLowerCase());

      // 2. Status Select Filter (Exclude 'Hidden' categories by default)
      const matchesStatus =
        statusFilter === 'All' ? c.status !== 'Hidden' : c.status === statusFilter;

      return matchesText && matchesStatus;
    });
  }, [categories, searchQuery, statusFilter]);

  const handleOpenAdd = () => {
    setEditingCategory(null);
    setIsModalOpen(true);
  };

  const handleOpenEdit = (category: Category) => {
    setEditingCategory(category);
    setIsModalOpen(true);
  };

  const handleDeleteConfirm = () => {
    if (categoryToDelete) {
      setCategories(
        categories.map((c) => (c.id === categoryToDelete.id ? { ...c, status: 'Hidden' } : c)),
      );
      toast.success('Category deleted successfully');
      setCategoryToDelete(null);
    }
  };

  const handleRestoreCategory = (id: string) => {
    setCategories(categories.map((c) => (c.id === id ? { ...c, status: 'Approved' } : c)));
    toast.success('Category restored successfully');
  };

  const handleApproveCategory = (id: string) => {
    setCategories(categories.map((c) => (c.id === id ? { ...c, status: 'Approved' } : c)));
    toast.success('Category approved successfully');
  };

  const handleRejectCategory = (id: string) => {
    setCategories(categories.map((c) => (c.id === id ? { ...c, status: 'Rejected' } : c)));
    toast.success('Category rejected successfully');
  };

  const handleSaveCategory = (data: {
    name: string;
    description?: string;
    status: CategoryStatus;
  }) => {
    if (editingCategory) {
      setCategories(
        categories.map((c) =>
          c.id === editingCategory.id
            ? { ...c, name: data.name, description: data.description || '', status: data.status }
            : c,
        ),
      );
      toast.success('Category updated successfully');
    } else {
      const newCategory: Category = {
        id: Math.random().toString(36).substr(2, 9),
        name: data.name,
        description: data.description || '',
        campaignsCount: 0,
        status: data.status,
      };
      setCategories([...categories, newCategory]);
      toast.success('Category created successfully');
    }
  };

  const getStatusBadgeVariant = (status: CategoryStatus) => {
    switch (status) {
      case 'Approved':
        return 'success';
      case 'Pending':
        return 'warning';
      case 'Rejected':
        return 'destructive';
      case 'Hidden':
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
            <option value="Approved">Approved</option>
            <option value="Pending">Pending</option>
            <option value="Rejected">Rejected</option>
            <option value="Hidden">Hidden (Deleted)</option>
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
            {filteredCategories.length > 0 ? (
              filteredCategories.map((category) => (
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
                    {category.campaignsCount}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getStatusBadgeVariant(category.status)}>
                      {category.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      {category.status === 'Hidden' ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleRestoreCategory(category.id)}
                          title="Restore Category"
                        >
                          <RotateCcw className="h-4 w-4 text-blue-600 hover:text-blue-700" />
                        </Button>
                      ) : (
                        <>
                          {category.status === 'Pending' && (
                            <>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleApproveCategory(category.id)}
                                title="Approve Category"
                              >
                                <Check className="h-4 w-4 text-emerald-600 hover:text-emerald-700" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => handleRejectCategory(category.id)}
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

      {/* Add/Edit Modal */}
      <CategoryModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        category={editingCategory}
        onSave={handleSaveCategory}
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
          <Button type="button" variant="destructive" onClick={handleDeleteConfirm}>
            Delete
          </Button>
        </div>
      </Dialog>
    </div>
  );
}
