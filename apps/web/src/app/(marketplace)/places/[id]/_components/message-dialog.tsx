"use client"

import { useState } from "react"
import { X, CheckCircle2, Loader2, Send } from "lucide-react"
import { useSendMessage } from "@/lib/hooks/use-store"

interface Props {
  open:      boolean
  onClose:   () => void
  placeName: string
  slug:      string
  defaultName?:  string
  defaultEmail?: string
}

export function MessageDialog({
  open, onClose, placeName, slug, defaultName = "", defaultEmail = "",
}: Props) {
  const [name, setName]       = useState(defaultName)
  const [email, setEmail]     = useState(defaultEmail)
  const [message, setMessage] = useState("")
  const { submit, loading, error, done, reset } = useSendMessage(slug)

  if (!open) return null

  const handleClose = () => {
    if (loading) return
    reset()
    setMessage("")
    onClose()
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !email.trim() || !message.trim()) return
    await submit({
      senderName:  name.trim(),
      senderEmail: email.trim(),
      subject:     `Message for ${placeName}`,
      message:     message.trim(),
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center p-4">
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={handleClose}
      />

      <div className="relative w-full max-w-md rounded-2xl bg-card ring-1 ring-border/50 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-border/40">
          <div>
            <h2 className="font-display text-base font-bold tracking-tight text-foreground">
              Message {placeName}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Ask about the menu, hours, or anything else
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="rounded-full p-1.5 text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors disabled:opacity-50"
          >
            <X size={15} />
          </button>
        </div>

        {done ? (
          <div className="flex flex-col items-center gap-3 px-5 py-10">
            <CheckCircle2 size={44} className="text-success" strokeWidth={1.5} />
            <p className="font-display font-bold text-foreground">Message sent!</p>
            <p className="text-sm text-muted-foreground text-center">
              {placeName} will get back to you soon.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="mt-2 rounded-full bg-primary px-5 py-2 text-xs font-semibold text-primary-foreground hover:brightness-110 transition-all"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="px-5 py-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  Your name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="Ada Okonkwo"
                  className="w-full rounded-xl bg-secondary px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground ring-1 ring-border/40 focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-foreground mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  placeholder="ada@email.com"
                  className="w-full rounded-xl bg-secondary px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted-foreground ring-1 ring-border/40 focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-foreground mb-1.5">
                Message
              </label>
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
                required
                maxLength={1000}
                placeholder={`Hi ${placeName}, I'd like to ask about…`}
                className="w-full rounded-xl bg-secondary px-3.5 py-3 text-sm text-foreground placeholder:text-muted-foreground ring-1 ring-border/40 focus:outline-none focus:ring-2 focus:ring-primary/50 resize-none"
              />
              <p className="mt-1 text-right text-[10px] text-muted-foreground">
                {message.length}/1000
              </p>
            </div>

            {error && (
              <p className="rounded-xl bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || !name.trim() || !email.trim() || !message.trim()}
              className="w-full rounded-full bg-primary py-2.5 text-sm font-semibold text-primary-foreground shadow-[0_2px_5px_-1px_rgba(0,0,0,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {loading
                ? <Loader2 size={14} className="animate-spin" />
                : <Send size={13} strokeWidth={2.25} />
              }
              Send message
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
