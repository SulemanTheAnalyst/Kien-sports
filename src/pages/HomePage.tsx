import { useProducts } from '../hooks/useApi';
import { Hero } from '../components/home/Hero';
import { WorldsSection } from '../components/home/WorldsSection';
import { FeaturedProduct } from '../components/home/FeaturedProduct';
import { FeatureCards } from '../components/home/FeatureCards';
import { EditorialSection } from '../components/home/EditorialSection';
import { CollectionSection } from '../components/home/CollectionSection';
import { BrandTrust } from '../components/home/BrandTrust';
import { PromoCoupons } from '../components/home/PromoCoupons';

/**
 * Redesigned dark storefront homepage. Every product, price, colour and
 * image comes from the live API — no mock data anywhere. Catalog requests
 * are made once here and passed down so sections share a single fetch.
 * The hero renders the full-width cinematic campaign (text, athlete scene,
 * backpack and benefits strip) as one composition.
 */
export function HomePage() {
  const featured = useProducts({ featured: true, limit: 1 });
  const sport = useProducts({ category: 'sport', limit: 4 });
  const lifestyle = useProducts({ category: 'lifestyle', limit: 4 });
  const collection = useProducts({ limit: 8 });

  const featuredProduct = featured.data?.data?.[0] ?? null;
  const sportProducts = sport.data?.data ?? [];
  const lifestyleProducts = lifestyle.data?.data ?? [];
  const heroProduct = featuredProduct ?? sportProducts[0] ?? null;
  const heroLoading = featured.loading || sport.loading;

  return (
    <main className="bg-kien-night">
      <Hero product={heroProduct} loading={heroLoading} />
      <WorldsSection
        sportProduct={sportProducts[0] ?? null}
        lifestyleProduct={lifestyleProducts[0] ?? null}
      />
      <FeaturedProduct product={heroProduct} loading={heroLoading} />
      <FeatureCards product={heroProduct} />
      <EditorialSection sport={sportProducts} lifestyle={lifestyleProducts} />
      <CollectionSection
        data={collection.data}
        loading={collection.loading}
        error={collection.error}
      />
      <PromoCoupons />
      <BrandTrust />
    </main>
  );
}
