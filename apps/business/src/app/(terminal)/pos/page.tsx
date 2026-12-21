// /pos — Point-of-sale terminal.
'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  X, Plus, Minus, Trash2, Loader2, Search, UtensilsCrossed,
  ShoppingBag, ShoppingCart, Zap, Banknote,
  CreditCard, CheckCircle2, ArrowLeft,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/utils/format';
import {
  useProducts, useBootstrapCategories, useCreateOrder, useCreatePayment, useVerifyPayment,
} from '@/lib/hooks/use-dashboard';

const asArray = <T,>(d: any): T[] => (Array.isArray(d) ? d : (d?.data ?? []));

type OrderType = 'DINE_IN' | 'TAKEAWAY';
type PayMethod = 'CASH' | 'CARD';

const ORDER_TYPES: { value: OrderType; label: string; icon: any }[] = [
  { value: 'DINE_IN',  label: 'Dine-in',  icon: UtensilsCrossed },
  { value: 'TAKEAWAY', label: 'Takeaway', icon: ShoppingBag },
];

interface Product {
  id: string; name: string; price: number | string;
  categoryId?: string | null; images?: { url?: string }[] | string[];
}
interface Line { productId: string; name: string; price: number; quantity: number }

const num = (v: unknown) => Number(v) || 0;
const imgOf = (p: Product): string | undefined => {
  const first = p.images?.[0] as any;
  return typeof first === 'string' ? first : first?.url;
};

/** Round up to nearest "nice" denomination above the given amount. */
function quickAmounts(total: number): number[] {
  const steps = [100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000];
  const result: number[] = [total]; // exact
  for (const step of steps) {
    const rounded = Math.ceil(total / step) * step;
    if (rounded > total && result.length < 5) {
      if (!result.includes(rounded)) result.push(rounded);
    }
    if (result.length >= 5) break;
  }
  return result;
}

