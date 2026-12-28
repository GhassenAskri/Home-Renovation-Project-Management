import { revalidatePath } from "next/cache";
import { z } from "zod";
import { UserError } from "@/server/errors";

export type ActionResult =
  | { ok: true; id?: number }
  | {
      ok: false;
      message: string;
      fieldErrors?: Record<string, string[] | undefined>;
      /** Set when saving again with `confirmDuplicate` would go through. */
      duplicate?: boolean;
    };

export const idSchema = z.int().positive();

export const invalid = (error: z.ZodError): ActionResult => ({
  ok: false,
  message: "Vérifiez les champs signalés.",
  fieldErrors: z.flattenError(error).fieldErrors,
});

/** Runs a change, refreshes every page, and turns failures into a message the form can show. */
export async function run(change: () => ActionResult | Promise<ActionResult>): Promise<ActionResult> {
  try {
    const result = await change();
    if (result.ok) revalidatePath("/", "layout");
    return result;
  } catch (error) {
    if (error instanceof UserError) return { ok: false, message: error.message };
    console.error(error);
    return { ok: false, message: "L’enregistrement a échoué. Réessayez." };
  }
}
