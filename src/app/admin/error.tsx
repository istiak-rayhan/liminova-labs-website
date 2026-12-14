"use client";

import { useEffect } from "react";

/** Shown instead of a page when the saved data cannot be read. */
export default function AdminError({
  error,
  unstable_retry,
}: {
  error: Error & { digest?: string };
  unstable_retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center">
      <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">
        This page could not load
      </h1>
      <p className="mt-2 text-[0.95rem] text-slate-600">
        Something did not answer in time. Saved data is safe. Try again in a moment.
      </p>
      <button
        type="button"
        onClick={() => unstable_retry()}
        className="mt-5 inline-flex h-11 items-center rounded-full bg-ink px-5 text-[0.95rem] font-medium text-white hover:bg-slate-800"
      >
        Try again
      </button>
    </div>
  );
}
