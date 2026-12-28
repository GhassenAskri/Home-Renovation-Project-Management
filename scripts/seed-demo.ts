/** Fills an empty database with made-up data: `npm run demo:seed`, then `npm run demo`. */
import { getDb, dataDir } from "@/db/client";
import type { ExpenseCategory, InterventionStatus } from "@/lib/constants";
import { addDays, todayLocal } from "@/lib/dates";
import { contractorSchema, expenseSchema, interventionSchema } from "@/lib/validation";
import { listContractors, saveContractor } from "@/server/contractors";
import { checkFiles, storeFiles } from "@/server/documents";
import { getExpenseTotals, saveExpense } from "@/server/expenses";
import { saveIntervention } from "@/server/interventions";
import { saveProject } from "@/server/project";

const db = getDb();
if (listContractors(db).length > 0 || getExpenseTotals(db).count > 0) {
  console.error(`${dataDir()} contient déjà des données : rien n’a été ajouté.`);
  process.exit(1);
}

// Offsets count from the Monday of this week, so that work falls on working days.
const weekday = (new Date(`${todayLocal()}T00:00:00Z`).getUTCDay() + 6) % 7;
const day = (offset: number) => addDays(todayLocal(), offset - weekday);
const contractor = (name: string, trade: string, phone: string, email: string) =>
  String(saveContractor(db, contractorSchema.parse({ name, trade, phone, email })));
const visit = (
  title: string, contractorId: string, from: number, to: number,
  status: InterventionStatus, estimated: string, hours = ["08:00", "17:00"],
) =>
  String(
    saveIntervention(
      db,
      interventionSchema.parse({
        title, contractorId, status, estimatedCostCents: estimated,
        startsAt: `${day(from)}T${hours[0]}`, endsAt: `${day(to)}T${hours[1]}`,
      }),
    ),
  );

saveProject(db, { name: "Maison (démo)", initialBudgetCents: 60_000_00 });

const mason = contractor("Maçonnerie Exemple", "Maçonnerie", "01 99 00 10 01", "macon@example.com");
const plumber = contractor("Plomberie Exemple", "Plomberie", "01 99 00 10 02", "plombier@example.com");
const electrician = contractor("Élec Exemple", "Électricité", "01 99 00 10 03", "elec@example.com");
const roofer = contractor("Toitures Exemple", "Toiture", "01 99 00 10 04", "toiture@example.com");
const shop = contractor("Matériaux Exemple", "Fournisseur de matériaux", "01 99 00 10 05", "contact@example.com");

const wall = visit("Ouverture du mur porteur", mason, -98, -94, "completed", "8500");
const roof = visit("Réfection de la toiture", roofer, -63, -53, "completed", "14000");
const pipes = visit("Réseau d’eau de la salle de bain", plumber, 0, 3, "in_progress", "4800");
visit("Tableau électrique", electrician, 7, 8, "planned", "3200");
visit("Pose de la douche", plumber, 15, 15, "planned", "1500", ["09:00", "12:30"]);
visit("Enduits du salon", mason, 21, 24, "planned", "2600");
visit("Visite de contrôle", electrician, 10, 10, "cancelled", "150", ["14:00", "15:00"]);

const pdf = new File(
  ["%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF"],
  "facture-demo.pdf",
);

type Row = [title: string, amount: string, offset: number, category: ExpenseCategory, contractorId: string, extra?: Record<string, string>, withFile?: boolean];
const rows: Row[] = [
  ["Étude de structure", "980", -128, "masonry", mason, { paymentMethod: "transfer" }],
  ["Ouverture du mur, acompte", "3400", -100, "masonry", mason, { interventionId: wall, paymentMethod: "transfer" }, true],
  ["Ouverture du mur, solde", "5350,40", -88, "masonry", mason, { interventionId: wall, paymentMethod: "transfer" }, true],
  ["Isolant et plaques de plâtre", "1264,75", -80, "materials", shop, { paymentMethod: "card" }],
  ["Toiture, facture finale", "13720", -50, "roofing", roofer, { interventionId: roof, status: "partial", paid: "10000", paymentMethod: "transfer" }, true],
  ["Carrelage de la salle de bain", "842,30", -31, "materials", shop, { paymentMethod: "card" }, true],
  ["Meuble vasque", "459,90", -18, "furniture", "", { paymentMethod: "card" }],
  ["Salle de bain, acompte", "1900", -9, "plumbing", plumber, { interventionId: pipes, paymentMethod: "check" }],
  ["Câbles et gaines", "318,65", -5, "electricity", shop, { paymentMethod: "card" }],
  ["Location de benne", "290", -1, "other", "", { status: "unpaid" }],
];
for (const [title, amount, offset, category, contractorId, extra, withFile] of rows) {
  const input = expenseSchema.parse({ title, amount, date: day(offset), category, contractorId, status: "paid", ...extra });
  saveExpense(db, input, undefined, withFile ? await storeFiles(await checkFiles([pdf])) : []);
}
console.log(`Données de démonstration créées dans ${dataDir()}.`);
