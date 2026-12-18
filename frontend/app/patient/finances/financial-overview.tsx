"use client";

import Link from "next/link";
import { PageHeader } from "@/components/portal/page-header";
import { PortalSection } from "@/components/portal/portal-section";
import { RequestState } from "@/components/portal/request-state";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useApiResource } from "@/hooks/use-api-resource";
import type { FinancialSummary } from "@/lib/patient-api-types";
import { formatDate, formatMoney } from "@/lib/portal-format";

function Amounts({ entries, currency }: { entries: ReadonlyArray<readonly [string, number]>; currency: string }) {
  return (
    <dl className="divide-y divide-border">
      {entries.map(([label, amount]) => (
        <div key={label} className="flex flex-wrap justify-between gap-x-3 gap-y-1 py-2.5 text-sm">
          <dt className="text-muted-foreground">{label}</dt>
          <dd className="font-medium tabular-nums">{formatMoney(amount, currency)}</dd>
        </div>
      ))}
    </dl>
  );
}

function FinanceDetails({ data }: { data: FinancialSummary }) {
  const { currency, upcoming_payment: nextPayment } = data;
  const postedPercent = data.total_cost_cents
    ? Math.min(100, Math.round(100 * data.total_paid_cents / data.total_cost_cents))
    : 0;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <PortalSection title="Understanding your balance" className="lg:col-span-2">
        <dl className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg bg-primary-soft p-4">
            <dt className="text-sm font-semibold text-primary-text">Estimated patient balance</dt>
            <dd className="mt-1">
              <span className="text-2xl font-semibold tabular-nums">{formatMoney(data.estimated_patient_balance_cents, currency)}</span>
              <p className="mt-1 text-sm leading-relaxed">What you may owe after the remaining {formatMoney(data.estimated_insurance_remaining_cents, currency)} insurance estimate is applied.</p>
            </dd>
          </div>
          <div className="rounded-lg border p-4">
            <dt className="text-sm font-semibold">Balance after posted payments</dt>
            <dd className="mt-1">
              <span className="text-2xl font-semibold tabular-nums">{formatMoney(data.outstanding_balance_cents, currency)}</span>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{formatMoney(data.total_cost_cents, currency)} treatment cost less {formatMoney(data.total_paid_cents, currency)} in posted payments.</p>
            </dd>
          </div>
        </dl>
        {nextPayment && (
          <p className="mt-4 text-sm"><strong>Next planned payment:</strong> {formatMoney(nextPayment.amount_cents, currency)} on <time dateTime={nextPayment.due_on}>{formatDate(nextPayment.due_on)}</time>.</p>
        )}
      </PortalSection>
      <PortalSection title="Insurance">
        {data.insurance_plan_name && <p className="mb-2 text-sm font-medium">{data.insurance_plan_name}</p>}
        <Amounts currency={currency} entries={[
          ["Estimated total coverage", data.estimated_insurance_coverage_cents],
          ["Confirmed insurance payments", data.insurance_paid_cents],
          ["Remaining estimated contribution", data.estimated_insurance_remaining_cents],
        ]} />
        <p className="mt-3 text-sm text-muted-foreground">The patient balance estimate assumes the remaining insurer contribution is paid.</p>
        <Link href="/patient/documents" className="mt-2 inline-flex min-h-11 items-center text-sm text-secondary underline underline-offset-4">View insurance documents</Link>
      </PortalSection>
      <PortalSection title="Treatment cost breakdown">
        <p className="mb-2 text-sm font-medium">{postedPercent}% of treatment cost paid</p>
        <Progress value={postedPercent} aria-label="Treatment cost paid" className="mb-3" />
        <p className="mb-2 text-sm text-muted-foreground">Estimated total patient responsibility: {formatMoney(data.estimated_patient_responsibility_cents, currency)}.</p>
        {data.charges.length > 0
          ? <Amounts currency={currency} entries={data.charges.map((item) => [item.description, item.amount_cents])} />
          : <p className="text-sm text-muted-foreground">No treatment charges have been posted.</p>}
      </PortalSection>
      <PortalSection title="Payment history" className="lg:col-span-2">
        {data.payments.length > 0 ? (
          <ul className="divide-y divide-border">
            {data.payments.map((payment) => (
              <li key={payment.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
                <div>
                  <p className="text-sm font-medium">{payment.description}</p>
                  <time className="text-sm text-muted-foreground" dateTime={payment.posted_on}>{formatDate(payment.posted_on)}</time>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={payment.payer === "insurance" ? "info" : "neutral"}>{payment.payer === "insurance" ? "Insurance" : "Patient"}</Badge>
                  <span className="text-sm font-semibold tabular-nums">{formatMoney(payment.amount_cents, currency)}</span>
                </div>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted-foreground">No posted payments.</p>}
      </PortalSection>
    </div>
  );
}

export function FinancialOverview() {
  const { state, retry } = useApiResource("/api/patient/finances");

  return (
    <>
      <PageHeader title="Finances" description="Review treatment costs, insurance estimates, and posted payments." aside={<Badge>Sample data</Badge>} />
      {state.status === "success" ? <FinanceDetails data={state.data} /> : <RequestState failed={state.status === "error"} label="finances" retry={retry} />}
    </>
  );
}
