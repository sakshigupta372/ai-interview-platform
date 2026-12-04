import { SignIn } from "@clerk/nextjs";

export const metadata = { title: "Sign in" };

export default function SignInPage() {
  return (
    <main className="nx-auth">
      <SignIn fallbackRedirectUrl="/interview" signUpUrl="/sign-up" />
    </main>
  );
}
