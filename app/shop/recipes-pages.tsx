import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "./components";
import { productById } from "./data";
import styles from "./shop.module.css";
import { recipes, type Recipe } from "../lib/recipes";

const productPairs: Record<string, string[]> = {
  "coconut-chilli-chutney": ["grated-coconut", "garlic-chutney-powder"],
  "mangalorean-chicken-ghee-roast": ["byadagi-chilli-powder", "roasted-coriander-powder"],
  "amma-style-sambar": ["roasted-coriander-powder", "byadagi-chilli-powder"],
};

export function RecipeStoriesPage() {
  return (
    <div className={styles.storiesPage}>
      <div className={styles.contentWidth}>
        <div className={styles.storiesIntro}>
          <span className={styles.eyebrow}>From Amma’s kitchen</span>
          <h1>Recipes with a little story in every spoonful.</h1>
          <p>Simple, generous dishes shaped by home kitchens and made to be shared.</p>
        </div>
        <div className={styles.storiesGrid}>
          {recipes.map((recipe) => (
            <article className={styles.storyCard} key={recipe.id}>
              <Link className={styles.storyImage} href={`/recipes/${recipe.slug}`}>
                <Image src={recipe.image} alt={recipe.imageAlt} fill sizes="(max-width: 700px) 100vw, 33vw" />
              </Link>
              <div>
                <span className={styles.eyebrow}>{recipe.category} · {recipe.prepTime + recipe.cookTime} min</span>
                <h2><Link href={`/recipes/${recipe.slug}`}>{recipe.title}</Link></h2>
                <p>{recipe.description}</p>
                <Link className={styles.textLink} href={`/recipes/${recipe.slug}`}>
                  Read the recipe <span aria-hidden="true">→</span>
                </Link>
              </div>
            </article>
          ))}
        </div>
        <section className={styles.storiesFooter}>
          <div className={styles.storiesFooterBg}>
            <Image src="/recipes/food-4.jpg" alt="" fill sizes="100vw" />
            <div className={styles.storiesFooterOverlay} />
          </div>
          <div className={styles.storiesFooterContent}>
            <span className={styles.eyebrow}>The pantry behind the plate</span>
            <h2>Good meals begin with good basics.</h2>
            <p>Find the flavours that make these home recipes easy to bring back to your table.</p>
            <div className={styles.storiesFooterActions}>
              <Link className={styles.buttonPrimary} href="/shop/all">
                Shop the pantry <span aria-hidden="true">→</span>
              </Link>
              <Link className={styles.buttonText} href="/collections/spice-powders">
                Browse spice powders
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

export function RecipeArticlePage({ recipe }: { recipe: Recipe }) {
  const related = (productPairs[recipe.slug] ?? ["byadagi-chilli-powder", "grated-coconut"]).map(productById).filter((product) => product !== undefined);
  return (
    <article className={styles.recipeArticle}>
      <div className={styles.contentWidth}>
        <nav className={styles.breadcrumbs} aria-label="Breadcrumb">
          <Link href="/shop/all">Shop</Link>
          {/* <span className={styles.breadcrumbPart}><span aria-hidden="true">/</span><Link href="/recipes">Recipes & stories</Link></span> */}
          <span className={styles.breadcrumbPart}><span aria-hidden="true">/</span><span aria-current="page">{recipe.title}</span></span>
        </nav>
        <header className={styles.recipeHero}>
          <div>
            <span className={styles.eyebrow}>{recipe.category} · {recipe.difficulty}</span>
            <h1>{recipe.title}</h1>
            <p>{recipe.description}</p>
            <div className={styles.recipeMeta}>
              <span>Prep <strong>{recipe.prepTime} min</strong></span>
              <span>Cook <strong>{recipe.cookTime} min</strong></span>
              <span>Serves <strong>{recipe.servings}</strong></span>
            </div>
          </div>
          <div className={styles.recipeHeroImage}>
            <Image src={recipe.image} alt={recipe.imageAlt} fill priority sizes="(max-width: 800px) 100vw, 50vw" />
          </div>
        </header>
        <div className={styles.recipeBody}>
          <aside className={styles.recipeIngredients}>
            <span className={styles.eyebrow}>Gather around</span>
            <h2>What you’ll need</h2>
            <ul>
              {recipe.ingredients.map((ingredient) => (
                <li key={ingredient.id}>
                  <span>{ingredient.name}</span>
                  <strong>{ingredient.amount} {ingredient.unit}</strong>
                </li>
              ))}
            </ul>
            <p>{recipe.servingSuggestions}</p>
          </aside>
          <section className={styles.recipeSteps}>
            <span className={styles.eyebrow}>Method</span>
            <h2>How to make it</h2>
            <ol>
              {recipe.instructions.map((step, index) => (
                <li key={step}>
                  <span>0{index + 1}</span>
                  <p>{step}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <section className={styles.recipeProducts}>
          <div>
            <span className={styles.eyebrow}>A little help from Amma’s pantry</span>
            <h2>Good with this recipe</h2>
          </div>
          <div className={styles.productGrid}>
            {related.map((product) => (
              <ProductCard key={product.id} product={product} compact />
            ))}
          </div>
        </section>
        <div className={styles.recipeBack}>
          <Link className={styles.buttonOutline} href="/recipes">← All recipes</Link>
          <Link className={styles.buttonPrimary} href="/shop/all">Shop the pantry <span aria-hidden="true">→</span></Link>
        </div>
      </div>
    </article>
  );
}
