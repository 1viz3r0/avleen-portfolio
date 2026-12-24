import { useEffect, useMemo, useRef, useState } from 'react'
import { AlertCircle, ArrowUpRight, CheckCircle2, Mail, MapPin, Phone } from 'lucide-react'

import { Reveal } from '@/components/Reveal'
import { SectionHeading } from '@/components/SectionHeading'
import { InteractiveHoverButton } from '@/components/ui/interactive-hover-button'
import { identity, links } from '@/data/content'

/**
 * Contact. Client-side validated form with real delivery through FormSubmit's
 * form endpoint — no account or API key, messages land directly in the inbox.
 * The browser posts the form natively into a hidden iframe (the endpoint's
 * AJAX API currently returns 500, and native posts need no CORS at all).
 * Any custom endpoint lives in `VITE_CONTACT_ENDPOINT` (`.env`, gitignored),
 * never in source. If delivery hangs, the visitor gets the exact message
 * pre-filled in their own mail client, so nothing is lost.
 */

type Errors = Partial<Record<'name' | 'email' | 'message', string>>
type Status = 'idle' | 'sending' | 'sent' | 'error'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

/* Default: FormSubmit delivers to identity.email. Override with
 * VITE_CONTACT_ENDPOINT in `.env` (e.g. your own form endpoint). */
const CONTACT_ENDPOINT =
  (import.meta.env.VITE_CONTACT_ENDPOINT as string | undefined)?.trim() ||
  `https://formsubmit.co/${identity.email}`

const EMPTY = { name: '', email: '', subject: '', message: '' }

function validate(values: { name: string; email: string; message: string }): Errors {
  const errors: Errors = {}
  if (values.name.trim().length < 2) errors.name = 'Please add your name (at least 2 characters).'
  if (!EMAIL_RE.test(values.email.trim())) errors.email = 'Please add a valid email address.'
  if (values.message.trim().length < 20)
    errors.message = 'A few more words would help — at least 20 characters.'
  return errors
}

