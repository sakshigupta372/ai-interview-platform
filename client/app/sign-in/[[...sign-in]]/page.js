import { SignIn } from "@clerk/nextjs";
import { Logo } from "@/components/AppShell";
import "@/app/landing.css";

export const metadata = { title: "Log in" };

export default function SignInPage() {
  return (
    <main className="ui ui-auth">
      <Logo />
      <SignIn fallbackRedirectUrl="/interview" signUpUrl="/sign-up" />
    </main>
  );
}
