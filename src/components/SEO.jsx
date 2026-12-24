import { Helmet } from "react-helmet-async";
import { getSameAsLinks } from "../lib/brand.js";

const DEFAULT_IMAGE = "https://eamcetpro.tech/og-image.png";
const DEFAULT_KEYWORDS =
  "TG EAPCET 2027, TS EAMCET 2027, TG EAPCET 2026, AP EAPCET, EAMCET mock test, EAMCET PYQs, EAMCET college predictor, EAMCET rank predictor, EAMCET marks vs rank, EAMCET syllabus, EAMCET formula sheet PDF, EAMCET flashcards, EAMCET Pro";

const SEO = ({
  title,
  description,
  path = "",
  keywords = DEFAULT_KEYWORDS,
  image = DEFAULT_IMAGE,
  noindex = false,
  type = "website",
  faq = null,
  breadcrumbs = null,
  extraGraph = null,
}) => {
  const cleanTitle = title?.includes("EAMCET Pro") ? title : `${title} | EAMCET Pro`;
  const appHost = typeof window !== "undefined" && /app\.eamcetpro/.test(window.location.hostname);
  const canonicalHost = "eamcetpro.tech";
  const normalizedPath = path ? (path.startsWith("/") ? path : `/${path}`) : "/";
  const canonicalUrl = `https://${canonicalHost}${normalizedPath}`;
  const ogUrl = appHost ? `https://app.eamcetpro.tech${normalizedPath}` : canonicalUrl;

  const graph = [
    {
      "@type": "Organization",
      "@id": "https://eamcetpro.tech/#organization",
      name: "EAMCET Pro",
      url: "https://eamcetpro.tech/",
      logo: {
        "@type": "ImageObject",
        url: "https://eamcetpro.tech/icon-512x512.png",
        width: 512,
        height: 512,
      },
      sameAs: getSameAsLinks(),
    },
    {
      "@type": "WebSite",
      "@id": "https://eamcetpro.tech/#website",
      url: "https://eamcetpro.tech/",
      name: "EAMCET Pro",
      publisher: { "@id": "https://eamcetpro.tech/#organization" },
      inLanguage: "en-IN",
    },
    {
      "@type": "WebPage",
      "@id": `${canonicalUrl}#webpage`,
      url: canonicalUrl,
      name: cleanTitle,
      description,
      isPartOf: { "@id": "https://eamcetpro.tech/#website" },
      inLanguage: "en-IN",
      publisher: { "@id": "https://eamcetpro.tech/#organization" },
    },
  ];

  if (normalizedPath === "/") {
    graph.push({
      "@type": "SoftwareApplication",
      name: "EAMCET Pro",
      applicationCategory: "EducationalApplication",
      operatingSystem: "Web, Android, iOS",
      url: "https://eamcetpro.tech/",
      description,
      image,
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "INR",
      },
    });
  }

  if (Array.isArray(breadcrumbs) && breadcrumbs.length > 0) {
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: breadcrumbs.map((crumb, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: crumb.name,
        item: `https://${canonicalHost}${crumb.path || "/"}`,
      })),
    });
  }

  if (Array.isArray(faq) && faq.length > 0) {
    graph.push({
      "@type": "FAQPage",
      mainEntity: faq.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: {
          "@type": "Answer",
          text: f.a,
        },
      })),
    });
  }

  if (Array.isArray(extraGraph) && extraGraph.length > 0) {
    graph.push(...extraGraph);
  }

  return (
    <Helmet>
      <title>{cleanTitle}</title>
      <meta name="description" content={description} />
      {!noindex && <meta name="keywords" content={keywords} />}
      <meta name="robots" content={noindex ? "noindex, nofollow" : "index, follow, max-image-preview:large, max-snippet:-1"} />
      <link rel="canonical" href={canonicalUrl} />

      <meta property="og:site_name" content="EAMCET Pro" />
      <meta property="og:locale" content="en_IN" />
      <meta property="og:type" content={type} />
      <meta property="og:title" content={cleanTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={ogUrl} />
      <meta property="og:image" content={image} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={cleanTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:url" content={ogUrl} />
      <meta name="twitter:image" content={image} />

      {!noindex && (
        <script type="application/ld+json">
          {JSON.stringify({ "@context": "https://schema.org", "@graph": graph })}
        </script>
      )}
    </Helmet>
  );
};

export default SEO;
