"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Copy, Check } from "lucide-react";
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
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { signUpSchema, type SignUpInput } from "@/lib/auth/schemas";
import { signUpAction } from "./actions";

type SuccessState = {
  code: string;
  regNumber: string;
  expiresAt: string;
};

export function SignUpForm() {
  const [pending, startTransition] = useTransition();
  const [success, setSuccess] = useState<SuccessState | null>(null);

  const form = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      fullName: "",
      regNumber: "",
      phone: "",
      password: "",
      confirmPassword: "",
    },
  });

  function onSubmit(values: SignUpInput) {
    startTransition(async () => {
      const result = await signUpAction(values);
      if (!result.ok) {
        toast.error(result.error);
        form.setError("root", { message: result.error });
        return;
      }
      toast.success("Account created");
      setSuccess({
        code: result.code,
        regNumber: result.regNumber,
        expiresAt: result.expiresAt,
      });
    });
  }

  if (success) return <SuccessCard data={success} />;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Create your account</CardTitle>
        <CardDescription>
          Use the registration number on your admission letter.
        </CardDescription>
      </CardHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <CardContent className="space-y-4">
            <FormField
              control={form.control}
              name="fullName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Full name</FormLabel>
                  <FormControl>
                    <Input
                      autoComplete="name"
                      placeholder="Jane Mwangi"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="regNumber"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Registration number</FormLabel>
                  <FormControl>
                    <Input
                      autoCapitalize="characters"
                      autoCorrect="off"
                      spellCheck={false}
                      inputMode="text"
                      placeholder="CCS/000545/022"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Phone number (optional)</FormLabel>
                  <FormControl>
                    <Input
                      type="tel"
                      autoComplete="tel"
                      placeholder="07XX XXX XXX"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Password</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>At least 8 characters.</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirm password</FormLabel>
                  <FormControl>
                    <Input
                      type="password"
                      autoComplete="new-password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {form.formState.errors.root ? (
              <p
                role="alert"
                className="text-destructive text-sm"
              >
                {form.formState.errors.root.message}
              </p>
            ) : null}
          </CardContent>

          <CardFooter className="flex-col gap-3 border-t bg-transparent p-4">
            <Button
              type="submit"
              size="lg"
              className="w-full"
              disabled={pending}
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : null}
              {pending ? "Creating account..." : "Create account"}
            </Button>
            <p className="text-muted-foreground text-center text-sm">
              Already registered?{" "}
              <Link href="/sign-in" className="underline-offset-4 hover:underline">
                Sign in
              </Link>
            </p>
          </CardFooter>
        </form>
      </Form>
    </Card>
  );
}

function SuccessCard({ data }: { data: SuccessState }) {
  const [copied, setCopied] = useState(false);

  async function copyCode() {
    await navigator.clipboard.writeText(data.code);
    setCopied(true);
    toast.success("Code copied");
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Account created — one more step</CardTitle>
        <CardDescription>
          Show this code to your class rep or a platform admin within 24 hours
          to verify your account. Until verified, you can browse but not post.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div
          aria-label="Verification code"
          className="bg-muted/50 flex items-center justify-between rounded-lg border p-4"
        >
          <span
            className="font-mono text-3xl tracking-[0.5em] tabular-nums"
            data-testid="verification-code"
          >
            {data.code}
          </span>
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Copy code"
            onClick={copyCode}
          >
            {copied ? (
              <Check className="size-4" />
            ) : (
              <Copy className="size-4" />
            )}
          </Button>
        </div>
        <dl className="text-muted-foreground space-y-1 text-sm">
          <div className="flex justify-between gap-2">
            <dt>Registration</dt>
            <dd className="font-mono text-foreground">{data.regNumber}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt>Expires</dt>
            <dd className="text-foreground">
              {new Date(data.expiresAt).toLocaleString()}
            </dd>
          </div>
        </dl>
        <p className="text-muted-foreground text-xs">
          This code is shown only once. If you lose it, ask your class rep to
          re-issue it. (Email/SMS delivery will replace this flow once we
          have official Maseno email integration.)
        </p>
      </CardContent>
      <CardFooter className="border-t bg-transparent p-4">
        <Button
          render={<Link href="/dashboard" />}
          size="lg"
          className="w-full"
        >
          Continue to dashboard
        </Button>
      </CardFooter>
    </Card>
  );
}
