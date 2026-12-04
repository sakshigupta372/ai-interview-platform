import { SignUp } from "@clerk/nextjs";

export const metadata = { title: "Create account" };

export default function SignUpPage() {
  return (
    <main className="nx-auth">
      <SignUp fallbackRedirectUrl="/interview" signInUrl="/sign-in" />
    </main>
  );
}
