import type { Metadata } from "next";
import SetPasswordForm from "@/components/SetPasswordForm";

export const metadata: Metadata = {
  title: "Choose a password",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function SetPasswordPage() {
  return <SetPasswordForm />;
}
