import Link from "next/link";
import React from "react";
import { categoryPath } from "@/utils/paths";
import { SocialBadges, SocialIcons } from "@/components/Shared/SocialLinks";

const Footer = ({ categories = [], footerPages = [], social, footerText, email }) => {
  // SVG Icons
  const icons = {
    email: (
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
        <path d="M0 3v18h24v-18h-24zm6.623 7.929l-4.623 5.712v-9.458l4.623 3.746zm-4.141-5.929h19.035l-9.517 7.713-9.518-7.713zm5.694 7.188l3.824 3.099 3.83-3.104 5.612 6.817h-18.779l5.513-6.812zm9.208-1.264l4.616-3.741v9.348l-4.616-5.607z" />
      </svg>
    ),
    contact: (
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24">
        <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 14H5.17L4 17.17V4h16v12zM7 9h10v2H7zm0-3h10v2H7z" />
      </svg>
    ),
  };

  return (
    <footer className="w-full border-t border-line text-fg transition-colors">
      {/* Main Footer Content */}
      <div className="w-full px-4 md:px-[0.5in] py-16 sm:py-20">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-14">
          {/* 1. Brand & Bio */}
          <div className="flex flex-col justify-between h-full items-start">
            <div>
              <Link
                href="/"
                className="flex items-center text-xl sm:text-2xl font-medium tracking-tight-brand gap-[0.25em] select-none group font-sans mb-4"
              >
                <span className="text-fg group-hover:text-fg/90 transition-colors">
                  Sketch
                </span>
                <span className="text-action">shaper</span>
              </Link>
              <p className="text-sm text-fg-secondary leading-relaxed mb-6 font-sans max-w-sm">
                {footerText}
              </p>

              <SocialIcons look={social?.look} items={social?.items} />
              <SocialBadges items={social?.items} />
            </div>

            {/* Copyright integrated on the left side */}
            <div className="hidden sm:block mt-8 font-mono text-xs text-fg-muted">
              &copy; {new Date().getFullYear()} Sketch shaper. All rights reserved.
            </div>
          </div>

          {/* 2. Library Assets */}
          <div>
            <span className="text-xs font-normal text-fg-muted sm:text-lg sm:font-bold sm:text-fg-secondary font-mono uppercase tracking-wide block mb-4">
              Library Assets
            </span>
            <ul className="space-y-2.5 font-sans">
              {categories?.map((category) => (
                <li key={category?.id}>
                  <Link
                    href={categoryPath(category)}
                    className="text-sm text-fg-secondary hover:text-action transition-colors inline-block"
                  >
                    {category?.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/rbzconverter"
                  className="text-sm text-fg-secondary hover:text-action transition-colors inline-block"
                >
                  ZIP to RBZ Converter
                </Link>
              </li>
            </ul>
          </div>

          {/* 3. Company & Legal */}
          <div>
            <span className="text-xs font-normal text-fg-muted sm:text-lg sm:font-bold sm:text-fg-secondary font-mono uppercase tracking-wide block mb-4">
              Company & Legal
            </span>
            <ul className="space-y-2.5 font-sans">
              {footerPages?.map((footerPage) => {
                if (!footerPage?.slug) return null;

                const customRoutes = {
                  "about-us": "/about-us",
                  license: "/license",
                  privacy: "/privacy",
                  "terms-and-conditions": "/terms-and-conditions",
                  blogs: "/blog",
                  blog: "/blog",
                  contact: "/contact",
                  "contact-us": "/contact",
                };

                const href =
                  customRoutes[footerPage.slug] ||
                  `/pages/${footerPage.slug}-${footerPage.id}`;

                return (
                  <li key={footerPage.id}>
                    <Link
                      href={href}
                      className="text-sm text-fg-secondary hover:text-action transition-colors inline-block"
                    >
                      {footerPage.title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* 4. Studio Contact */}
          <div>
            <span className="text-xs font-normal text-fg-muted sm:text-lg sm:font-bold sm:text-fg-secondary font-mono uppercase tracking-wide block mb-4">
              Contact Studio
            </span>
            <div className="space-y-3.5 font-sans">
              <a
                href={`mailto:${email}`}
                className="flex items-center gap-3 text-sm text-fg-secondary hover:text-action transition-colors group"
              >
                <span className="text-action group-hover:scale-110 transition-transform flex-shrink-0">
                  {icons.email}
                </span>
                <span className="truncate">{email}</span>
              </a>

              <Link
                href="/contact"
                className="flex items-center gap-3 text-sm text-fg-secondary hover:text-action transition-colors group"
              >
                <span className="text-action group-hover:scale-110 transition-transform flex-shrink-0">
                  {icons.contact}
                </span>
                <span>Contact Us</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Phones: copyright goes after all link sections */}
        <div className="sm:hidden mt-10 font-mono text-xs text-fg-muted">
          &copy; {new Date().getFullYear()} Sketch shaper. All rights reserved.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
