import { SignUp } from "@clerk/nextjs";
import { Logo } from "@/components/AppShell";

export const metadata = { title: "Create account" };

export default function SignUpPage() {
  return (
    <main className="ui ui-auth">
      <Logo />
      <SignUp fallbackRedirectUrl="/interview" signInUrl="/sign-in" />
    </main>
  );
}