export function Contact() {
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [touched, setTouched] = useState(false)
  const [status, setStatus] = useState<Status>('idle')
  const pending = useRef(false)

  const update = (field: keyof typeof values) => (value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }))
    if (status === 'error') setStatus('idle')
    if (touched) setErrors(validate({ ...values, [field]: value }))
  }

  /* --- helpers ---------------------------------------------------------- */

  const composeHref = useMemo(() => {
    const subject = encodeURIComponent(values.subject.trim() || `Website contact — ${values.name.trim() || 'hello'}`)
    const body = encodeURIComponent(
      `${values.message.trim()}\n\n—\n${values.name.trim()}\n${values.email.trim()}\n(Prefilled by the site contact form)`,
    )
    return `mailto:${identity.email}?subject=${subject}&body=${body}`
  }, [values])

  /* Native POST: validate, then let the browser submit into the hidden
     iframe. Its load event means the endpoint answered. */
  const onSubmit = (e: React.FormEvent) => {
    setTouched(true)
    const errs = validate(values)
    setErrors(errs)
    if (Object.keys(errs).length > 0 || status === 'sending') {
      e.preventDefault()
      return
    }
    pending.current = true
    setStatus('sending')
  }

  const onSinkLoad = () => {
    if (!pending.current) return // initial about:blank load
    pending.current = false
    setStatus('sent')
    setValues(EMPTY)
    setTouched(false)
    setErrors({})
  }

  /* If the endpoint never answers, fall back to the mailto path. */
  useEffect(() => {
    if (status !== 'sending') return
    const timer = setTimeout(() => {
      if (!pending.current) return
      pending.current = false
      setStatus('error')
    }, 90000)
    return () => clearTimeout(timer)
  }, [status])

  const reset = () => {
    setStatus('idle')
    setValues(EMPTY)
    setTouched(false)
    setErrors({})
  }

  return (
    <div id="contact" className="border-t border-line bg-surface/40">
      <div className="mx-auto max-w-6xl px-5 py-24 sm:px-8">
        <SectionHeading
          index="07"
          eyebrow="Contact"
          title="Let's talk security"
          lede="Remote work, interesting technical projects, or a security question worth investigating — the door is open."
        />

        <div className="mt-12 grid gap-x-14 gap-y-12 md:grid-cols-12">
          {/* Facts */}
          <div className="flex flex-col gap-8 md:col-span-5">
            <Reveal className="flex flex-col gap-6">
              <div className="flex items-start gap-4">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-accent">
                  <Mail className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <span className="eyebrow block text-faint">Email</span>
                  <a href={`mailto:${identity.email}`} className="ink-link mt-1 inline-block break-all text-sm">
                    {identity.email}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-accent">
                  <Phone className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <span className="eyebrow block text-faint">Phone</span>
                  <a href={links.phone.href} className="ink-link mt-1 inline-block text-sm">
                    {identity.phone}
                  </a>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-accent">
                  <MapPin className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <span className="eyebrow block text-faint">Location</span>
                  <span className="mt-1 block text-sm text-muted">{identity.location}</span>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                <div>
                  <span className="eyebrow block text-faint">Availability</span>
                  <span className="mt-1 block max-w-xs text-sm text-muted">{identity.availabilityLine}</span>
                </div>
              </div>
            </Reveal>
          </div>

          {/* Form / sent state */}
          <div className="md:col-span-7">
            {status === 'sent' ? (
              <div role="status" className="flex h-full flex-col justify-center border border-line p-8">
                <p className="flex items-start gap-3 font-display text-2xl leading-snug text-foreground">
                  <CheckCircle2 className="mt-1 size-5 shrink-0 text-accent" aria-hidden="true" />
                  Message sent.
                </p>
                <p className="mt-4 max-w-lg text-[1rem] leading-relaxed text-muted">
                  It is on its way to {identity.email} — replies go straight to the address you
                  gave. If this is the very first message sent through this form, the inbox gets a
                  one-time activation link first; one click and every later message arrives
                  automatically.
                </p>
                <button
                  type="button"
                  onClick={reset}
                  className="mt-8 inline-flex w-fit items-center gap-2 rounded-full border border-accent bg-accent px-7 py-3.5 font-mono text-[0.7rem] uppercase tracking-[0.18em] text-accent-ink transition-transform hover:scale-[1.02]"
                >
                  Send another message
                  <ArrowUpRight className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <form
                action={CONTACT_ENDPOINT}
                method="POST"
                target="contact-sink"
                onSubmit={onSubmit}
                noValidate
                aria-label="Contact form"
                className="flex flex-col gap-6"
              >
                <p className="font-mono text-[0.75rem] uppercase tracking-[0.18em] text-faint">
                  Validates in place · delivered straight to my inbox
                </p>

                <input type="hidden" name="_subject" value={`Portfolio contact — ${values.subject.trim() || values.name.trim() || 'new message'}`} />
                <input type="hidden" name="_template" value="table" />
                <input type="hidden" name="_captcha" value="false" />
                <input type="text" name="_honey" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />

                {status === 'error' ? (
                  <div
                    role="alert"
                    className="flex items-start gap-3 border border-accent/40 bg-accent/5 px-4 py-3 text-sm text-muted"
                  >
                    <AlertCircle className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden="true" />
                    <p>
                      The message did not go through. Nothing was lost —{' '}
                      <a id="compose-email-link" href={composeHref} className="ink-link text-foreground">
                        send it from your email app
                      </a>{' '}
                      instead, or try again below.
                    </p>
                  </div>
                ) : null}

                <div className="grid gap-6 sm:grid-cols-2">
                  <Field
                    id="contact-name"
                    name="name"
                    label="Name"
                    value={values.name}
                    onChange={update('name')}
                    error={touched ? errors.name : undefined}
                    placeholder="Your name"
                    autoComplete="name"
                  />
                  <Field
                    id="contact-email"
                    name="email"
                    label="Email"
                    type="email"
                    value={values.email}
                    onChange={update('email')}
                    error={touched ? errors.email : undefined}
                    placeholder="you@domain.com"
                    autoComplete="email"
                  />
                </div>
                <Field
                  id="contact-subject"
                  name="subject"
                  label="Subject"
                  isOptional
                  value={values.subject}
                  onChange={update('subject')}
                  placeholder="What is this about?"
                />
                <Field
                  id="contact-message"
                  name="message"
                  label="Message"
                  isTextarea
                  value={values.message}
                  onChange={update('message')}
                  error={touched ? errors.message : undefined}
                  placeholder="Projects, roles, research, questions — anything technical and interesting."
                />

                <div className="flex flex-wrap items-center gap-6">
                  <InteractiveHoverButton
                    type="submit"
                    disabled={status === 'sending'}
                    aria-busy={status === 'sending'}
                    className="rounded-full border-accent bg-accent px-7 py-3.5 font-mono text-[0.75rem] uppercase tracking-[0.12em] text-accent-ink disabled:cursor-wait disabled:opacity-60"
                  >
                    {status === 'sending' ? 'Sending…' : 'Send message'}
                  </InteractiveHoverButton>
                  <a href={`mailto:${identity.email}`} className="ink-link text-sm">
                    Or email directly: {identity.email}
                  </a>
                </div>
              </form>
            )}
            {/* Hidden target for the native POST — no CORS, no fetch. */}
            <iframe
              name="contact-sink"
              title="Contact form delivery"
              className="hidden"
              onLoad={onSinkLoad}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */

function Field({
  id,
  name,
  label,
  value,
  onChange,
  error,
  isTextarea,
  isOptional,
  placeholder,
  autoComplete,
  type,
  className,
}: {
  id: string
  name: string
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  isTextarea?: boolean
  isOptional?: boolean
  placeholder?: string
  autoComplete?: string
  type?: 'text' | 'email'
  className?: string
}) {
  const commonProps = {
    id,
    name,
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
    placeholder,
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? `${id}-error` : undefined,
    autoComplete,
  }

  return (
    <p className={`flex flex-col gap-2 ${className ?? ''}`}>
      <label htmlFor={id} className="eyebrow flex items-baseline justify-between text-muted">
        {label}
        {isOptional ? <span className="text-[0.6rem] text-faint">(optional)</span> : null}
      </label>
      {isTextarea ? (
        <textarea
          {...commonProps}
          rows={6}
          className="resize-y rounded-none border border-line bg-background px-4 py-3 text-foreground placeholder:text-faint focus:border-accent focus:outline-none"
        />
      ) : (
        <input
          {...commonProps}
          type={type ?? 'text'}
          className="h-12 rounded-none border border-line bg-background px-4 text-foreground placeholder:text-faint focus:border-accent focus:outline-none"
        />
      )}
      {error ? (
        <span id={`${id}-error`} className="flex items-center gap-1.5 text-[0.8rem] text-accent">
          <AlertCircle className="size-3.5" aria-hidden="true" />
          {error}
        </span>
      ) : null}
    </p>
  )
}
