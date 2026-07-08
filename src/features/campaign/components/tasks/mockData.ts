export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';

export interface TaskUser {
  id: number;
  name: string;
  email: string;
  avatarUrl?: string;
  role: 'ADMIN' | 'VOLUNTEER';
}

export interface BoardLabel {
  id: string;
  title: string;
  color: string;
}

export interface Task {
  id: string;
  campaignId: number;
  summary: string;
  description: string;
  dueDate: string;
  // Array of label IDs referencing BoardLabel entries
  labels: string[];
  status: TaskStatus;
  assignees: TaskUser[];
  reporter: TaskUser;
  // ISO timestamp used for sorting
  createdAt: string;
}

// ─── Seed users ───────────────────────────────────────────────────────────────

const adminUser: TaskUser = {
  id: 1,
  name: 'Nguyen Van Admin',
  email: 'admin.nguyen@mgm-technology.com',
  avatarUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=80&fit=crop&q=60',
  role: 'ADMIN',
};

const volunteerA: TaskUser = {
  id: 2,
  name: 'Tran Thi Volunteer A',
  email: 'volunteer.a@mgm-technology.com',
  avatarUrl: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=80&fit=crop&q=60',
  role: 'VOLUNTEER',
};

const volunteerB: TaskUser = {
  id: 3,
  name: 'Pham Van Volunteer B',
  email: 'volunteer.b@mgm-technology.com',
  avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=80&fit=crop&q=60',
  role: 'VOLUNTEER',
};

const volunteerC: TaskUser = {
  id: 4,
  name: 'Le Minh Volunteer C',
  email: 'volunteer.c@mgm-technology.com',
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&fit=crop&q=60',
  role: 'VOLUNTEER',
};

// ─── Exported seed data ────────────────────────────────────────────────────────

export const mockCampaignUsers: TaskUser[] = [adminUser, volunteerA, volunteerB, volunteerC];

export const initialBoardLabels: BoardLabel[] = [
  { id: 'l1', title: 'Content', color: '#4DA379' },
  { id: 'l2', title: 'Launch', color: '#9F72C6' },
  { id: 'l3', title: 'Design', color: '#E6739A' },
  { id: 'l4', title: 'Marketing', color: '#DFAC34' },
  { id: 'l5', title: 'Outreach', color: '#86BE54' },
  { id: 'l6', title: 'Urgent', color: '#E25C5F' },
  { id: 'l7', title: 'Logistics', color: '#55B5CC' },
];

export const initialMockTasks: Task[] = [
  {
    id: 'task-1',
    campaignId: 0,
    summary: 'Prepare project introduction documents',
    description:
      'Draft introduction content, objectives, and book-donation drop-off locations for social media and internal newsletters.',
    dueDate: '2026-07-15',
    labels: ['l1', 'l2'],
    status: 'TODO',
    assignees: [volunteerA, volunteerB],
    reporter: adminUser,
    createdAt: '2026-07-01T08:00:00.000Z',
  },
  {
    id: 'task-2',
    campaignId: 0,
    summary: 'Design standees and marketing banners',
    description:
      'Create marketing assets including homepage banners, lobby standees, and Facebook post templates.',
    dueDate: '2026-07-12',
    labels: ['l3', 'l4'],
    status: 'IN_PROGRESS',
    assignees: [volunteerC],
    reporter: adminUser,
    createdAt: '2026-07-02T09:00:00.000Z',
  },
  {
    id: 'task-3',
    campaignId: 0,
    summary: 'Contact primary school in highland area',
    description:
      'Reach out to the principal of Cao Son Primary School to survey student numbers, required textbooks, and agree on a donation date.',
    dueDate: '2026-07-10',
    labels: ['l5', 'l6'],
    status: 'DONE',
    assignees: [volunteerA],
    reporter: adminUser,
    createdAt: '2026-07-03T10:00:00.000Z',
  },
  {
    id: 'task-4',
    campaignId: 0,
    summary: 'Collect and sort donated books — batch 1',
    description:
      'Receive donated books at the ground-floor lobby, then sort by age group (primary / secondary) and genre (textbook, comic, skill).',
    dueDate: '2026-07-20',
    labels: ['l7'],
    status: 'TODO',
    assignees: [volunteerB, volunteerC],
    reporter: adminUser,
    createdAt: '2026-07-04T11:00:00.000Z',
  },
];
