"use client";

export default function StoreError({ reset }: { reset: () => void }) {
  return (
    <section role="alert" className="mx-auto my-16 max-w-lg px-5 text-center">
      <h1 className="text-2xl font-bold text-surface-900">The store couldn’t load</h1>
      <p className="mt-3 text-sm text-surface-600">Try again in a moment. If you already sent an order, check its status before placing another.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="min-h-11 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white">Try again</button>
        <a href="/track-order" className="min-h-11 rounded-xl border border-surface-200 bg-white px-4 py-3 text-sm font-semibold">Track an order</a>
      </div>
    </section>
  );
}
