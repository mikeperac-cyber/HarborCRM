import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
        404
      </p>
      <h1 className="mt-2 text-2xl font-semibold text-slate-900">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        The page or client portal link you are looking for doesn&apos;t exist or
        may have been revoked.
      </p>
      <Button className="mt-6" asChild>
        <Link href="/">Return to Harbor</Link>
      </Button>
    </div>
  );
}
