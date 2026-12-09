import Link from "next/link";
import { Icon } from "@/components/Icon";
import { RecipeGrid } from "@/components/RecipeBox";
import { RecipeBoxSketch } from "@/components/Sketches";
import { recipeBox } from "@/lib/recipes";
import { EmptyState } from "@/components/EmptyState";
import { getSite } from "@/lib/site";

export const dynamic = "force-dynamic";

/** The recipe box. Not in the nav: the way in is the card on the home page. */
export default async function RecipesPage() {
  const [recipes, site] = await Promise.all([recipeBox(), getSite()]);
  return (
    <div className="rb">
      <Link href="/" className="rb-back desktop-only">&larr; Home</Link>
      <div className="rb-head">
        <RecipeBoxSketch height={120} />
        <div className="rb-head-text">
          <h1>Recipes</h1>
          <p>The dishes we grew up on, in the words they were written in.</p>
        </div>
        <Link href="/recipes/new" className="btn btn-primary rb-add"><Icon name="plus" size={16} stroke={2} />Add a recipe</Link>
      </div>
      {recipes.length > 0 ? <RecipeGrid recipes={recipes} /> : (
        <EmptyState icon="recipe" tone="sage" title="The recipe box is empty"
          actions={<Link href="/recipes/new" className="btn btn-primary">Add the first recipe</Link>}
          note={site.leader ? `Tip: say who it came from, like “${site.leader}’s tamales.”` : "Tip: say who it came from."}>
          Start with the dish everyone asks for. Type it in, paste it, or snap a photo of the handwritten card.
        </EmptyState>
      )}
    </div>
  );
}
