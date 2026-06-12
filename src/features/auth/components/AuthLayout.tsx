import { type ReactNode, useEffect, useState } from 'react';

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
    const timer = setInterval(() => {
      setCurrentIdx((prev) => (prev + 1) % IMAGES.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="grid min-h-screen lg:h-screen w-full bg-background lg:grid-cols-2 lg:overflow-hidden">
      {/* Form side */}
      <div className="flex flex-col px-6 py-4 sm:px-10 overflow-hidden">
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-4">
          {title && <h1 className="font-display text-3xl font-bold tracking-tight">{title}</h1>}
          {subtitle && <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>

      {/* Illustration side */}
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-primary via-[oklch(0.5_0.22_265)] to-[oklch(0.42_0.18_270)] lg:block">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              'radial-gradient(circle at 20% 30%, oklch(1 0 0 / 0.25) 0, transparent 40%), radial-gradient(circle at 80% 70%, oklch(0.78 0.16 70 / 0.35) 0, transparent 45%)',
          }}
        />
        <div className="relative flex h-full flex-col justify-center gap-6 p-8 text-white">
          <div>
            <h2 className="font-display text-4xl font-bold leading-tight">
              Together, we give back —<br />
              transparently, generously.
            </h2>
            <p className="mt-4 max-w-md text-white/85 text-sm">
              Discover campaigns, donate money or goods, volunteer your time, and follow the real
              impact you create with your colleagues.
            </p>
          </div>

          {/* Slide show images */}
          <div className="relative h-[380px] w-full overflow-hidden rounded-2xl border border-white/15 shadow-xl">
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
        </div>
      </div>
    </div>
  );
}
