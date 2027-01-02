"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { FiMessageSquare } from "react-icons/fi";
import { errorText } from "@/utils/errorText";

export default function SupportDesk({ whatsappUrl }) {
  const cardRef = useRef(null);
  const glowRef = useRef(null);

  const [formData, setFormData] = useState({ name: "", email: "", message: "", website: "" });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ visible: false, message: "", success: true });

  // Interactive emerald lighting layer tracking mouse position with 0.12 lerp physics
  useEffect(() => {
    const card = cardRef.current;
    const glow = glowRef.current;
    if (!card || !glow) return;

    const rest = { x: 85, y: 85 };
    let target = { ...rest };
    let current = { ...rest };
    let rafId = null;

    const animateGlow = () => {
      current.x += (target.x - current.x) * 0.12;
      current.y += (target.y - current.y) * 0.12;

      if (glow) {
        glow.style.left = `${current.x}%`;
        glow.style.top = `${current.y}%`;
      }

      const settled =
        Math.abs(target.x - current.x) < 0.01 &&
        Math.abs(target.y - current.y) < 0.01;

      if (!settled || target !== rest) {
        rafId = requestAnimationFrame(animateGlow);
      } else {
        rafId = null;
      }
    };

    const requestAnimation = () => {
      if (rafId === null) rafId = requestAnimationFrame(animateGlow);
    };

    const handleMouseMove = (event) => {
      const rect = card.getBoundingClientRect();
      target = {
        x: ((event.clientX - rect.left) / rect.width) * 100,
        y: ((event.clientY - rect.top) / rect.height) * 100,
      };
      requestAnimation();
    };

    const handleMouseLeave = () => {
      target = rest;
      requestAnimation();
    };

    card.addEventListener("mousemove", handleMouseMove);
    card.addEventListener("mouseleave", handleMouseLeave);

    // Initial position
    glow.style.left = `${rest.x}%`;
    glow.style.top = `${rest.y}%`;

    return () => {
      card.removeEventListener("mousemove", handleMouseMove);
      card.removeEventListener("mouseleave", handleMouseLeave);
      if (rafId !== null) cancelAnimationFrame(rafId);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.email.trim() || !formData.message.trim()) {
      setFeedback({ visible: true, message: "Please fill in your name, email and message.", success: false });
      return;
    }

    setIsSubmitting(true);
    setFeedback({ visible: false, message: "", success: true });

    try {
      const backendUrl =
        process.env.NEXT_PUBLIC_BACKEND_BASE_URL ||
        "https://api.sketchshaper.com/api";
      const response = await fetch(`${backendUrl}/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      }).catch(() => null);

      if (!response?.ok) {
        throw new Error(errorText(response?.status, await response?.json().catch(() => null)));
      }

      setFeedback({
        visible: true,
        message: "Request received — the studio desk will follow up shortly.",
        success: true,
      });
      setFormData({ name: "", email: "", message: "", website: "" });
    } catch (err) {
      console.error("Support request error:", err);
      setFeedback({
        visible: true,
        message: err.message || (whatsappUrl ? "Failed to send message. Please reach out via WhatsApp." : "Failed to send message. Please try again."),
        success: false,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section id="support" className="relative w-full px-4 md:px-[0.5in] py-8 sm:py-20 text-fg">
      <div
        ref={cardRef}
        className="relative overflow-hidden rounded-panel border border-hairline bg-surface/30 backdrop-blur-2xl p-4 sm:p-10 lg:p-14"
      >
        {/* Subtle Specular Sheen & Corner Depth Accents */}
        <div className="absolute inset-0 bg-gradient-to-br from-white/[0.05] via-transparent to-action/[0.02] pointer-events-none" />
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-action/[0.06] rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-pro/[0.03] rounded-full blur-3xl pointer-events-none" />

        {/* Interactive emerald lighting layer */}
        <div
          ref={glowRef}
          aria-hidden="true"
          className="absolute left-[85%] top-[85%] z-0 h-[440px] w-[440px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl pointer-events-none will-change-transform"
          style={{
            background:
              "radial-gradient(circle, rgba(79, 219, 134, 0.24) 0%, rgba(79, 219, 134, 0.08) 45%, transparent 70%)",
          }}
        />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] items-center gap-6 sm:gap-10 lg:gap-14">
          {/* Left Column: Context / direct communication */}
          <div className="flex flex-col justify-center">
            <h2 className="max-w-xl text-xl sm:text-3xl lg:text-4xl font-semibold leading-tight tracking-[-0.03em] text-fg font-sans">
              Need help or have a model request?
            </h2>

            {/* Direct WhatsApp Action Card */}
            {whatsappUrl && (
              <div className="mt-5 sm:mt-8 flex items-center justify-between gap-3 sm:gap-4 rounded-tile border border-hairline bg-surface-raised/40 p-3 sm:p-4 backdrop-blur-md sm:max-w-xl">
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-control bg-action-tintBg text-action ring-1 ring-inset ring-action-tintLine">
                    <svg className="h-4 w-4 sm:h-5 sm:w-5 fill-current" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
                    </svg>
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs sm:text-sm font-medium text-fg font-sans">
                      Direct WhatsApp Desk
                    </div>
                  </div>
                </div>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group shrink-0 rounded-full bg-action px-3.5 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-xs font-semibold text-canvas transition-colors hover:bg-action-hover focus:outline-none focus:ring-2 focus:ring-action/50 active:bg-action-pressed"
                  aria-label="Chat with the Sketch shaper support desk on WhatsApp"
                >
                  Chat now <span aria-hidden="true">&rarr;</span>
                </a>
              </div>
            )}

            {/* Anything else (questions, problems, reports) goes to the full contact form, support type chosen */}
            <div className={`${whatsappUrl ? "mt-3" : "mt-5 sm:mt-8"} flex items-center justify-between gap-3 sm:gap-4 rounded-tile border border-hairline bg-surface-raised/40 p-3 sm:p-4 backdrop-blur-md sm:max-w-xl`}>
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                <div className="flex h-9 w-9 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-control bg-action-tintBg text-action ring-1 ring-inset ring-action-tintLine">
                  <FiMessageSquare aria-hidden="true" className="h-4 w-4 sm:h-5 sm:w-5" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-xs sm:text-sm font-medium text-fg font-sans">General support</div>
                  <div className="mt-0.5 text-[11px] sm:text-xs text-fg-secondary">
                    Questions, problems or reports
                  </div>
                </div>
              </div>
              <Link
                href="/contact?type=support"
                className="shrink-0 rounded-full border border-line px-3.5 py-1.5 sm:px-4 sm:py-2 text-[11px] sm:text-xs font-semibold text-fg transition-colors hover:border-action hover:text-action"
              >
                Open form <span aria-hidden="true">&rarr;</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Commissioning / Request Form */}
          <div className="rounded-tile border border-hairline bg-canvas/60 p-4 sm:p-8 backdrop-blur-xl">
            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5" noValidate>
              {/* Honeypot for bots: off-screen, and the backend drops any message that fills it */}
              <div aria-hidden="true" className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden">
                <label htmlFor="support-website">Website</label>
                <input
                  id="support-website"
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="support-name"
                    className="mb-1 sm:mb-1.5 block font-mono text-[11px] uppercase tracking-wide text-fg-secondary"
                  >
                    Your Name
                  </label>
                  <input
                    id="support-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Elena Vance"
                    className="w-full rounded-control border border-hairline bg-surface-raised/50 hover:border-hairline-strong px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-fg placeholder:text-fg-muted outline-none transition-colors focus:border-action focus:ring-2 focus:ring-action/10 backdrop-blur-sm"
                  />
                </div>
                <div>
                  <label
                    htmlFor="support-email"
                    className="mb-1 sm:mb-1.5 block font-mono text-[11px] uppercase tracking-wide text-fg-secondary"
                  >
                    Email Address
                  </label>
                  <input
                    id="support-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="elena@studio.com"
                    className="w-full rounded-control border border-hairline bg-surface-raised/50 hover:border-hairline-strong px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-fg placeholder:text-fg-muted outline-none transition-colors focus:border-action focus:ring-2 focus:ring-action/10 backdrop-blur-sm"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="support-message"
                  className="mb-1 sm:mb-1.5 block font-mono text-[11px] uppercase tracking-wide text-fg-secondary"
                >
                  Message or Model Details
                </label>
                <textarea
                  id="support-message"
                  name="message"
                  rows={3}
                  required
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Tell us what model you need (furniture name, dimensions, reference link) or how we can help..."
                  className="w-full resize-none rounded-control border border-hairline bg-surface-raised/50 hover:border-hairline-strong px-3.5 py-2.5 sm:px-4 sm:py-3 text-xs sm:text-sm text-fg placeholder:text-fg-muted outline-none transition-colors focus:border-action focus:ring-2 focus:ring-action/10 backdrop-blur-sm"
                />
              </div>

              {feedback.visible && (
                <div
                  className={`p-3 rounded-tile text-xs font-mono border ${
                    feedback.success
                      ? "bg-action-tintBg border-action-tintLine text-action-tintFg"
                      : "bg-danger/10 border-danger/40 text-danger"
                  }`}
                >
                  {feedback.message}
                </div>
              )}

              <div className="flex flex-col gap-3 border-t border-hairline pt-3.5 sm:pt-4 sm:flex-row sm:items-center sm:justify-end">
                <button
                  id="support-submit"
                  type="submit"
                  disabled={isSubmitting}
                  className="group inline-flex items-center justify-center gap-2 rounded-full bg-action px-5 py-2 sm:px-6 sm:py-2.5 text-xs font-semibold text-canvas shadow-glow transition-all hover:bg-action-hover focus:outline-none focus:ring-2 focus:ring-action/50 active:bg-action-pressed disabled:cursor-wait disabled:opacity-70 cursor-pointer"
                >
                  <span>{isSubmitting ? "Sending..." : "Send message"}</span>
                  <svg
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M5 12h14m-6-6 6 6-6 6"
                    />
                  </svg>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
