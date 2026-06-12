import { type ReactNode, useEffect, useState } from 'react';
import { Logo } from '@/shared/components/ui';

const imageModules = import.meta.glob<{ default: string }>(
  '../../../assets/image/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}',
  { eager: true },
);

const IMAGES = Object.values(imageModules).map((mod) => mod.default);

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  const [currentIdx, setCurrentIdx] = useState(0);

  useEffect(() => {
    if (IMAGES.length === 0) return;
    const timer = setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % IMAGES.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="grid min-h-screen lg:h-screen w-full bg-background lg:grid-cols-2 lg:overflow-hidden">
      {/* Form side with glassmorphism style card */}
      <div className="flex flex-col px-6 py-8 sm:px-10 overflow-y-auto justify-center items-center bg-radial from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-950">
        <div className="w-full max-w-md">
          {/* Logo or App Header */}
          <div className="mb-8 flex justify-center lg:justify-start">
            <Logo className="h-14 w-auto" />
          </div>

          {/* Glassmorphism Card */}
          <div className="rounded-2xl border border-white/60 bg-white/40 p-6 sm:p-8 shadow-xl backdrop-blur-xl dark:border-white/10 dark:bg-slate-900/40">
            {title && (
              <div className="mb-6">
                <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                  {title}
                </h1>
                {subtitle && (
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
                )}
              </div>
            )}
            {children}
          </div>
        </div>
      </div>

      {/* Illustration side */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-blue-700 via-blue-600 to-cyan-500 lg:block">
        <div
          className="absolute inset-0 opacity-40"
          style={{
            backgroundImage:
              'radial-gradient(circle at 10% 20%, oklch(1 0 0 / 0.3) 0, transparent 40%), radial-gradient(circle at 90% 80%, oklch(0.7 0.2 200 / 0.4) 0, transparent 40%)',
          }}
        />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          {/* Top subtle text */}
          <div className="text-xs font-semibold uppercase tracking-wider text-white/70">
            Internal Giving Platform
          </div>

          {/* Core impact message */}
          <div className="space-y-6">
            <div>
              <h2 className="font-display text-4xl font-bold leading-tight">
                Together, we give back —<br />
                transparently, generously.
              </h2>
              <p className="mt-4 max-w-md text-white/85 text-sm leading-relaxed">
                Discover campaigns, donate money or goods, volunteer your time, and follow the real
                impact you create with your colleagues.
              </p>
            </div>

            {/* Slide show images */}
            {IMAGES.length > 0 && (
              <div className="relative h-[360px] w-full overflow-hidden rounded-2xl border border-white/20 shadow-2xl">
                {IMAGES.map((img, idx) => (
                  <img
                    key={img}
                    src={img}
                    alt={`Slide ${idx + 1}`}
                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
                      idx === currentIdx ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Footer metrics / text */}
          <div className="text-xs text-white/60">
            &copy; {new Date().getFullYear()} mgm technology partners. All rights reserved.
          </div>
        </div>
      </div>
    </div>
  );
}
