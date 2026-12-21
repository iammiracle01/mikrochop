"use client"

import { useState } from "react"
import { Star, CheckCircle2, Loader2, X } from "lucide-react"
import { useSubmitReview } from "@/lib/hooks/use-store"

interface Props {
  open:     boolean
  onClose:  () => void
  tenantId: string
  orderId:  string
  placeName: string
}

export function ReviewDialog({ open, onClose, tenantId, orderId, placeName }: Props) {
  const [rating, setRating]   = useState(0)
  const [hovered, setHovered] = useState(0)
  const [comment, setComment] = useState("")
  const { submit, loading, error, done } = useSubmitReview()

  if (!open) return null

  const handleSubmit = async () => {
    if (rating === 0) return
    await submit({ tenantId, orderId, rating, comment: comment.trim() || undefined })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={!loading ? onClose : undefined}
      />

      {/* Sheet */}
      <div className="relative w-full max-w-md rounded-2xl bg-card ring-1 ring-border/50 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-border/40">
          <div>
            <h2 className="font-display text-base font-bold tracking-tight text-foreground">
              Rate your experience
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">{placeName}</p>
          </div>
          {!loading && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              <X size={15} />
            </button>
          )}
        </div>

        {done ? (
          <div className="flex flex-col items-center gap-3 px-5 py-10">
            <CheckCircle2 size={44} className="text-success" strokeWidth={1.5} />
            <p className="font-display font-bold text-foreground">Thanks for your review!</p>
            <p className="text-sm text-muted-foreground text-center">
              Your feedback helps others discover great places.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:brightness-110 transition-all"
            >
              Done
            </button>
          </div>
        ) : (
          <div className="px-5 py-5 space-y-5">
            {/* Star picker */}
            <div className="flex flex-col items-center gap-3">
              <div className="flex gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onMouseEnter={() => setHovered(n)}
                    onMouseLeave={() => setHovered(0)}
                    onClick={() => setRating(n)}
                    className="transition-transform hover:scale-110 active:scale-95"
                  >
                    <Star
                      size={36}
                      strokeWidth={1.5}
                      className={
                        n <= (hovered || rating)
                          ? "fill-amber-400 text-amber-400"
                          : "text-border fill-transparent"
                      }
                    />
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground h-4">
                {rating === 1 && "Poor"}
                {rating === 2 && "Fair"}
                {rating === 3 && "Good"}
                {rating === 4 && "Very good"}
                {rating === 5 && "Excellent!"}
              </p>
            </div>

            {/* Comment */}
            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                Comment <span className="text-muted-foreground font-normal">(optional)</span>
              </label>
              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder="What did you enjoy? Any suggestions?"
                className="w-full rounded-xl bg-secondary px-3.5 py-3 text-sm text-foreground placeholder:text-muted-foreground ring-1 ring-border/40 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
              />
              <p className="mt-1 text-right text-[10px] text-muted-foreground">
                {comment.length}/500
              </p>
            </div>

            {error && (
              <p className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleSubmit}
              disabled={rating === 0 || loading}
              className="w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {loading && <Loader2 size={14} className="animate-spin" />}
              Submit review
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
