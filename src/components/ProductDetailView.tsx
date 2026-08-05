import React, { useState, useEffect, useCallback } from 'react';
import {
  ArrowRight,
  ShoppingCart,
  ShieldCheck,
  Truck,
  RotateCcw,
  Check,
  Plus,
  Minus,
  Package,
} from 'lucide-react';
import { productApi, resolveImageUrl, handleImageError } from '../api';
import type { Product } from '../types';

interface ProductDetailViewProps {
  productId: number;
  onNavigate: (view: string, id?: number | string) => void;
  onAddToCart: (productId: number, quantity: number) => void;
}

export default function ProductDetailView({
  productId,
  onNavigate,
  onAddToCart,
}: ProductDetailViewProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [imageLoaded, setImageLoaded] = useState(false);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setImageLoaded(false);
    setQuantity(1);
    setIsAdded(false);

    try {
      const p = await productApi.getById(productId);
      setProduct(p);

      if (p.category) {
        const all = await productApi.getAll({
          per_page: 4,
          category: p.category.slug,
        });
        setRelatedProducts(
          all.data.filter((item) => item.id !== productId).slice(0, 3)
        );
      } else {
        setRelatedProducts([]);
      }
    } catch (error) {
      console.error('Failed to load product:', error);
      setProduct(null);
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  if (loading || !product) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-center">
        <div className="mb-4 h-12 w-12 animate-spin rounded-full border-4 border-orange-500 border-t-transparent" />
        <span className="text-xs font-bold text-slate-500">
          در حال بارگذاری اطلاعات محصول...
        </span>
      </div>
    );
  }

  const price = parseInt(product.final_price, 10);
  const originalPrice = product.discount_price ? parseInt(product.price, 10) : null;
  const isOutOfStock = product.stock === 0;
  const hasDiscount = originalPrice !== null && originalPrice > price;

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    onAddToCart(product.id, quantity);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2500);
  };

  const incrementQty = () =>
    setQuantity((prev) => Math.min(product.stock, prev + 1));
  const decrementQty = () =>
    setQuantity((prev) => Math.max(1, prev - 1));

  return (
    <div className="animate-fade-in pb-16">
      {/* Back button */}
      <button
        onClick={() => onNavigate('shop')}
        className="mb-6 flex items-center gap-1.5 text-xs font-bold text-slate-500 transition-colors hover:text-orange-600"
      >
        <ArrowRight className="h-4 w-4" />
        <span>بازگشت به فروشگاه</span>
      </button>

      {/* Main card */}
      <div className="flex flex-col gap-10 rounded-3xl border border-slate-100 bg-white p-6 shadow-sm sm:p-8 lg:flex-row">
        {/* Image */}
        <div className="flex flex-1 flex-col gap-4">
          <div className="relative flex h-72 w-full items-center justify-center overflow-hidden rounded-2xl border border-slate-100 bg-slate-50 p-6 sm:h-96">
            {!imageLoaded && (
              <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-slate-50">
                <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-orange-500 border-t-transparent" />
              </div>
            )}
            <img
              src={resolveImageUrl(product.primary_image)}
              alt={product.name}
              className={`max-h-full max-w-full object-contain transition-opacity duration-300 ${
                imageLoaded ? 'opacity-100' : 'opacity-0'
              }`}
              referrerPolicy="no-referrer"
              onLoad={() => setImageLoaded(true)}
              onError={(e) => {
                handleImageError(e);
                setImageLoaded(true);
              }}
            />

            {hasDiscount && (
              <span className="absolute left-4 top-4 rounded-full bg-rose-500 px-3 py-1 text-[10px] font-black text-white shadow-md">
                تخفیف‌دار
              </span>
            )}
          </div>
        </div>

        {/* Info */}
        <div className="flex flex-1 flex-col gap-6 text-right">
          {/* Title */}
          <div className="flex flex-col gap-2">
            {product.category && (
              <span className="text-[11px] font-bold text-orange-500">
                {product.category.name}
              </span>
            )}
            <h1 className="text-lg font-black leading-relaxed text-slate-900 sm:text-2xl">
              {product.name}
            </h1>
          </div>

          {/* Short description */}
          {product.short_description && (
            <p className="border-b border-slate-50 pb-4 text-xs font-medium leading-7 text-slate-500">
              {product.short_description}
            </p>
          )}

          {/* Trust badges */}
          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 p-4 sm:grid-cols-3">
            <Badge
              icon={<ShieldCheck className="h-4.5 w-4.5 text-emerald-600" />}
              label="۱۲ ماه گارانتی طلایی"
            />
            <Badge
              icon={<Truck className="h-4.5 w-4.5 text-blue-600" />}
              label="ارسال رایگان اکسپرس"
            />
            <Badge
              icon={<RotateCcw className="h-4.5 w-4.5 text-orange-600" />}
              label="۷ روز مهلت تست فنی"
            />
          </div>

          {/* Price + actions */}
          <div className="flex flex-col justify-between gap-6 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
            {/* Price */}
            <div className="flex flex-col">
              <span className="text-xs font-bold text-slate-400">قیمت نهایی</span>
              <div className="mt-1.5 flex items-baseline gap-2">
                {hasDiscount ? (
                  <>
                    <span className="text-xs text-slate-400 line-through">
                      {originalPrice!.toLocaleString('fa-IR')}
                    </span>
                    <span className="text-2xl font-black text-orange-600">
                      {price.toLocaleString('fa-IR')}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">ریال</span>
                  </>
                ) : (
                  <>
                    <span className="text-2xl font-black text-slate-900">
                      {price.toLocaleString('fa-IR')}
                    </span>
                    <span className="text-[11px] font-bold text-slate-400">ریال</span>
                  </>
                )}
              </div>
              {product.stock > 0 && product.stock <= 5 && (
                <span className="mt-1.5 text-[10px] font-bold text-amber-600">
                  تنها {product.stock.toLocaleString('fa-IR')} عدد باقی مانده
                </span>
              )}
            </div>

            {/* Quantity + CTA */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              {!isOutOfStock && (
                <div className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-2 py-1 sm:w-auto sm:shrink-0">
                  <button
                    onClick={incrementQty}
                    className="flex min-w-[44px] min-h-[44px] items-center justify-center rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-white hover:text-orange-600"
                    aria-label="افزایش تعداد"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                  <span className="min-w-[2.5rem] px-2 text-center text-xs font-bold text-slate-800">
                    {quantity.toLocaleString('fa-IR')}
                  </span>
                  <button
                    onClick={decrementQty}
                    className="flex min-w-[44px] min-h-[44px] items-center justify-center rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-white hover:text-orange-600"
                    aria-label="کاهش تعداد"
                  >
                    <Minus className="h-4 w-4" />
                  </button>
                </div>
              )}

              <button
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className={`flex w-full items-center justify-center gap-2 rounded-xl px-6 py-3.5 text-xs font-bold text-white shadow-lg transition-all sm:w-auto sm:flex-none ${
                  isOutOfStock
                    ? 'cursor-not-allowed bg-slate-300 shadow-none'
                    : isAdded
                      ? 'bg-emerald-600 shadow-emerald-600/20'
                      : 'cursor-pointer bg-orange-600 shadow-orange-600/20 hover:bg-orange-500 active:scale-[0.98]'
                }`}
              >
                {isAdded ? (
                  <>
                    <Check className="h-4.5 w-4.5" />
                    <span>به سبد اضافه شد</span>
                  </>
                ) : isOutOfStock ? (
                  <>
                    <Package className="h-4.5 w-4.5" />
                    <span>ناموجود</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-4.5 w-4.5" />
                    <span>افزودن به سبد خرید</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Related products */}
      {relatedProducts.length > 0 && (
        <section className="mt-14 flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-slate-950">محصولات مشابه</h2>
            <button
              onClick={() => onNavigate('shop')}
              className="text-[11px] font-bold text-orange-600 transition-colors hover:text-orange-500"
            >
              مشاهده همه ←
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            {relatedProducts.map((p) => (
              <RelatedCard
                key={p.id}
                product={p}
                onClick={() => onNavigate('product-detail', p.id)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

/* ─── Helpers ─────────────────────────────────────────────────────────────── */

function Badge({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-2 text-[11px] font-bold text-slate-600">
      <span className="shrink-0">{icon}</span>
      <span>{label}</span>
    </div>
  );
}

function RelatedCard({
  product,
  onClick,
}: {
  product: Product;
  onClick: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className="group cursor-pointer rounded-2xl border border-slate-100 bg-white p-4 transition-all duration-300 hover:border-slate-200 hover:shadow-lg hover:shadow-slate-200/50"
    >
      <div className="mb-3 flex h-36 w-full items-center justify-center overflow-hidden rounded-xl bg-slate-50">
        <img
          src={resolveImageUrl(product.primary_image)}
          alt={product.name}
          className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
          referrerPolicy="no-referrer"
          onError={handleImageError}
        />
      </div>

      {product.category && (
        <span className="text-[9px] font-bold text-slate-400">
          {product.category.name}
        </span>
      )}

      <h3 className="mt-0.5 line-clamp-2 h-9 text-xs font-bold leading-relaxed text-slate-800">
        {product.name}
      </h3>

      <div className="mt-3 flex items-center justify-between border-t border-slate-50 pt-2.5 text-xs">
        <span className="font-extrabold text-slate-800">
          {parseInt(product.final_price, 10).toLocaleString('fa-IR')} ریال
        </span>
        <span className="font-bold text-orange-600 opacity-0 transition-opacity group-hover:opacity-100">
          مشاهده ←
        </span>
      </div>
    </div>
  );
}