"use client";

import { useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";

import { DiamondMarker } from "@/components/ui/DiamondMarker";
import { HairlineRule } from "@/components/ui/HairlineRule";
import { MaskedText } from "@/components/ui/MaskedText";
import {
  TurnstileWidget,
  type TurnstileWidgetHandle,
} from "@/components/ui/TurnstileWidget";
import { brand } from "@/content/brand";
import { ENQUIRY_NATURE_OPTIONS } from "@/content/enquiry";
import { lifestyleImages, brandImages, logos } from "@/content/images";
import {
  ENQUIRY_FIELD_ORDER,
  ENQUIRY_LIMITS,
  validateEnquiryFields,
  type EnquiryFieldErrors,
} from "@/lib/enquiry-validation";

const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? "";

const fieldBase =
  "w-full border-0 border-b bg-transparent pb-3 text-base font-light text-off-white outline-none transition-[border-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:ring-0";

const fieldBorderDefault = {
  borderBottomColor: `color-mix(in srgb, ${brand.colors.gold} 20%, transparent)`,
} as const;

const fieldBorderError = {
  borderBottomColor: brand.colors.roseGold,
} as const;

const labelClass =
  "mb-3 block font-[family-name:var(--font-body)] text-xs font-light uppercase tracking-[0.14em] text-muted-blue";

type FieldErrors = EnquiryFieldErrors & { form?: string };

export function EnquiryPageContent() {
  const formId = useId();
  const turnstileRef = useRef<TurnstileWidgetHandle>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [mapLoaded, setMapLoaded] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);

  /** Show errors and move focus to the first field that needs attention. */
  const showErrors = useCallback((next: FieldErrors) => {
    setErrors(next);
    const first = ENQUIRY_FIELD_ORDER.find((name) => next[name]);
    if (first) {
      const el = formRef.current?.elements.namedItem(first);
      if (el instanceof HTMLElement) el.focus();
    }
  }, []);

  // The form unmounts on success; without this, focus would fall to <body>.
  useEffect(() => {
    if (submitted) successRef.current?.focus();
  }, [submitted]);

  const clearFieldError = useCallback((field: keyof FieldErrors) => {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const onSubmit = useCallback(async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const form = e.currentTarget;
    const data = new FormData(form);
    const payload = {
      name: String(data.get("name") ?? ""),
      email: String(data.get("email") ?? ""),
      phone: String(data.get("phone") ?? ""),
      nature: String(data.get("nature") ?? ""),
      message: String(data.get("message") ?? ""),
    };
    const company = String(data.get("company") ?? "");

    const clientErrors = validateEnquiryFields(payload);
    if (TURNSTILE_SITE_KEY && !turnstileRef.current?.getToken()) {
      clientErrors.turnstile = "Please complete the security check.";
    }

    if (Object.keys(clientErrors).length > 0) {
      showErrors(clientErrors);
      return;
    }

    setErrors({});
    setSubmitting(true);

    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          company,
          turnstileToken: turnstileRef.current?.getToken() ?? undefined,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        fields?: EnquiryFieldErrors;
        ok?: boolean;
      };

      if (!res.ok) {
        /*
         * Field errors come back keyed by field. Anything else (delivery
         * failure, rate limit) is a form-level message — never guessed onto a
         * field from its wording.
         */
        const apiFields = json.fields ?? {};
        showErrors({
          ...apiFields,
          form:
            Object.keys(apiFields).length === 0
              ? (json.error ??
                "We could not send your enquiry. Please email concierge@skyluxxe.ae directly.")
              : undefined,
        });
        turnstileRef.current?.reset();
        return;
      }

      setSubmitted(true);
      window.gtag?.("event", "generate_lead", { form: "enquiry" });
      form.reset();
      turnstileRef.current?.reset();
    } catch {
      setErrors({
        form: "We could not send your enquiry. Please email concierge@skyluxxe.ae directly.",
      });
      turnstileRef.current?.reset();
    } finally {
      setSubmitting(false);
    }
  }, [showErrors]);

  return (
    <article
      aria-labelledby={`${formId}-heading`}
      className="min-h-screen"
      style={{ backgroundColor: brand.colors.navy }}
    >
      <div className="grid min-h-screen grid-cols-1 md:grid-cols-12">
        <div className="relative hidden md:col-span-5 md:block lg:col-span-5">
          <div className="sticky top-0 h-screen">
            <Image
              src={lifestyleImages.chauffeurArrivalDaylight}
              alt="A chauffeur holding the car door for two guests arriving at a residence"
              fill
              className="object-cover"
              sizes="45vw"
              priority
            />
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(to left, ${brand.colors.navy} 0%, rgba(13,27,42,0.3) 25%, transparent 60%)`,
              }}
            />
          </div>
        </div>

        <div className="relative aspect-[2/1] w-full md:hidden">
          <Image
            src={lifestyleImages.chauffeurArrivalDaylight}
            alt="A chauffeur holding the car door for two guests arriving at a residence"
            fill
            className="object-cover"
            sizes="100vw"
            priority
          />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(to top, ${brand.colors.navy} 0%, rgba(13,27,42,0.4) 50%, transparent 100%)`,
            }}
          />
        </div>

        {/*
          Phones reorder this column with `order-*`: heading, one-tap contact,
          the form, then the desk details. On a phone the form is the point of
          the page and was three screens down.
        */}
        <div className="flex flex-col justify-center px-[var(--gutter-x)] pt-10 pb-16 md:col-span-7 md:px-16 md:py-20 lg:col-span-7 lg:px-24">
          <header className="max-w-[560px] max-md:order-1">
            <Link href="/" className="mb-8 hidden md:mb-10 md:inline-block">
              <Image
                src={logos.monogramRoseGold}
                alt="Skyluxxe"
                width={112}
                height={124}
                className="h-[4.5rem] w-auto object-contain sm:h-20 md:h-24"
                priority
              />
            </Link>

            <div className="mb-6 flex items-center gap-3 md:mb-8">
              <DiamondMarker size="md" />
            </div>

            <MaskedText as="h1" className="inline-block" id={`${formId}-heading`}>
              <span className="block font-[family-name:var(--font-display)] text-[clamp(2.25rem,5vw,3.25rem)] font-normal tracking-tight text-off-white">
                Private Enquiry
              </span>
            </MaskedText>

            <p className="mt-4 max-w-md font-[family-name:var(--font-serif)] text-lg italic leading-relaxed text-off-white/90 md:mt-6 md:text-xl">
              Every Skyluxxe relationship begins with a confidential conversation.
            </p>

            <div className="mt-8 hidden max-w-sm md:block">
              <HairlineRule accent="gold" />
            </div>
          </header>

          {/* Phones only: reach the desk in one tap, before any typing. */}
          <div className="mt-8 grid grid-cols-3 gap-2 max-md:order-2 md:hidden">
            {[
              { href: brand.contact.whatsAppUrl, label: "WhatsApp", external: true },
              { href: `tel:${brand.contact.phoneTel}`, label: "Call", external: false },
              { href: `mailto:${brand.contact.email}`, label: "Email", external: false },
            ].map((action) => (
              <a
                key={action.label}
                href={action.href}
                {...(action.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="flex min-h-[48px] items-center justify-center border border-white/15 font-[family-name:var(--font-body)] text-[11px] uppercase tracking-[0.16em] text-off-white active:border-[#DFA293] active:text-[#DFA293]"
              >
                {action.label}
              </a>
            ))}
          </div>
          <p className="mt-8 font-[family-name:var(--font-body)] text-xs font-light uppercase tracking-[0.14em] text-muted-blue max-md:order-2 md:hidden">
            Or write to us
          </p>

          <div className="mt-14 grid max-w-[560px] grid-cols-1 gap-10 max-md:order-4 max-md:border-t max-md:border-white/[0.08] max-md:pt-10 md:mt-12 md:gap-12">
            <section aria-labelledby={`${formId}-office`}>
              <h2
                id={`${formId}-office`}
                className="font-[family-name:var(--font-body)] text-xs font-light uppercase tracking-[0.14em] text-muted-blue"
              >
                Concierge desk
              </h2>
              <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-10">
                <div className="space-y-4 font-[family-name:var(--font-body)] text-base font-light leading-relaxed text-off-white/90">
                  <p className="font-[family-name:var(--font-display)] text-xl text-off-white">
                    {brand.office.name}
                  </p>
                  {brand.office.addressLines.map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                  <p>
                    <a
                      href={`tel:${brand.contact.phoneTel}`}
                      className="text-[#DFA293] transition-opacity hover:opacity-85"
                    >
                      {brand.contact.phone}
                    </a>
                  </p>
                  <p>
                    <a
                      href={brand.contact.whatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#DFA293] transition-opacity hover:opacity-85"
                    >
                      WhatsApp · {brand.contact.phone}
                    </a>
                  </p>
                  <p>
                    <a
                      href={`mailto:${brand.contact.email}`}
                      className="text-[#DFA293] transition-opacity hover:opacity-85"
                    >
                      {brand.contact.email}
                    </a>
                  </p>
                  <p className="text-sm text-muted-blue">{brand.office.hoursLine}</p>
                  <p className="text-sm text-muted-blue">{brand.office.hoursNote}</p>
                  <p className="text-sm text-muted-blue/80">{brand.contact.urgentLine}</p>
                </div>
                <div className="min-h-[200px] overflow-hidden rounded-sm border border-white/[0.08] bg-[#162235]">
                  {mapLoaded ? (
                    <iframe
                      title="Map — Skyluxxe, Al Khazna Tower, Abu Dhabi"
                      src={brand.office.mapEmbedUrl}
                      className="h-[220px] w-full border-0 md:h-full md:min-h-[240px]"
                      loading="lazy"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    /*
                     * Google Maps sets its own cookies, so it only loads when
                     * the visitor asks for it.
                     */
                    <div className="flex h-[220px] flex-col items-center justify-center gap-4 px-6 text-center md:h-full md:min-h-[240px]">
                      <p className="font-[family-name:var(--font-body)] text-sm font-light leading-relaxed text-muted-blue">
                        The map is provided by Google and sets its own cookies.
                      </p>
                      <button
                        type="button"
                        onClick={() => setMapLoaded(true)}
                        className="inline-flex min-h-[44px] items-center border border-[#DFA293] px-5 font-[family-name:var(--font-body)] text-xs uppercase tracking-[0.14em] text-off-white transition-colors hover:bg-[#DFA293] hover:text-[#0D1B2A]"
                      >
                        Show map
                      </button>
                      <a
                        href="https://www.google.com/maps/search/?api=1&query=Al+Khazna+Tower,+Najdah+Street,+Abu+Dhabi"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-[family-name:var(--font-serif)] text-sm italic text-[#DFA293] underline-offset-4 hover:underline"
                      >
                        Open in Google Maps
                      </a>
                    </div>
                  )}
                </div>
              </div>
            </section>

            <div className="relative hidden aspect-[21/9] w-full overflow-hidden rounded-sm md:block">
              <Image
                src={lifestyleImages.terminalCorridorEscort}
                alt="A greeter escorting two travellers through a private terminal corridor."
                fill
                className="object-cover"
                sizes="(max-width: 767px) 100vw, 55vw"
              />
              <div
                className="absolute inset-0 bg-gradient-to-r from-[#0D1B2A]/80 to-transparent"
                aria-hidden
              />
            </div>
          </div>

          <div className="mt-6 max-w-[560px] max-md:order-3 md:mt-12">
            {submitted ? (
              <div
                ref={successRef}
                tabIndex={-1}
                role="status"
                className="block outline-none"
              >
                <div className="mb-8 flex">
                  <DiamondMarker size="sm" color="gold" />
                </div>
                <p className="font-[family-name:var(--font-body)] text-base font-light leading-relaxed text-off-white">
                  Thank you. Your enquiry has been received. A member of our team will respond within
                  twenty-four hours on business days.
                </p>
                <p className="mt-6 font-[family-name:var(--font-body)] text-sm font-light text-muted-blue">
                  All communications are held in strict confidence.
                </p>
              </div>
            ) : (
              <form
                id={`${formId}-form`}
                className="flex flex-col gap-9 md:gap-14"
                ref={formRef}
                onSubmit={onSubmit}
                noValidate
              >
                {/* Honeypot — hidden from people and assistive tech; bots fill it. */}
                <div aria-hidden className="absolute left-[-9999px] h-px w-px overflow-hidden">
                  <label>
                    Company
                    <input type="text" name="company" tabIndex={-1} autoComplete="off" />
                  </label>
                </div>

                {errors.form ? (
                  <p
                    role="alert"
                    className="font-[family-name:var(--font-body)] text-sm text-[#DFA293]"
                  >
                    {errors.form}
                  </p>
                ) : null}

                <div>
                  <label className={labelClass} htmlFor={`${formId}-name`}>
                    Full Name
                  </label>
                  <input
                    id={`${formId}-name`}
                    name="name"
                    type="text"
                    autoComplete="name"
                    maxLength={ENQUIRY_LIMITS.name}
                    required
                    aria-invalid={!!errors.name}
                    aria-describedby={errors.name ? `${formId}-name-error` : undefined}
                    onInput={() => clearFieldError("name")}
                    className={`${fieldBase} focus:border-rose-gold`}
                    style={errors.name ? fieldBorderError : fieldBorderDefault}
                  />
                  {errors.name ? (
                    <p id={`${formId}-name-error`} className="mt-2 text-sm text-[#DFA293]">
                      {errors.name}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label className={labelClass} htmlFor={`${formId}-email`}>
                    Email Address
                  </label>
                  <input
                    id={`${formId}-email`}
                    name="email"
                    type="email"
                    autoComplete="email"
                    inputMode="email"
                    maxLength={ENQUIRY_LIMITS.email}
                    required
                    aria-invalid={!!errors.email}
                    aria-describedby={errors.email ? `${formId}-email-error` : undefined}
                    onInput={() => clearFieldError("email")}
                    className={`${fieldBase} focus:border-rose-gold`}
                    style={errors.email ? fieldBorderError : fieldBorderDefault}
                  />
                  {errors.email ? (
                    <p id={`${formId}-email-error`} className="mt-2 text-sm text-[#DFA293]">
                      {errors.email}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label className={labelClass} htmlFor={`${formId}-phone`}>
                    Phone <span className="normal-case tracking-normal text-muted-blue/70">(optional)</span>
                  </label>
                  <input
                    id={`${formId}-phone`}
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    maxLength={ENQUIRY_LIMITS.phone}
                    aria-invalid={!!errors.phone}
                    aria-describedby={errors.phone ? `${formId}-phone-error` : undefined}
                    onInput={() => clearFieldError("phone")}
                    className={`${fieldBase} focus:border-rose-gold`}
                    style={errors.phone ? fieldBorderError : fieldBorderDefault}
                  />
                  {errors.phone ? (
                    <p id={`${formId}-phone-error`} className="mt-2 text-sm text-[#DFA293]">
                      {errors.phone}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label className={labelClass} htmlFor={`${formId}-nature`}>
                    Nature of Enquiry
                  </label>
                  <div className="relative">
                    <select
                      id={`${formId}-nature`}
                      name="nature"
                      required
                      defaultValue=""
                      aria-invalid={!!errors.nature}
                      aria-describedby={errors.nature ? `${formId}-nature-error` : undefined}
                      onChange={() => clearFieldError("nature")}
                      className={`${fieldBase} cursor-pointer appearance-none pr-10 focus:border-rose-gold`}
                      style={errors.nature ? fieldBorderError : fieldBorderDefault}
                    >
                      <option value="" disabled>
                        How may we help?
                      </option>
                      {ENQUIRY_NATURE_OPTIONS.map((label) => (
                        <option key={label} value={label}>
                          {label}
                        </option>
                      ))}
                    </select>
                    <span
                      className="pointer-events-none absolute right-0 bottom-3 text-muted-blue"
                      aria-hidden
                    >
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path
                          d="M2.5 4.25L6 7.75L9.5 4.25"
                          stroke="currentColor"
                          strokeWidth="0.75"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  </div>
                  {errors.nature ? (
                    <p id={`${formId}-nature-error`} className="mt-2 text-sm text-[#DFA293]">
                      {errors.nature}
                    </p>
                  ) : null}
                </div>

                <div>
                  <label className={labelClass} htmlFor={`${formId}-message`}>
                    Message
                  </label>
                  <textarea
                    id={`${formId}-message`}
                    name="message"
                    rows={5}
                    maxLength={ENQUIRY_LIMITS.message}
                    required
                    aria-invalid={!!errors.message}
                    aria-describedby={errors.message ? `${formId}-message-error` : undefined}
                    onInput={() => clearFieldError("message")}
                    data-lenis-prevent
                    className={`${fieldBase} min-h-[8rem] resize-y focus:border-rose-gold`}
                    style={errors.message ? fieldBorderError : fieldBorderDefault}
                  />
                  {errors.message ? (
                    <p id={`${formId}-message-error`} className="mt-2 text-sm text-[#DFA293]">
                      {errors.message}
                    </p>
                  ) : null}
                </div>

                <div>
                  {TURNSTILE_SITE_KEY ? (
                    <TurnstileWidget
                      ref={turnstileRef}
                      siteKey={TURNSTILE_SITE_KEY}
                      onReady={() => clearFieldError("turnstile")}
                      onError={() =>
                        setErrors((prev) => ({
                          ...prev,
                          turnstile: `The security check could not load. Please email ${brand.contact.email} instead.`,
                        }))
                      }
                    />
                  ) : null}
                  {/* Outside the widget branch so a server-side check failure is never silent. */}
                  {errors.turnstile ? (
                    <p role="alert" className="mt-2 text-sm text-[#DFA293]">
                      {errors.turnstile}
                    </p>
                  ) : null}
                </div>

                <p className="font-[family-name:var(--font-body)] text-sm font-light leading-relaxed text-muted-blue">
                  By submitting this form you agree to our{" "}
                  <Link href="/privacy" className="text-[#DFA293] underline-offset-4 hover:underline">
                    Privacy Policy
                  </Link>
                  . We process your details only to respond to your enquiry.
                </p>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="group relative inline-flex w-full items-center justify-center overflow-hidden border border-rose-gold bg-transparent px-8 py-4 font-[family-name:var(--font-body)] text-[13px] font-normal uppercase tracking-[0.14em] text-off-white transition-[color] duration-[600ms] ease-[cubic-bezier(0.22,1,0.36,1)] before:absolute before:inset-0 before:z-0 before:origin-left before:scale-x-0 before:bg-rose-gold before:transition-transform before:duration-[600ms] before:ease-[cubic-bezier(0.22,1,0.36,1)] before:content-[''] hover:text-midnight-aviation-navy hover:before:scale-x-100 disabled:opacity-60 md:w-auto md:min-w-[14rem]"
                  >
                    <span className="relative z-10">
                      {submitting ? "Sending…" : "Submit Enquiry"}
                    </span>
                  </button>
                </div>

                <p className="font-[family-name:var(--font-body)] text-sm font-light leading-relaxed text-muted-blue">
                  {brand.office.hoursNote} For urgent itineraries, see note above.
                </p>
              </form>
            )}
          </div>

          <div className="relative mt-12 aspect-[16/7] w-full max-w-[560px] overflow-hidden rounded-sm max-md:order-5 md:mt-20">
            <Image
              src={brandImages.leatherJournal}
              alt="Leather journal — editorial calm and continuity."
              fill
              className="object-cover"
              sizes="(max-width: 767px) 100vw, 40vw"
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-[#0D1B2A]/90 via-[#0D1B2A]/35 to-transparent"
              aria-hidden
            />
            <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
              <p className="font-[family-name:var(--font-display)] text-xl text-off-white md:text-2xl">
                Prefer context before you write?
              </p>
              <Link
                href="/about"
                className="mt-3 inline-flex items-center gap-2 font-[family-name:var(--font-serif)] text-sm italic text-[#DFA293] transition-opacity hover:opacity-85"
              >
                Read our story
                <span aria-hidden>&rarr;</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
