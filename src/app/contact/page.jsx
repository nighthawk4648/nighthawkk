import React from "react";
import ContactPageClient from "@/components/Contact/ContactPageClient";
import { SocialIcons } from "@/components/Shared/SocialLinks";
import getData, { getOptional } from "@/utils/getData";
import { iconItems } from "@/utils/socialView";
import { buildPageMetadata } from "@/utils/seo";
import { siteInfo } from "@/utils/siteInfo";
import { JsonLd, generateBreadcrumbSchema } from "@/utils/schema";

export const metadata = buildPageMetadata({
  title: "Commission Custom 3D & Architectural Projects",
  description:
    "Request custom 3D modeling, full interior design & exterior architectural scenes, SketchUp plugins, and realistic PBR material sets directly from the Sketch shaper studio.",
  pathname: "/contact",
});

const contactPageSchema = (email) => ({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ContactPage",
      "@id": "https://www.sketchshaper.com/contact#webpage",
      url: "https://www.sketchshaper.com/contact",
      name: "Commission Custom 3D & Architectural Projects - Sketch shaper",
      description:
        "Request custom 3D modeling, full interior design & exterior architectural scenes, SketchUp plugins, and realistic PBR material sets directly from the Sketch shaper studio.",
      mainEntity: {
        "@type": "Organization",
        name: "Sketch shaper",
        url: "https://www.sketchshaper.com",
        contactPoint: {
          "@type": "ContactPoint",
          contactType: "Customer Support & Studio Commissions",
          email,
          availableLanguage: ["English", "Bengali"],
        },
      },
    },
  ],
});

export default async function ContactPage() {
  const [social, site] = await Promise.all([getOptional("social/site"), getData("general/site")]);
  const { email, whatsappUrl } = siteInfo(site?.data);
  const { look, items } = social?.data ?? {};
  const follow = look?.contact && iconItems(items).length > 0 ? <SocialIcons look={look} items={items} /> : null;

  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: "Home", url: "/" },
    { name: "Contact & Studio Commission", url: "/contact" },
  ]);

  return (
    <>
      <JsonLd data={contactPageSchema(email)} />
      <JsonLd data={breadcrumbSchema} />
      <ContactPageClient follow={follow} whatsappUrl={whatsappUrl} />
    </>
  );
}

