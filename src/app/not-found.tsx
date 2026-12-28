import Link from "next/link";
import { buttonClass } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="space-y-4 py-16">
      <h1 className="text-2xl font-semibold">Page introuvable</h1>
      <p className="text-muted">L’élément a peut-être été supprimé.</p>
      <Link href="/" className={buttonClass()}>Aller au tableau de bord</Link>
    </div>
  );
}