export default function PosPage() {
  const router = useRouter();
  const productsQuery = useProducts({ limit: 200, status: 'ACTIVE' } as any);
  const categories = asArray<{ id: string; name: string }>(useBootstrapCategories());
  const products   = asArray<Product>(productsQuery.data);
  const createOrder   = useCreateOrder();
  const createPayment = useCreatePayment();
  const verifyPayment = useVerifyPayment();

  const [cat, setCat]     = useState<string>('all');
  const [search, setSearch] = useState('');
  const [type, setType]   = useState<OrderType>('DINE_IN');
  const [pay, setPay]     = useState<PayMethod>('CASH');
  const [name, setName]   = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [cart, setCart]   = useState<Line[]>([]);

  // Payment modal state
  const [modal, setModal] = useState<false | 'cash' | 'card'>(false);
  const [tendered, setTendered] = useState('');
  const [cardDone, setCardDone] = useState(false);
  const tenderedRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (cat !== 'all' && p.categoryId !== cat) return false;
      if (q && !p.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [products, cat, search]);

  const total = cart.reduce((s, l) => s + l.price * l.quantity, 0);
  const count = cart.reduce((s, l) => s + l.quantity, 0);
  const tenderedNum = parseFloat(tendered.replace(/,/g, '')) || 0;
  const change = tenderedNum - total;

  const busy = createOrder.isPending || createPayment.isPending || verifyPayment.isPending;

  const add = (p: Product) =>
    setCart((c) => {
      const i = c.findIndex((l) => l.productId === p.id);
      if (i >= 0) { const n = [...c]; n[i] = { ...n[i], quantity: n[i].quantity + 1 }; return n; }
      return [...c, { productId: p.id, name: p.name, price: num(p.price), quantity: 1 }];
    });

  const bump = (id: string, d: number) =>
    setCart((c) => c.flatMap((l) =>
      l.productId === id
        ? l.quantity + d <= 0 ? [] : [{ ...l, quantity: l.quantity + d }]
        : [l],
    ));

  const removeLine = (id: string) => setCart((c) => c.filter((l) => l.productId !== id));

  const openModal = () => {
    if (cart.length === 0) return;
    setTendered('');
    setCardDone(false);
    setModal(pay === 'CASH' ? 'cash' : 'card');
    if (pay === 'CASH') setTimeout(() => tenderedRef.current?.focus(), 50);
  };

  const closeModal = () => setModal(false);

  const confirmPayment = () => {
    if (busy) return;
    createOrder.mutate(
      {
        source: 'POS',
        type,
        items: cart.map((l) => ({ productId: l.productId, quantity: l.quantity })),
        ...(name.trim()  ? { customerName:  name.trim()  } : {}),
        ...(phone.trim() ? { customerPhone: phone.trim() } : {}),
        ...(email.trim() ? { customerEmail: email.trim() } : {}),
      } as any,
      {
        onSuccess: (order: any) => {
          createPayment.mutate(
            { orderId: order.order?.id ?? order.id, amount: total, method: pay } as any,
            {
              onSuccess: (payment: any) => {
                const pid = payment?.id ?? payment?.data?.id;
                if (pid) verifyPayment.mutate(pid);
              },
            },
          );
          setCart([]);
          setName('');
          setPhone('');
          setEmail('');
          setTendered('');
          setCardDone(false);
          setModal(false);
        },
      },
    );
  };

  return (
    <div className="flex h-screen flex-col bg-background text-foreground">
      {/* Header */}
      <header className="flex h-11 shrink-0 items-center justify-between gap-4 border-b border-border bg-card px-4">
        <div className="flex items-center gap-2">
          <Zap size={13} className="text-primary" />
          <span className="text-[13px] font-bold tracking-tight">Point of sale</span>
        </div>
        <button
          onClick={() => router.push('/dashboard')}
          className="flex h-7 items-center gap-1 rounded-md bg-secondary px-2.5 text-[11px] font-medium text-muted-foreground hover:bg-hover hover:text-foreground transition-colors"
        >
          <X size={10} /> Exit
        </button>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[1fr_360px]">
        {/* ── Product browser ── */}
        <div className="flex min-h-0 flex-col bg-background">
          <div className="flex items-center gap-2 border-b border-border bg-card px-3 py-2">
            <div className="flex flex-1 items-center gap-1.5 overflow-x-auto thin-scrollbar">
              <CategoryChip active={cat === 'all'} onClick={() => setCat('all')}>All</CategoryChip>
              {categories.map((c) => (
                <CategoryChip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>
                  {c.name}
                </CategoryChip>
              ))}
            </div>
            <div className="relative shrink-0 w-36">
              <Search size={11} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search…"
                className="h-8 w-full rounded-lg border border-border bg-background pl-7 pr-3 text-[12px] text-foreground placeholder:text-muted-foreground outline-none focus:border-ring transition-colors"
              />
            </div>
          </div>

          {productsQuery.isLoading ? (
            <div className="flex flex-1 items-center justify-center">
              <Loader2 size={22} className="animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="grid flex-1 auto-rows-min grid-cols-2 gap-2.5 overflow-y-auto p-3 thin-scrollbar sm:grid-cols-3 xl:grid-cols-4">
              {filtered.map((p) => {
                const inCart = cart.find((l) => l.productId === p.id);
                const img = imgOf(p);
                return (
                  <button
                    key={p.id}
                    onClick={() => add(p)}
                    className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card text-left shadow-sm transition-all duration-150 hover:border-primary/30 hover:shadow-md active:scale-[0.97]"
                  >
                    <div className="aspect-4/3 w-full overflow-hidden bg-secondary">
                      {img ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={img} alt="" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                      ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground/40">
                          <UtensilsCrossed size={20} />
                        </div>
                      )}
                    </div>
                    {inCart && (
                      <div className="absolute right-1.5 top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-foreground px-1 text-[10px] font-bold text-background">
                        {inCart.quantity}
                      </div>
                    )}
                    <div className="p-2.5">
                      <p className="truncate text-[12.5px] font-semibold text-foreground">{p.name}</p>
                      <p className="mt-0.5 text-[12px] font-bold tabular-nums text-muted-foreground">
                        {formatCurrency(num(p.price))}
                      </p>
                    </div>
                  </button>
                );
              })}
              {filtered.length === 0 && (
                <p className="col-span-full py-14 text-center text-[13px] text-muted-foreground">
                  No products found.
                </p>
              )}
            </div>
          )}
        </div>

        {/* ── Order panel ── */}
        <aside className="relative flex min-h-0 flex-col border-l border-border bg-card">

          {/* Payment modal overlay */}
          {modal && (
            <div className="absolute inset-0 z-10 flex flex-col bg-card">
              {modal === 'cash'
                ? <CashModal
                    total={total}
                    tendered={tendered}
                    setTendered={setTendered}
                    tenderedRef={tenderedRef}
                    change={change}
                    busy={busy}
                    onConfirm={confirmPayment}
                    onBack={closeModal}
                  />
                : <CardModal
                    total={total}
                    done={cardDone}
                    setDone={setCardDone}
                    busy={busy}
                    onConfirm={confirmPayment}
                    onBack={closeModal}
                  />
              }
            </div>
          )}

          {/* Order type */}
          <div className="border-b border-border p-3">
            <p className="mb-2 text-[9px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Order type
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {ORDER_TYPES.map((t) => {
                const active = type === t.value;
                const Icon = t.icon;
                return (
                  <button
                    key={t.value}
                    onClick={() => setType(t.value)}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-lg py-2.5 text-[10.5px] font-semibold transition-all',
                      active
                        ? 'bg-primary text-primary-foreground'
                        : 'bg-secondary text-muted-foreground hover:bg-hover hover:text-foreground',
                    )}
                  >
                    <Icon size={14} />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Payment method */}
          <div className="border-b border-border p-3">
            <p className="mb-2 text-[9px] font-bold uppercase tracking-[0.18em] text-muted-foreground">
              Payment
            </p>
            <div className="flex gap-1.5">
              {([
                { value: 'CASH', label: 'Cash',       icon: Banknote  },
                { value: 'CARD', label: 'Card / Tap', icon: CreditCard },
              ] as const).map((m) => {
                const active = pay === m.value;
                const Icon = m.icon;
                return (
                  <button
                    key={m.value}
                    onClick={() => setPay(m.value)}
                    className={cn(
                      'flex flex-1 items-center justify-center gap-2 rounded-lg px-3 py-2 text-[11px] font-semibold transition-all',
                      active
                        ? 'bg-growth/10 text-growth ring-1 ring-growth/30'
                        : 'bg-secondary text-muted-foreground hover:bg-hover hover:text-foreground',
                    )}
                  >
                    <Icon size={13} className="shrink-0" />
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cart */}
          <div className="flex-1 overflow-y-auto thin-scrollbar">
            {cart.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary text-muted-foreground/50">
                  <ShoppingCart size={20} />
                </div>
                <p className="text-[12.5px] text-muted-foreground">Tap items to add them</p>
              </div>
            ) : (
              <ul className="divide-y divide-border px-3">
                {cart.map((l) => (
                  <li key={l.productId} className="flex items-center gap-2.5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium text-foreground">{l.name}</p>
                      <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
                        {formatCurrency(l.price)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => bump(l.productId, -1)}
                        className="flex h-6 w-6 items-center justify-center rounded-md bg-secondary text-muted-foreground hover:bg-hover hover:text-foreground transition-colors"
                      >
                        <Minus size={11} />
                      </button>
                      <span className="w-6 text-center text-[13px] font-bold tabular-nums text-foreground">
                        {l.quantity}
                      </span>
                      <button
                        onClick={() => bump(l.productId, 1)}
                        className="flex h-6 w-6 items-center justify-center rounded-md bg-secondary text-muted-foreground hover:bg-hover hover:text-foreground transition-colors"
                      >
                        <Plus size={11} />
                      </button>
                    </div>
                    <span className="w-14 text-right text-[12.5px] font-semibold tabular-nums text-foreground">
                      {formatCurrency(l.price * l.quantity)}
                    </span>
                    <button
                      onClick={() => removeLine(l.productId)}
                      className="text-muted-foreground/40 hover:text-critical transition-colors"
                    >
                      <Trash2 size={13} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-border p-3 space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Customer name"
                className="h-8 rounded-lg border border-border bg-background px-3 text-[12px] text-foreground placeholder:text-muted-foreground outline-none focus:border-ring transition-colors"
              />
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone"
                className="h-8 rounded-lg border border-border bg-background px-3 text-[12px] text-foreground placeholder:text-muted-foreground outline-none focus:border-ring transition-colors"
              />
            </div>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email (for receipt)"
              className="h-8 w-full rounded-lg border border-border bg-background px-3 text-[12px] text-foreground placeholder:text-muted-foreground outline-none focus:border-ring transition-colors"
            />

            <div className="flex items-baseline justify-between px-0.5 pt-1">
              <div className="flex items-center gap-2">
                <span className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-muted-foreground">Total</span>
                {count > 0 && (
                  <span className="rounded-full bg-secondary px-1.5 py-0.5 text-[9px] font-bold tabular-nums text-muted-foreground">
                    {count} item{count !== 1 ? 's' : ''}
                  </span>
                )}
              </div>
              <span className="font-display text-[24px] font-black tabular-nums text-foreground">
                {formatCurrency(total)}
              </span>
            </div>

            <button
              onClick={openModal}
              disabled={cart.length === 0}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[14px] font-bold text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.99]"
            >
              <ShoppingCart size={16} strokeWidth={2.5} />
              Place order{count > 0 ? ` · ${count}` : ''}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
}

// ── Cash payment modal ─────────────────────────────────────────────────────────

function CashModal({ total, tendered, setTendered, tenderedRef, change, busy, onConfirm, onBack }: {
  total: number;
  tendered: string;
  setTendered: (v: string) => void;
  tenderedRef: React.RefObject<HTMLInputElement | null>;
  change: number;
  busy: boolean;
  onConfirm: () => void;
  onBack: () => void;
}) {
  const amounts = quickAmounts(total);
  const canConfirm = (parseFloat(tendered.replace(/,/g, '')) || 0) >= total;

  return (
    <div className="flex flex-col h-full p-4 gap-4">
      {/* Back */}
      <button onClick={onBack} className="flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground transition-colors self-start">
        <ArrowLeft size={12} /> Back
      </button>

      {/* Total due */}
      <div className="rounded-xl bg-secondary px-4 py-3 text-center">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1">Total due</p>
        <p className="text-[32px] font-black tabular-nums text-foreground leading-none">
          {formatCurrency(total)}
        </p>
      </div>

      {/* Tendered input */}
      <div>
        <p className="text-[9.5px] font-bold uppercase tracking-[0.16em] text-muted-foreground mb-2">
          Cash received
        </p>
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-[14px] font-bold text-muted-foreground">₦</span>
          <input
            ref={tenderedRef}
            type="number"
            inputMode="numeric"
            value={tendered}
            onChange={(e) => setTendered(e.target.value)}
            placeholder="0"
            className="h-12 w-full rounded-xl border border-border bg-background pl-8 pr-4 text-[18px] font-bold tabular-nums text-foreground outline-none focus:border-ring transition-colors"
          />
        </div>
      </div>

      {/* Quick amounts */}
      <div className="flex flex-wrap gap-1.5">
        {amounts.map((amt) => (
          <button
            key={amt}
            onClick={() => setTendered(String(amt))}
            className={cn(
              'rounded-lg px-3 py-1.5 text-[11px] font-bold tabular-nums transition-all',
              String(amt) === tendered
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary text-muted-foreground hover:bg-hover hover:text-foreground',
            )}
          >
            {amt === total ? `${formatCurrency(amt)} (Exact)` : formatCurrency(amt)}
          </button>
        ))}
      </div>

      {/* Change */}
      <div className={cn(
        'rounded-xl px-4 py-3 flex items-center justify-between transition-colors',
        change > 0 ? 'bg-growth/10' : 'bg-secondary',
      )}>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-muted-foreground">Change</p>
        <p className={cn(
          'text-[22px] font-black tabular-nums leading-none',
          change > 0 ? 'text-growth' : 'text-muted-foreground/40',
        )}>
          {change > 0 ? formatCurrency(change) : '—'}
        </p>
      </div>

      <div className="flex-1" />

      <button
        onClick={onConfirm}
        disabled={!canConfirm || busy}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[14px] font-bold text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
        Confirm & place order
      </button>
    </div>
  );
}

// ── Card payment modal ─────────────────────────────────────────────────────────

function CardModal({ total, done, setDone, busy, onConfirm, onBack }: {
  total: number;
  done: boolean;
  setDone: (v: boolean) => void;
  busy: boolean;
  onConfirm: () => void;
  onBack: () => void;
}) {
  return (
    <div className="flex flex-col h-full p-4 gap-4">
      <button onClick={onBack} className="flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground transition-colors self-start">
        <ArrowLeft size={12} /> Back
      </button>

      {/* Total */}
      <div className="rounded-xl bg-secondary px-4 py-3 text-center">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-muted-foreground mb-1">Total due</p>
        <p className="text-[32px] font-black tabular-nums text-foreground leading-none">
          {formatCurrency(total)}
        </p>
      </div>

      {/* Card prompt */}
      <div className={cn(
        'flex-1 flex flex-col items-center justify-center gap-4 rounded-xl border-2 border-dashed transition-colors',
        done ? 'border-growth/40 bg-growth/5' : 'border-border',
      )}>
        {done ? (
          <>
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-growth/10">
              <CheckCircle2 size={32} className="text-growth" />
            </div>
            <p className="text-[14px] font-bold text-growth">Payment approved</p>
          </>
        ) : (
          <>
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-secondary">
              <CreditCard size={28} className="text-muted-foreground" />
            </div>
            <div className="text-center">
              <p className="text-[14px] font-semibold text-foreground">Present card to terminal</p>
              <p className="mt-1 text-[11px] text-muted-foreground">Tap, insert, or swipe</p>
            </div>
            <button
              onClick={() => setDone(true)}
              className="rounded-lg bg-secondary px-4 py-2 text-[12px] font-semibold text-muted-foreground hover:bg-hover hover:text-foreground transition-colors"
            >
              Mark as approved
            </button>
          </>
        )}
      </div>

      <button
        onClick={onConfirm}
        disabled={!done || busy}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary text-[14px] font-bold text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed"
      >
        {busy ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} />}
        Confirm & place order
      </button>
    </div>
  );
}

function CategoryChip({ active, onClick, children }: {
  active: boolean; onClick: () => void; children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'h-8 shrink-0 whitespace-nowrap rounded-lg px-3 text-[12px] font-semibold transition-all',
        active
          ? 'bg-primary text-primary-foreground'
          : 'bg-secondary text-muted-foreground hover:bg-hover hover:text-foreground',
      )}
    >
      {children}
    </button>
  );
}
