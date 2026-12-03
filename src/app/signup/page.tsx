import { AuthCard } from "@/components/auth/auth-card";
import { mockAuthEnabled } from "@/lib/auth/mode";
import { emailSchema, safeNext } from "@/lib/auth/validation";

export default async function Page(props: PageProps<"/signup">) {
  const params = await props.searchParams;
  const next = safeNext(typeof params.next === "string" ? params.next : undefined);
  const error = typeof params.error === "string" ? params.error : undefined;
  const email =
    typeof params.email === "string" && emailSchema.safeParse(params.email).success
      ? params.email
      : undefined;
  return (
    <AuthCard mode="signup" next={next} error={error} devMode={mockAuthEnabled} email={email} />
  );
}
