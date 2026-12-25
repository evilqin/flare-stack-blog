import { createFileRoute } from "@tanstack/react-router";
import { PrankVerification } from "@/components/common/prank-verification";

export const Route = createFileRoute("/_public/verify")({
  component: VerifyPage,
  head: () => ({
    meta: [
      {
        title: "Just a moment...",
      },
      {
        name: "robots",
        content: "noindex,nofollow",
      },
    ],
  }),
});

function VerifyPage() {
  return <PrankVerification />;
}
