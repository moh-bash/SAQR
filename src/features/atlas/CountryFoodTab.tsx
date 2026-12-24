import {useEffect, useMemo, useState} from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  ChefHat,
  Search,
  UtensilsCrossed,
  Youtube,
} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {
  useCountryMealsQuery,
  useCountryWikiDishesQuery,
  useMealDetailQuery,
} from '@/hooks/useAtlasData';
import type {CountryProfile} from '@/types/atlas';

interface CountryFoodTabProps {
  country: CountryProfile;
  language: 'en' | 'ar';
}

export function CountryFoodTab({country, language}: CountryFoodTabProps) {
  const isRtl = language === 'ar';
  const [selectedMealId, setSelectedMealId] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [checkedIngredients, setCheckedIngredients] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setSelectedMealId(null);
    setFilter('');
    setCheckedIngredients({});
  }, [country.cca2]);

  useEffect(() => {
    setCheckedIngredients({});
  }, [selectedMealId]);

  const mealsQuery = useCountryMealsQuery(country);
  const wikiQuery = useCountryWikiDishesQuery(country, language);
  const detailQuery = useMealDetailQuery(selectedMealId);

  const wikiDishes = wikiQuery.data ?? [];
  const mealDbDishes = mealsQuery.data?.meals ?? [];
  const totalCount = wikiDishes.length + mealDbDishes.length;

  const filteredMeals = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return mealDbDishes;
    return mealDbDishes.filter((m) => m.name.toLowerCase().includes(q));
  }, [mealDbDishes, filter]);

  const filteredWikiDishes = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return wikiDishes;
    return wikiDishes.filter(
      (d) => d.title.toLowerCase().includes(q) || d.description.toLowerCase().includes(q),
    );
  }, [wikiDishes, filter]);

  const toggleIngredient = (key: string) => {
    setCheckedIngredients((prev) => ({...prev, [key]: !prev[key]}));
  };

  if (selectedMealId) {
    const meal = detailQuery.data;
    const BackIcon = isRtl ? ArrowRight : ArrowLeft;
    return (
      <div className="space-y-3.5">
        <button
          type="button"
          onClick={() => setSelectedMealId(null)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border/80 bg-card/60 px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
        >
          <BackIcon className="h-3.5 w-3.5" aria-hidden="true" />
          {isRtl ? 'العودة إلى قائمة الأطباق' : 'Back to dishes'}
        </button>

        {detailQuery.isLoading && (
          <div className="space-y-3">
            <div className="h-44 w-full animate-pulse rounded-xl bg-muted" />
            <div className="h-5 w-2/3 animate-pulse rounded bg-muted" />
            <div className="h-24 w-full animate-pulse rounded-xl bg-muted" />
          </div>
        )}

        {detailQuery.isError && (
          <p className="py-8 text-center text-xs text-rose-500 dark:text-rose-400">
            {isRtl ? 'تعذر تحميل تفاصيل الوصفة حالياً.' : 'Could not load recipe details right now.'}
          </p>
        )}

        {meal && (
          <div className="space-y-4">
            {meal.thumbnail && (
              <div className="relative overflow-hidden rounded-xl border border-border/80 bg-muted">
                <img
                  src={meal.thumbnail}
                  alt={meal.name}
                  referrerPolicy="no-referrer"
                  className="h-48 w-full object-cover"
                />
              </div>
            )}

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-muted-foreground">
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                  <ChefHat className="h-3.5 w-3.5" aria-hidden="true" />
                  {meal.area}
                </span>
                {meal.category && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{meal.category}</span>
                  </>
                )}
              </div>
              <h3 className="font-display text-base font-semibold leading-snug text-foreground">
                {meal.name}
              </h3>
            </div>

            {meal.ingredients.length > 0 && (
              <section className="rounded-xl border border-border/80 bg-card/65 p-3.5">
                <div className="mb-2.5 flex items-center justify-between">
                  <h4 className="text-xs font-semibold text-foreground">
                    {isRtl ? 'المكونات والمقادير' : 'Ingredients'}
                  </h4>
                  <span className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
                    {meal.ingredients.length}
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {meal.ingredients.map((ing, idx) => {
                    const key = `${ing.name}-${idx}`;
                    const done = Boolean(checkedIngredients[key]);
                    return (
                      <li key={key}>
                        <button
                          type="button"
                          onClick={() => toggleIngredient(key)}
                          className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-start text-xs transition-colors hover:bg-accent/60 ${
                            done ? 'text-muted-foreground line-through' : 'text-foreground'
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                done
                                  ? 'border-emerald-500 bg-emerald-500 text-white'
                                  : 'border-border bg-background/60'
                              }`}
                            >
                              {done && <Check className="h-2.5 w-2.5" aria-hidden="true" />}
                            </span>
                            <span className="truncate font-medium">{ing.name}</span>
                          </span>
                          {ing.measure && (
                            <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                              {ing.measure}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {meal.instructions && (
              <section className="rounded-xl border border-border/80 bg-card/65 p-3.5">
                <h4 className="mb-2 text-xs font-semibold text-foreground">
                  {isRtl ? 'طريقة التحضير' : 'Instructions'}
                </h4>
                <p className="whitespace-pre-line text-xs leading-relaxed text-muted-foreground" dir="ltr">
                  {meal.instructions}
                </p>
              </section>
            )}

            {(meal.youtubeUrl || meal.sourceUrl) && (
              <div className="flex gap-2">
                {meal.youtubeUrl && (
                  <Button asChild variant="outline" size="sm" className="h-8 flex-1 text-xs">
                    <a href={meal.youtubeUrl} target="_blank" rel="noreferrer">
                      <Youtube className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
                      {isRtl ? 'فيديو التحضير' : 'Watch Video'}
                    </a>
                  </Button>
                )}
                {meal.sourceUrl && (
                  <Button asChild variant="outline" size="sm" className="h-8 flex-1 text-xs">
                    <a href={meal.sourceUrl} target="_blank" rel="noreferrer">
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      {isRtl ? 'المصدر الأصلي' : 'Original Recipe'}
                    </a>
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  const anyLoading = wikiQuery.isLoading || mealsQuery.isLoading;
  const bothEmpty =
    !anyLoading && filteredWikiDishes.length === 0 && filteredMeals.length === 0;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
          <UtensilsCrossed className="h-4 w-4 text-amber-500 dark:text-amber-400" aria-hidden="true" />
          <span>{isRtl ? 'المطبخ والأطباق التقليدية' : 'Traditional Cuisine'}</span>
        </div>
        <span className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
          {anyLoading && totalCount === 0 ? '…' : `${totalCount} ${isRtl ? 'طبق' : 'dishes'}`}
        </span>
      </div>

      {/* Unified Filter Input */}
      {totalCount > 4 && (
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground start-2.5"
            aria-hidden="true"
          />
          <input
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder={isRtl ? 'ابحث في جميع الأطباق والوصفات…' : 'Filter all dishes & recipes…'}
            className="h-8 w-full rounded-lg border border-border bg-background/70 pe-3 ps-8 text-xs text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none"
          />
        </div>
      )}

      {/* Unified Single Scroll List — Section 1: Wikipedia Traditional Cuisine */}
      {(wikiQuery.isLoading || filteredWikiDishes.length > 0) && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-1.5">
            <h3 className="flex items-center gap-1.5 text-[11.5px] font-semibold text-foreground">
              <BookOpen className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
              <span>{isRtl ? 'المصدر: ويكيبيديا (أطباق محلية موثقة)' : 'Source: Wikipedia Traditional Dishes'}</span>
            </h3>
            <span dir="ltr" className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
              {wikiQuery.isLoading ? '…' : filteredWikiDishes.length}
            </span>
          </div>

          {wikiQuery.isLoading && (
            <div className="space-y-2.5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-3 rounded-xl border border-border/60 p-2.5">
                  <div className="h-16 w-20 shrink-0 animate-pulse rounded-lg bg-muted" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
                    <div className="h-3 w-full animate-pulse rounded bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {filteredWikiDishes.length > 0 && (
            <div className="space-y-2.5">
              {filteredWikiDishes.map((dish) => (
                <a
                  key={dish.id}
                  href={dish.articleUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="group flex items-start gap-3 overflow-hidden rounded-xl border border-border/80 bg-card/70 p-2.5 transition-all hover:border-amber-500/50 hover:shadow-md"
                >
                  {dish.thumbnailUrl ? (
                    <img
                      src={dish.thumbnailUrl}
                      alt={dish.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="h-16 w-20 shrink-0 rounded-lg border border-border/60 bg-muted object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-16 w-20 shrink-0 items-center justify-center rounded-lg border border-border/60 bg-muted/60 text-muted-foreground">
                      <UtensilsCrossed className="h-5 w-5 opacity-55" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-start justify-between gap-2">
                      <h4
                        dir={dish.lang === 'ar' ? 'rtl' : 'ltr'}
                        className="line-clamp-1 text-[12.5px] font-semibold text-foreground transition-colors group-hover:text-primary"
                      >
                        {dish.title}
                      </h4>
                      <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground rtl:-scale-x-100" aria-hidden="true" />
                    </div>
                    {dish.description && (
                      <p
                        dir={dish.lang === 'ar' ? 'rtl' : 'ltr'}
                        className="line-clamp-2 text-[11px] leading-relaxed text-muted-foreground"
                      >
                        {dish.description}
                      </p>
                    )}
                  </div>
                </a>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Unified Single Scroll List — Section 2: TheMealDB Recipes */}
      {(mealsQuery.isLoading || mealsQuery.isError || filteredMeals.length > 0) && (
        <section className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between gap-2 border-b border-border/70 pb-1.5">
            <h3 className="flex items-center gap-1.5 text-[11.5px] font-semibold text-foreground">
              <ChefHat className="h-3.5 w-3.5 text-sky-500" aria-hidden="true" />
              <span>{isRtl ? 'المصدر: TheMealDB (وصفات وطريقة تحضير)' : 'Source: TheMealDB Recipes'}</span>
            </h3>
            <span dir="ltr" className="font-mono text-[10.5px] text-muted-foreground tabular-nums">
              {mealsQuery.isLoading ? '…' : filteredMeals.length}
            </span>
          </div>

          {mealsQuery.data?.isFallback && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] leading-relaxed text-amber-800 dark:text-amber-200">
              {isRtl
                ? `لا يتوفر تصنيف مخصص لـ ${country.nameArabic} حالياً في TheMealDB — نعرض أطباق المطبخ الإقليمي الأقرب (${mealsQuery.data.areaUsed}).`
                : `No dedicated ${country.nameCommon} catalog in TheMealDB yet — showing the closest regional cuisine (${mealsQuery.data.areaUsed}).`}
            </p>
          )}

          {mealsQuery.isLoading && (
            <div className="grid grid-cols-2 gap-2.5">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="overflow-hidden rounded-xl border border-border/60">
                  <div className="h-28 w-full animate-pulse bg-muted" />
                  <div className="p-2.5">
                    <div className="h-3.5 w-3/4 animate-pulse rounded bg-muted" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {mealsQuery.isError && (
            <p className="py-4 text-center text-xs text-rose-500 dark:text-rose-400">
              {isRtl
                ? 'تعذر الوصول إلى قاعدة بيانات الأطباق (TheMealDB) حالياً.'
                : 'Could not reach TheMealDB right now.'}
            </p>
          )}

          {filteredMeals.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5">
              {filteredMeals.map((meal) => (
                <button
                  key={meal.id}
                  type="button"
                  onClick={() => setSelectedMealId(meal.id)}
                  className="group flex cursor-pointer flex-col overflow-hidden rounded-xl border border-border/80 bg-card/70 text-start transition-all hover:border-primary/50 hover:shadow-md"
                >
                  <div className="relative h-28 w-full overflow-hidden bg-muted">
                    {meal.thumbnail && (
                      <img
                        src={meal.thumbnail}
                        alt={meal.name}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <div className="p-2.5">
                    <p
                      dir="ltr"
                      className="line-clamp-2 text-[12px] font-semibold leading-snug text-foreground transition-colors group-hover:text-primary"
                    >
                      {meal.name}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {bothEmpty && (
        <p className="py-8 text-center text-xs text-muted-foreground">
          {filter.trim()
            ? isRtl
              ? 'لا توجد أطباق مطابقة للبحث.'
              : 'No dishes match your filter.'
            : isRtl
              ? 'لا تتوفر أطباق موثقة لهذه الدولة حالياً.'
              : 'No documented traditional dishes found for this country.'}
        </p>
      )}

      <p className="border-t border-border pt-2.5 text-[10.5px] leading-relaxed text-muted-foreground">
        {isRtl
          ? 'المصادر المدمجة في قائمة واحدة: Wikipedia Traditional Cuisine و TheMealDB. اضغط على أي وصفة من TheMealDB لعرض المكونات وطريقة التحضير.'
          : 'Combined in one list from Wikipedia Traditional Cuisine and TheMealDB. Click any TheMealDB dish for ingredients & instructions.'}
      </p>
    </div>
  );
}
