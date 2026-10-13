import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useScrollReveal } from '../../hooks/useScrollReveal';
import { Button } from '../ui/Button';
import { useProducts } from '../../hooks/useApi';

export function EditorialSection() {
  const { ref, isVisible } = useScrollReveal(0.1);
  const { data, loading, error } = useProducts({ featured: true, category: 'sport', limit: 1 });
  const product = data?.data?.[0];

  // Spec tiles are rendered from live product data only. If no featured sport
  // product exists in the catalog we render nothing instead of hard-coded specs.
  if (loading || error || !product) return null;

  const specTiles = [
    product.capacity ? { value: product.capacity, label: 'Capacity' } : null,
    { value: String(product.features.length), label: 'Features' },
    product.weight ? { value: product.weight, label: 'Weight' } : null,
    product.materials[0] ? { value: product.materials[0].split(' ')[0], label: 'Fabric' } : null,
  ].filter((tile): tile is { value: string; label: string } => tile !== null);

  return (
    <section ref={ref} className="kien-section bg-kien-graphite text-white overflow-hidden">
      <div className="kien-container">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            animate={isVisible ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.7 }}
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-white/50 mb-3">
              {product.collection || product.name}
            </p>
            <h2 className="text-heading font-black uppercase tracking-tight">
              One Bag. Built Around<br className="hidden md:block" /> The Way You Move.
            </h2>
            <p className="mt-5 text-white/60 leading-relaxed max-w-lg">
              {product.shortDescription}
            </p>

            {specTiles.length > 0 && (
              <div className="mt-8 grid grid-cols-2 gap-4">
                {specTiles.map(tile => (
                  <div key={tile.label} className="border border-white/10 p-4">
                    <p className="text-2xl font-bold">{tile.value}</p>
                    <p className="text-xs text-white/50 uppercase tracking-wider mt-1">{tile.label}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-8">
              <Link to={`/products/${product.slug}`}>
                <Button variant="white" showArrow>View Full Details</Button>
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={isVisible ? { opacity: 1, x: 0 } : {}}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="relative"
          >
            <div className="aspect-[3/4] bg-kien-charcoal overflow-hidden">
              <img
                src={product.images[0]}
                alt={product.name}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            </div>
            <div className="absolute -bottom-4 -left-4 w-24 h-24 border border-white/10" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
