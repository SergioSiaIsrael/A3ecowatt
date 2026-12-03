export const pageHead = (title: string, description: string) => () => ({
  meta: [
    { title: `${title} · EcoWatt` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} · EcoWatt` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ],
});
