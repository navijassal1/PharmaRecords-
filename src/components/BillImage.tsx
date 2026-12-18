"use client";

import { useState } from "react";
import { Skeleton } from "@/components/Skeleton";

export function BillImage({ recordId, alt }: { recordId: string; alt: string }) {
  const [loaded, setLoaded] = useState(false);
  const src = `/api/uploads/${recordId}`;

  return (
    <a href={src} target="_blank" rel="noreferrer" title="Open full-size bill image" className="block">
      {!loaded && <Skeleton className="h-64 w-full rounded-md" />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        onLoad={() => setLoaded(true)}
        className={
          loaded
            ? "max-h-[32rem] cursor-zoom-in rounded-md border object-contain transition hover:opacity-90"
            : "hidden"
        }
      />
    </a>
  );
}
