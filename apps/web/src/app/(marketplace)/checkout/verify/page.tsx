"use client"

import { Suspense, useEffect, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react"
import { Navbar } from "../../components/navbar"
import { storeApi } from "@/lib/api/tenant-api"

function VerifyContent() {
  const router = useRouter()
  const params = useSearchParams()
  const [status, setStatus] = useState<"verifying" | "success" | "failed">("verifying")
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current) return
    ran.current = true

    const reference = params.get("reference") ?? params.get("trxref")
    const slug = params.get("slug")
    const orderId = params.get("orderId")

    if (!reference || !slug || !orderId) {
      setStatus("failed")
      setErrorMsg("Missing payment reference. Please check your orders page.")
      return
    }

    storeApi
      .verifyPayment(slug, reference)
      .then((res) => {
        if (res?.settled) {
          setStatus("success")
          setTimeout(() => {
            router.replace(`/orders/${orderId}?paid=true`)
          }, 1500)
        } else {
          setStatus("failed")
          setErrorMsg(res?.reason ?? "Payment could not be confirmed.")
        }
      })
      .catch((err) => {
        setStatus("failed")
        setErrorMsg(
          err?.response?.data?.message ??
            err?.message ??
            "Something went wrong verifying your payment.",
        )
      })
  }, [params, router])

  return (
    <div className="mx-auto w-full max-w-sm rounded-2xl bg-card p-8 text-center ring-1 ring-border/50 shadow-[0_2px_8px_-2px_rgba(0,0,0,0.06)]">
      {status === "verifying" && (
        <>
          <Loader2 size={32} className="mx-auto animate-spin text-foreground/50" />
          <h2 className="mt-4 font-display text-lg font-bold tracking-tight text-foreground">
            Confirming payment…
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Please wait while we verify your payment.
          </p>
        </>
      )}

      {status === "success" && (
        <>
          <CheckCircle2 size={32} className="mx-auto text-success" strokeWidth={1.75} />
          <h2 className="mt-4 font-display text-lg font-bold tracking-tight text-foreground">
            Payment confirmed!
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Redirecting you to your order…
          </p>
        </>
      )}

      {status === "failed" && (
        <>
          <AlertCircle size={32} className="mx-auto text-destructive" strokeWidth={1.75} />
          <h2 className="mt-4 font-display text-lg font-bold tracking-tight text-foreground">
            Payment verification failed
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{errorMsg}</p>
          <button
            type="button"
            onClick={() => router.push("/orders")}
            className="mt-5 inline-flex items-center gap-1 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground"
          >
            View my orders
          </button>
        </>
      )}
    </div>
  )
}

export default function CheckoutVerifyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <div className="flex flex-1 items-center justify-center pt-14">
        <Suspense
          fallback={
            <div className="mx-auto w-full max-w-sm rounded-2xl bg-card p-8 text-center ring-1 ring-border/50">
              <Loader2 size={32} className="mx-auto animate-spin text-foreground/50" />
            </div>
          }
        >
          <VerifyContent />
        </Suspense>
      </div>
    </div>
  )
}
