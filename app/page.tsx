import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="w-full max-w-sm space-y-6 text-center">
        <h1 className="font-heading text-2xl font-semibold sm:text-3xl">
          UniConnect Maseno
        </h1>
        <p className="text-muted-foreground text-sm">
          Verified class communities for Maseno University students. One app
          for class updates, study groups, and Q&amp;A — no more lost messages
          across WhatsApp groups.
        </p>
        <div className="flex flex-col gap-2">
          <Button render={<Link href="/sign-up" />}>Create an account</Button>
          <Button
            variant="outline"
            render={<Link href="/sign-in" />}
          >
            I already have an account
          </Button>
        </div>
      </div>
    </main>
  );
}
