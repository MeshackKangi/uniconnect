import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/app/(auth)/sign-in/actions";

export const metadata = { title: "Dashboard · UniConnect Maseno" };

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/sign-in?next=/dashboard");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, reg_number, role, is_verified")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <main className="bg-muted/30 min-h-dvh px-4 py-6">
      <div className="mx-auto w-full max-w-md space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Welcome{profile ? `, ${profile.full_name}` : ""}</CardTitle>
            <CardDescription>
              {profile
                ? `${profile.reg_number} · ${profile.role}`
                : "Profile not found."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p>
              Verification status:{" "}
              <span
                data-testid="verification-status"
                className={
                  profile?.is_verified
                    ? "text-primary font-medium"
                    : "text-muted-foreground"
                }
              >
                {profile?.is_verified ? "Verified" : "Pending verification"}
              </span>
            </p>
            <p className="text-muted-foreground">
              Until verified, you can browse but not post. Show your 6-digit
              code to your class rep to get verified.
            </p>
          </CardContent>
          <CardFooter className="border-t bg-transparent p-4">
            <form action={signOutAction} className="w-full">
              <Button type="submit" variant="outline" className="w-full">
                Sign out
              </Button>
            </form>
          </CardFooter>
        </Card>
      </div>
    </main>
  );
}
