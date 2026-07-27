import React, { useState, useEffect } from 'react';
import { 
  ArrowRight, 
  Star, 
  ShoppingCart, 
  ShieldCheck, 
  Truck, 
  RotateCcw, 
  Check, 
  Plus, 
  Minus,
  MessageSquare
} from 'lucide-react';
import { productApi, resolveImageUrl, handleImageError } from '../api';
import type { Product } from '../types';

interface ProductDetailViewProps {
  productId: number;
  onNavigate: (view: string, id?: number | string) => void;
  onAddToCart: (productId: number, quantity: number) => void;
}

export default function ProductDetailView({ productId, onNavigate, onAddToCart }: ProductDetailViewProps) {
  const [product, setProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [isAdded, setIsAdded] = useState(false);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProduct = async () => {
      setLoading(true);
      try {
        const p = await productApi.getById(productId);
        setProduct(p);
        
        // Load related products from same category
        if (p.category) {
          const all = await productApi.getAll({ 
            per_page: 4,
            category: p.category.slug,
          });
          setRelatedProducts(all.data.filter(item => item.id !== productId).slice(0, 3));
        }
      } catch (e) {
        console.error('Failed to load product:', e);
      } finally {
        setLoading(false);
      }
    };
    loadProduct();
    setQuantity(1);
    setIsAdded(false);
  }, [productId]);

  if (loading || !product) {
    return (
      <div className="flex flex-col items-center justify-center p-24 text-center">
        <div className="h-12 w-12 rounded-full border-4 border-orange-500 border-t-transparent animate-spin mb-4" />
        <span className="text-xs font-bold text-slate-500">در حال بارگذاری اطلاعات محصول...</span>
      </div>
    );
  }

  const handleAddToCart = () => {
    onAddToCart(product.id, quantity);
    setIsAdded(true);
    setTimeout(() => setIsAdded(false), 2500);
  };

  const price = parseInt(product.final_price);
  const originalPrice = product.discount_price ? parseInt(product.price) : null;

  return (
    <div className="pb-16 animate-fade-in">
      
      <button
        onClick={() => onNavigate('shop')}
        className="mb-6 flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-orange-600 transition-colors"
      >
        <ArrowRight className="h-4 w-4" />
        <span>بازگشت به فروشگاه محصولات</span>
      </button>

      <div className="rounded-3xl border border-slate-100 bg-white p-6 sm:p-8 shadow-sm flex flex-col lg:flex-row gap-10">
        
        <div className="flex-1 flex flex-col gap-4">
          <div className="h-80 sm:h-96 w-full overflow-hidden rounded-2xl bg-slate-50 border border-slate-100 p-4 flex items-center justify-center relative">
            {loading && (
              <div className="absolute inset-0 flex items-center justify-center bg-slate-50/80 rounded-2xl">
                <div className="h-8 w-8 rounded-full border-3 border-orange-500 border-t-transparent animate-spin" />
              </div>
            )}
            <img
              src={resolveImageUrl(product.primary_image)}
              alt={product.name}
              className="max-h-full max-w-full object-contain"
              referrerPolicy="no-referrer"
              onError={handleImageError}
            />
          </div>
        </div>

        <div className="flex-1 flex flex-col gap-6 text-right">
          
          <div className="flex flex-col gap-1.5">
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 leading-relaxed mt-2">
              {product.name}
            </h1>
          </div>

          <div className="flex items-center gap-3 border-b border-slate-50 pb-4">
            <p className="text-xs text-slate-500 leading-relaxed font-medium">
              {product.short_description || ''}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-50 rounded-2xl p-4 border border-slate-100">
            <div className="flex items-center gap-2 text-slate-600 text-[11px] font-bold">
              <ShieldCheck className="h-4.5 w-4.5 text-emerald-600 shrink-0" />
              <span>۱۲ ماه گارانتی طلایی</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600 text-[11px] font-bold">
              <Truck className="h-4.5 w-4.5 text-blue-600 shrink-0" />
              <span>ارسال رایگان اکسپرس</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600 text-[11px] font-bold">
              <RotateCcw className="h-4.5 w-4.5 text-orange-600 shrink-0" />
              <span>۷ روز مهلت تست فنی</span>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            
            <div className="flex flex-col">
              <span className="text-xs text-slate-400 font-bold">قیمت نهایی:</span>
              <div className="flex items-baseline gap-2 mt-1">
                {originalPrice ? (
                  <>
                    <span className="text-xs text-slate-400 line-through">{originalPrice.toLocaleString('fa-IR')}</span>
                    <span className="text-xl font-black text-orange-600">{price.toLocaleString('fa-IR')}</span>
                    <span className="text-[10px] text-slate-500">ریال</span>
                  </>
                ) : (
                  <>
                    <span className="text-xl font-black text-slate-900">{price.toLocaleString('fa-IR')}</span>
                    <span className="text-[10px] text-slate-500">ریال</span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center border border-slate-200 rounded-xl px-2 py-1 bg-slate-50 shrink-0">
                <button
                  onClick={() => setQuantity(prev => Math.min(product.stock, prev + 1))}
                  className="p-1.5 text-slate-600 hover:text-orange-600"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <span className="px-3 text-xs font-bold text-slate-800">{quantity.toLocaleString('fa-IR')}</span>
                <button
                  onClick={() => setQuantity(prev => Math.max(1, prev - 1))}
                  className="p-1.5 text-slate-600 hover:text-orange-600"
                >
                  <Minus className="h-4 w-4" />
                </button>
              </div>

              <button
                onClick={handleAddToCart}
                disabled={product.stock === 0}
                className={`flex-1 sm:flex-none rounded-xl px-6 py-3.5 text-xs font-bold text-white shadow-lg transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  product.stock === 0
                    ? 'bg-slate-400 cursor-not-allowed'
                    : isAdded 
                      ? 'bg-emerald-600 shadow-emerald-600/10'
                      : 'bg-orange-600 hover:bg-orange-500 shadow-orange-600/15'
                }`}
              >
                {isAdded ? (
                  <>
                    <Check className="h-4.5 w-4.5" />
                    <span>به سبد خرید اضافه شد!</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-4.5 w-4.5" />
                    <span>{product.stock === 0 ? 'ناموجود' : 'افزودن به سبد خرید'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

        </div>
      </div>

      {product.category && (() => {
        // Show related products info as specs would go here
        return null;
      })()}

      {relatedProducts.length > 0 && (
        <section className="mt-16 flex flex-col gap-6">
          <h2 className="text-base font-extrabold text-slate-950">محصولات مشابه</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            {relatedProducts.map((p) => (
              <div
                key={p.id}
                onClick={() => onNavigate('product-detail', p.id)}
                className="group rounded-2xl border border-slate-100 bg-white p-4 hover:shadow-lg hover:shadow-slate-200/40 transition-all duration-300 cursor-pointer"
              >
                <div className="h-36 w-full overflow-hidden rounded-xl bg-slate-50 mb-3">
                  <img src={resolveImageUrl(p.primary_image)} alt={p.name} className="h-full w-full object-contain group-hover:scale-105 transition-transform duration-500" referrerPolicy="no-referrer" onError={handleImageError} />
                </div>
                <span className="text-[9px] font-bold text-slate-400">{p.category?.name || ''}</span>
                <h3 className="text-xs font-bold text-slate-800 line-clamp-2 h-9 mt-0.5 leading-relaxed">{p.name}</h3>
                <div className="mt-3 pt-2.5 border-t border-slate-50 flex items-center justify-between text-xs">
                  <span className="font-extrabold text-slate-800">{parseInt(p.final_price).toLocaleString('fa-IR')} ریال</span>
                  <span className="text-orange-600 font-bold">مشاهده ←</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

    </div>
  );
}
