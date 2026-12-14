"use client";

import AdminError from "@/app/admin/error";

/** Also catches a dashboard layout that could not read the saved data. */
export default function SiteError(props: React.ComponentProps<typeof AdminError>) {
  return (
    <div className="flex min-h-[70vh] items-center px-5 py-16">
      <AdminError {...props} />
    </div>
  );
}
