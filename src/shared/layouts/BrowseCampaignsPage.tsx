import { Compass } from 'lucide-react';

export default function BrowseCampaignsPage() {
  return (
    <div>
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <div className="h-9 w-9 rounded-xl bg-blue-100 flex items-center justify-center text-blue-600">
            <Compass className="h-5 w-5" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Browse Campaigns</h1>
        </div>
        <p className="text-sm text-gray-500 mt-1">Discover and support meaningful campaigns.</p>
      </div>

      <div className="rounded-xl border border-border bg-white p-8 shadow-card text-center">
        <p className="text-gray-400 text-sm">Campaign browser coming soon.</p>
      </div>
    </div>
  );
}
