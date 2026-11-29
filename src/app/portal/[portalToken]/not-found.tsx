import { ShieldAlert } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function PortalNotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md text-center">
        <CardHeader>
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-700">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <CardTitle className="text-lg">Portal link invalid or revoked</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            This client portal link doesn&apos;t exist or has been revoked.
            Please ask your project lead for an updated magic link.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
