import { Calendar, Coins, Compass, Search, TrendingUp } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { type Campaign, getCampaigns } from '@/features/campaigns/api';
import { Input } from '@/shared/components/ui/Input';

export default function BrowseCampaignsPage() {
  const navigate = useNavigate();
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const fetchCampaignList = async () => {
      try {
        setLoading(true);
        // Fetch APPROVED or active campaigns
        const res = await getCampaigns({ page: 0, size: 20 });
        if (res.success && res.result?.content) {
          setCampaigns(res.result.content);
        }
      } catch (err) {
        console.error('Failed to fetch campaigns', err);
      } finally {
        setLoading(false);
      }
    };
    fetchCampaignList();
  }, []);

  const formatVND = (value: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    })
      .format(value)
      .replace(/\s₫/, ' VND');
  };

  const formatDate = (dateStr: string) => {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const filteredCampaigns = campaigns.filter((c) => {
    const query = searchQuery.toLowerCase();
    const titleMatch = (c.title || '').toLowerCase().includes(query);
    const descMatch = (c.description || '').toLowerCase().includes(query);
    const catMatch = (c.categories || []).some((cat) =>
      (cat.name || '').toLowerCase().includes(query),
    );
    return titleMatch || descMatch || catMatch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="h-9 w-9 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
              <Compass className="h-5 w-5" />
            </div>
            <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Browse Campaigns</h1>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Discover and support meaningful internal campaigns.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search campaigns, categories..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 bg-white"
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-80 rounded-xl border border-gray-200 bg-white p-6 shadow-sm animate-pulse"
            />
          ))}
        </div>
      ) : filteredCampaigns.length === 0 ? (
        <div className="rounded-xl border border-gray-200 bg-white p-12 text-center shadow-sm">
          <p className="text-gray-400 text-sm">No campaigns found. Check back later!</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredCampaigns.map((c) => {
            const percentage =
              c.target > 0 ? Math.min(Math.round((c.currentRaised / c.target) * 100), 100) : 0;

            const isClosed = c.status === 'COMPLETED' || new Date(c.endDate) < new Date();

            return (
              // biome-ignore lint/a11y/useSemanticElements: card contains headings and paragraphs, making button tag semantic invalid
              <div
                key={c.id}
                role="button"
                tabIndex={0}
                onClick={() => navigate(`/campaigns/${c.id}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/campaigns/${c.id}`);
                  }
                }}
                className="group flex flex-col justify-between rounded-xl border border-gray-200/85 bg-white p-6 shadow-sm hover:shadow-md hover:border-blue-300 transition-all duration-200 cursor-pointer text-left w-full"
              >
                <div>
                  <div className="flex justify-between items-start gap-4 mb-2">
                    <h2 className="text-base font-bold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                      {c.title}
                    </h2>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase ${
                        isClosed
                          ? 'bg-gray-100 text-gray-600 border border-gray-200'
                          : 'bg-blue-50 text-blue-700 border border-blue-100'
                      }`}
                    >
                      {isClosed ? 'Closed' : 'Active'}
                    </span>
                  </div>

                  <p className="text-xs text-gray-500 line-clamp-2 mb-4 leading-relaxed">
                    {c.description}
                  </p>

                  <div className="flex flex-wrap gap-1.5 mb-5">
                    {c.categories.map((cat) => (
                      <span
                        key={cat.id}
                        className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-gray-50 text-gray-500 border border-gray-100"
                      >
                        {cat.name}
                      </span>
                    ))}
                  </div>

                  {/* Progress Indicator */}
                  <div className="space-y-2 mb-5">
                    <div className="flex justify-between text-[11px] font-semibold text-gray-700">
                      <span className="flex items-center gap-1">
                        <TrendingUp className="h-3 w-3 text-blue-500" />
                        {percentage}% raised
                      </span>
                      <span>Target: {formatVND(c.target)}</span>
                    </div>

                    <div className="h-2 w-full bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-600 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>

                    <div className="flex justify-between text-[11px] text-gray-500 font-medium">
                      <span className="flex items-center gap-1 text-gray-800">
                        <Coins className="h-3.5 w-3.5 text-emerald-500" />
                        {formatVND(c.currentRaised)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="border-t border-gray-100 pt-4 flex justify-between items-center text-[10px] text-gray-400 mt-2">
                  <span className="flex items-center gap-1 font-medium">
                    <Calendar className="h-3.5 w-3.5 text-gray-300" />
                    Ends: {formatDate(c.endDate)}
                  </span>
                  <span className="font-semibold text-blue-600 group-hover:translate-x-0.5 transition-transform flex items-center gap-0.5">
                    View Details →
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
