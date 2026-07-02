import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/shared/constants/routes';
import type { CategoryMix } from '../types';

export function CategoryMixChart({
  data,
  totalCampaigns,
}: {
  data: CategoryMix[];
  totalCampaigns?: number;
}) {
  const navigate = useNavigate();
  const [hoverInfo, setHoverInfo] = useState<{ item: CategoryMix; x: number; y: number } | null>(
    null,
  );

  const sumOfCounts = data.reduce((sum, d) => sum + d.count, 0);
  const displayTotal = totalCampaigns ?? sumOfCounts;

  if (sumOfCounts === 0) {
    return (
      <div className="flex flex-col h-full">
        <button
          type="button"
          onClick={() => navigate(ROUTES.ADMIN_CATEGORIES)}
          className="flex items-center gap-1.5 text-base font-bold text-gray-900 tracking-tight mb-4 hover:text-blue-600 transition-colors cursor-pointer group"
        >
          Category mix
          <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
        </button>
        <div className="flex-1 flex items-center justify-center text-sm text-gray-400">
          No category data available
        </div>
      </div>
    );
  }

  const radius = 64;
  const strokeWidth = 32;
  const circumference = 2 * Math.PI * radius;
  let currentOffset = 0;

  return (
    <div className="flex flex-col h-full">
      <button
        type="button"
        onClick={() => navigate(ROUTES.ADMIN_CATEGORIES)}
        className="flex items-center gap-1.5 text-base font-bold text-gray-900 tracking-tight mb-4 hover:text-blue-600 transition-colors cursor-pointer group"
      >
        Category mix
        <ArrowRight className="h-4 w-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
      </button>
      <div className="flex-1 flex flex-col items-center justify-center gap-5">
        {/* biome-ignore lint/a11y/noStaticElementInteractions: tooltip wrapper */}
        <div className="relative w-44 h-44 mx-auto" onMouseLeave={() => setHoverInfo(null)}>
          <svg
            viewBox="0 0 160 160"
            className="w-full h-full -rotate-90 animate-donut"
            aria-label="Category Mix"
          >
            <style>
              {`
                @keyframes scaleFadeIn {
                  0% { opacity: 0; transform: scale(0.5) rotate(-180deg); }
                  100% { opacity: 1; transform: scale(1) rotate(-90deg); }
                }
                .animate-donut {
                  animation: scaleFadeIn 1s cubic-bezier(0.25, 1, 0.5, 1) forwards;
                  transform-origin: center;
                }
                @keyframes fadeInDelayed {
                  0% { opacity: 0; transform: scale(0.8); }
                  50% { opacity: 0; transform: scale(0.8); }
                  100% { opacity: 1; transform: scale(1); }
                }
                .animate-fade-in-delayed {
                  animation: fadeInDelayed 1s cubic-bezier(0.25, 1, 0.5, 1) forwards;
                }
              `}
            </style>
            <title>Category Mix Chart</title>
            {data.map((item) => {
              const percentage = item.count / sumOfCounts;
              const segmentLength = percentage * circumference;
              const gap = segmentLength > 4 && data.length > 1 ? 4 : 0;
              const dashArray = `${Math.max(0, segmentLength - gap)} ${circumference}`;
              const dashOffset = -currentOffset;

              currentOffset += segmentLength;

              return (
                <g key={item.name}>
                  {/* biome-ignore lint/a11y/noStaticElementInteractions: tooltip element */}
                  <circle
                    cx="80"
                    cy="80"
                    r={radius}
                    fill="none"
                    stroke={item.color}
                    strokeWidth={strokeWidth}
                    strokeDasharray={dashArray}
                    strokeDashoffset={dashOffset}
                    className="transition-all duration-300 cursor-pointer hover:opacity-80"
                    onMouseMove={(e) => {
                      const svg = e.currentTarget.ownerSVGElement;
                      if (!svg) return;
                      const rect = svg.getBoundingClientRect();
                      setHoverInfo({
                        item,
                        x: e.clientX - rect.left,
                        y: e.clientY - rect.top,
                      });
                    }}
                  />
                </g>
              );
            })}
          </svg>
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none animate-fade-in-delayed">
            <span className="text-xl font-extrabold text-gray-800">{displayTotal}</span>
          </div>

          {hoverInfo && (
            <div
              className="absolute pointer-events-none z-20 bg-white rounded-lg shadow-[0_4px_20px_rgba(0,0,0,0.08)] border border-gray-100 px-3 py-2 text-left whitespace-nowrap"
              style={{
                left: hoverInfo.x,
                top: hoverInfo.y - 10,
                transform: 'translate(-50%, -100%)',
              }}
            >
              <p className="text-[12px] font-medium text-gray-800">
                {hoverInfo.item.name} : {hoverInfo.item.count}
              </p>
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1.5">
          {data.map((item) => (
            <div key={item.name} className="flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full shrink-0"
                style={{ backgroundColor: item.color }}
              />
              <span className="text-[11px] font-semibold text-gray-500">{item.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
