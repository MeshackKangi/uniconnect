import Link from "next/link";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="bg-muted/30 flex min-h-dvh flex-col">
      <header className="px-4 py-4">
        <Link
          href="/"
          className="text-foreground text-sm font-medium tracking-tight"
        >
          UniConnect Maseno
        </Link>
      </header>
      <div className="flex flex-1 items-start justify-center px-4 py-6 sm:items-center">
        <div className="w-full max-w-sm">{children}</div>
      </div>
    </div>
  );
}
