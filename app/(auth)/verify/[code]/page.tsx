import { redirect } from "next/navigation";
import Link from "next/link";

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
import { VerifyForm } from "./verify-form";

export const metadata = { title: "Verify · UniConnect Maseno" };

type Params = Promise<{ code: string }>;

export default async function VerifyPage({ params }: { params: Params }) {
  const { code } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/sign-in?next=/verify/${encodeURIComponent(code)}`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile || (profile.role !== "rep" && profile.role !== "platform_admin")) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Not authorized</CardTitle>
          <CardDescription>
            Only class reps and platform admins can verify accounts.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-muted-foreground text-sm">
          If you&apos;re a student trying to get verified, show your code to
          your class rep instead.
        </CardContent>
        <CardFooter className="border-t bg-transparent p-4">
          <Button
            render={<Link href="/dashboard" />}
            variant="outline"
            className="w-full"
          >
            Back to dashboard
          </Button>
        </CardFooter>
      </Card>
    );
  }

  if (!/^\d{6}$/.test(code)) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Invalid code format</CardTitle>
          <CardDescription>
            Verification codes are exactly 6 digits.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  return <VerifyForm code={code} />;
}
