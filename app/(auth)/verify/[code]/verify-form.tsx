"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { verifyCodeAction, type VerifyResult } from "./actions";

export function VerifyForm({ code }: { code: string }) {
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<VerifyResult | null>(null);

  function onConfirm() {
    startTransition(async () => {
      const r = await verifyCodeAction(code);
      setResult(r);
      if (r.ok) {
        toast.success(`Verified ${r.fullName}`);
      } else {
        toast.error(r.error);
      }
    });
  }

  if (result?.ok) {
    return (
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <ShieldCheck className="text-primary size-5" />
            <CardTitle>Verified</CardTitle>
          </div>
          <CardDescription>
            {result.fullName} ({result.regNumber}) is now a verified member.
          </CardDescription>
        </CardHeader>
        <CardFooter className="border-t bg-transparent p-4">
          <Button render={<Link href="/dashboard" />} className="w-full">
            Done
          </Button>
        </CardFooter>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Verify a student</CardTitle>
        <CardDescription>
          You&apos;re about to verify the student who presented this code.
          Confirm only after seeing it on their device.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="bg-muted/50 rounded-lg border p-4">
          <p className="text-muted-foreground text-xs">Code</p>
          <p className="font-mono text-3xl tracking-[0.5em] tabular-nums">
            {code}
          </p>
        </div>
        {result && !result.ok ? (
          <p role="alert" className="text-destructive mt-3 text-sm">
            {result.error}
          </p>
        ) : null}
      </CardContent>
      <CardFooter className="flex-col gap-2 border-t bg-transparent p-4">
        <Button
          size="lg"
          className="w-full"
          disabled={pending}
          onClick={onConfirm}
        >
          {pending ? <Loader2 className="size-4 animate-spin" /> : null}
          {pending ? "Verifying..." : "Confirm verification"}
        </Button>
        <Button
          variant="outline"
          size="lg"
          className="w-full"
          render={<Link href="/dashboard" />}
        >
          Cancel
        </Button>
      </CardFooter>
    </Card>
  );
}
