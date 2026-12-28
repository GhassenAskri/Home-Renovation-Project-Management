"use client";

import { Button } from "@/components/ui";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="space-y-4 py-16">
      <h1 className="text-2xl font-semibold">La page n’a pas pu s’afficher</h1>
      <p className="text-muted">Vos données sont intactes. Réessayez dans un instant.</p>
      <Button onClick={reset}>Réessayer</Button>
    </div>
  );
}
