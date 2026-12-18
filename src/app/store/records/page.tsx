import Link from "next/link";
import { ChevronLeft, ChevronRight, ClipboardList } from "lucide-react";
import { requireTenantContext } from "@/lib/tenant";
import { db } from "@/db";
import { customerRecords, users } from "@/db/schema";
import { and, desc, eq, like, or, gte, lte, sql, asc } from "drizzle-orm";
import { recordListQuerySchema } from "@/lib/validations";
import { lookupHash } from "@/lib/encryption";
import { formatDate } from "@/lib/format";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { RecordsFilter } from "./RecordsFilter";
import { recordScope } from "@/lib/records";
import { EmptyTableRow } from "@/components/EmptyTableRow";

export const dynamic = "force-dynamic";

export default async function StoreRecordsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = await requireTenantContext({ roles: ["store_admin"] });
  const sp = await searchParams;
  const q = recordListQuerySchema.parse({
    q: typeof sp.q === "string" ? sp.q : undefined,
    from: typeof sp.from === "string" ? sp.from : undefined,
    to: typeof sp.to === "string" ? sp.to : undefined,
    sort: typeof sp.sort === "string" ? sp.sort : "newest",
    page: sp.page,
    pageSize: sp.pageSize,
  });

  const conditions = [recordScope(t.storeId)!];
  if (q.q) {
    const term = `%${q.q.replace(/[%_]/g, "")}%`;
    const digits = q.q.replace(/\D/g, "");
    conditions.push(
      or(
        like(customerRecords.customerName, term),
        like(customerRecords.mobileNumber, term),
        ...(digits.length === 12 ? [eq(customerRecords.customerReferenceLookupHash, lookupHash(digits))] : []),
      )!,
    );
  }
  if (q.from) conditions.push(gte(customerRecords.createdAt, new Date(q.from)));
  if (q.to) conditions.push(lte(customerRecords.createdAt, new Date(q.to)));
  const where = and(...conditions);
  const orderBy =
    q.sort === "oldest" ? asc(customerRecords.createdAt) : q.sort === "name" ? asc(customerRecords.customerName) : desc(customerRecords.createdAt);

  const [rows, countRows] = await Promise.all([
    db
      .select({ r: customerRecords, creatorEmail: users.email })
      .from(customerRecords)
      .leftJoin(users, eq(customerRecords.createdBy, users.id))
      .where(where)
      .orderBy(orderBy, asc(customerRecords.id))
      .limit(q.pageSize)
      .offset((q.page - 1) * q.pageSize),
    db.select({ n: sql<number>`count(*)` }).from(customerRecords).where(where),
  ]);
  const total = Number(countRows[0]?.n ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / q.pageSize));

  function pageUrl(p: number) {
    const params = new URLSearchParams();
    if (q.q) params.set("q", q.q);
    if (q.from) params.set("from", q.from);
    if (q.to) params.set("to", q.to);
    params.set("sort", q.sort);
    params.set("page", String(p));
    params.set("pageSize", String(q.pageSize));
    return `/store/records?${params}`;
  }

  return (
    <div className="space-y-5">
      <Breadcrumbs items={[{ label: "Store", href: "/store" }, { label: "Records" }]} />
      <h1 className="page-title">Customer records</h1>
      <RecordsFilter
        key={`${q.q}|${q.from}|${q.to}|${q.sort}|${q.pageSize}`}
        q={q.q}
        from={q.from}
        to={q.to}
        sort={q.sort}
        pageSize={q.pageSize}
      />

      <div className="overflow-hidden card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th className="th">Customer</th>
              <th className="th">Mobile</th>
              <th className="th">Created by</th>
              <th className="th">Description</th>
              <th className="th">Created</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ r, creatorEmail }) => (
              <tr key={r.id} className="tr-hover">
                <td className="td">
                  <Link
                    href={`/store/records/${r.id}`}
                    className="font-medium text-[var(--color-brand-700)] hover:underline"
                  >
                    {r.customerName}
                  </Link>
                </td>
                <td className="td">{r.mobileNumber}</td>
                <td className="td text-[var(--color-ink-muted)]">{creatorEmail ?? "—"}</td>
                <td className="td max-w-xs truncate text-[var(--color-ink-muted)]" title={r.description ?? undefined}>{r.description ?? "—"}</td>
                <td className="td text-[var(--color-ink-muted)]">{formatDate(r.createdAt)}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <EmptyTableRow
                colSpan={5}
                icon={ClipboardList}
                title="No records found"
                hint={q.q || q.from || q.to ? "Try adjusting your search or filters." : "Records submitted by chemists will appear here."}
              />
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="text-[var(--color-ink-muted)]">
          {total} record{total === 1 ? "" : "s"} · page {q.page} of {totalPages}
        </span>
        <div className="flex gap-2">
          {q.page > 1 && (
            <Link href={pageUrl(q.page - 1)} className="btn btn-secondary" title="Previous page">
              <ChevronLeft className="h-4 w-4" aria-hidden /> Prev
            </Link>
          )}
          {q.page < totalPages && (
            <Link href={pageUrl(q.page + 1)} className="btn btn-secondary" title="Next page">
              Next <ChevronRight className="h-4 w-4" aria-hidden />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
