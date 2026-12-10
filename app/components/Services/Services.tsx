import { stegaClean, type StegaBranded } from "@sanity/client/stega";
import type { HOME_PAGE_QUERY_RESULT } from "@/sanity.types";
import { hasAsset, originalImageUrl } from "@/sanity/lib/image";
import { RichText } from "@/components/design-system/content/RichText";
import { ServiceItem } from "@/components/design-system/cards/ServiceItem";

/** A service as HOME_PAGE_QUERY returns it (already filtered to the page's audience). */
export type ServiceData = NonNullable<
  NonNullable<StegaBranded<NonNullable<HOME_PAGE_QUERY_RESULT>>["services"]>[number]
>;

/** The home page's Services block, on mint: one ServiceItem per service, the image switching sides. */
export function Services({services}: {services: ReadonlyArray<ServiceData | null>}) {
    return (
      <div
        data-surface="mint"
        style={{
          width: "100%",
          padding: "2rem",
        }}
      >
        <h2>Services</h2>
        <div
          style={{
            display: "flex",
            padding: "1rem",
            flexDirection: "column",
          }}
        >
          {services
            .filter((service): service is ServiceData => service !== null)
            .map((service, index) => {
              const { title, description, image, linkText } = service;
              return (
                <ServiceItem
                  key={service._id}
                  surface="mint"
                  href={stegaClean(service.link) || undefined}
                  title={title ?? ""}
                  description={<RichText value={description} />}
                  linkText={linkText ?? undefined}
                  image={hasAsset(image) ? originalImageUrl(image) : undefined}
                  imageAlt={stegaClean(image?.alt) ?? ""}
                  reverse={index % 2 !== 0}
                />
              );
            })}
        </div>
      </div>
    );
}
