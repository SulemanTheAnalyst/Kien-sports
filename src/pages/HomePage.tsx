import { Truck, RefreshCw, ShieldCheck, Headphones } from 'lucide-react';
import { useProducts } from '../hooks/useApi';
import { Hero } from '../components/home/Hero';
import { WorldsSection } from '../components/home/WorldsSection';
import { FeaturedProduct } from '../components/home/FeaturedProduct';
import { FeatureCards } from '../components/home/FeatureCards';
import { EditorialSection } from '../components/home/EditorialSection';
import { CollectionSection } from '../components/home/CollectionSection';
import { BrandTrust } from '../components/home/BrandTrust';
import { PromoCoupons } from '../components/home/PromoCoupons';

const SHOPPING_BENEFITS = [
  { icon: Truck, title: 'Delivery Across India', detail: 'Reliable shipping to your doorstep' },
  { icon: RefreshCw, title: 'Easy Returns', detail: 'As per our return policy' },
  { icon: ShieldCheck, title: 'Secure Payments', detail: 'Protected online payments' },
  { icon: Headphones, title: 'Customer Support', detail: 'We are here to help' },
];

function ShoppingBenefits() {
  return (
    <section className="border-y border-white/10 bg-[#0d0d0d]">
      <div className="kien-container grid grid-cols-2 divide-x divide-white/10 py-5 md:grid-cols-4">
        {SHOPPING_BENEFITS.map(({ icon: Icon, title, detail }) => (
          <div key={title} className="flex items-center gap-3 px-3 py-2 first:pl-0 md:justify-center md:px-5">
            <Icon className="h-6 w-6 shrink-0 text-[#c6ae7a]" strokeWidth={1.4} aria-hidden />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-white sm:text-xs">{title}</p>
              <p className="mt-1 hidden text-[10px] text-white/45 sm:block">{detail}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * Homepage storefront. Product data and prices are supplied by the live API.
 * Shopping, cart and checkout behaviour remain in their existing components.
 */
export function HomePage() {
  const featured = useProducts({ featured: true, limit: 1 });
  const sport = useProducts({ category: 'sport', limit: 4 });
  const collection = useProducts({ limit: 8 });

  const featuredProduct = featured.data?.data?.[0] ?? null;
  const sportProducts = sport.data?.data ?? [];
  const heroProduct = featuredProduct ?? sportProducts[0] ?? null;
  const heroLoading = featured.loading || sport.loading;

  return (
    <main className="bg-[#080808]">
      <Hero />
      <ShoppingBenefits />
      <WorldsSection />
      <CollectionSection
        data={collection.data}
        loading={collection.loading}
        error={collection.error}
      />
      <FeaturedProduct product={heroProduct} loading={heroLoading} error={featured.error} />
      <EditorialSection />
      <FeatureCards product={heroProduct} />
      <PromoCoupons />
      <BrandTrust />
    </main>
  );
}
