import Link from "next/link";
import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-6 text-center space-y-4 bg-background">
      <div className="h-12 w-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
        <FileQuestion className="h-6 w-6 text-primary" />
      </div>
      <div className="space-y-1 max-w-md">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Error 404
        </p>
        <h1 className="text-xl font-semibold text-foreground">Page not found</h1>
        <p className="text-sm text-muted-foreground">
          The page you are looking for does not exist or may have been moved.
        </p>
      </div>
      <Button asChild size="sm">
        <Link href="/">Back to home</Link>
      </Button>
    </div>
  );
}
