import { Metadata } from "next";
import { notFound } from "next/navigation";
import { documentPath, documentTitle, pageMetadata, text } from '@/lib/seo'
import { hasAsset, ogImage } from '@/sanity/lib/image'
import { getSiteSettings } from '@/sanity/lib/siteSettings'
import PortableTextBody from "@/app/components/PortableTextBody/PortableTextBody";
import { sanityFetch } from "@/sanity/lib/live";
import { FLEX_PAGE_QUERY, FLEX_PAGE_SEO_QUERY } from "@/sanity/lib/queries";
import styles from './flexPage.module.css'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata(props: Props): Promise<Metadata> {
    const params = await props.params;
    const [{ data: page }, { site }] = await Promise.all([
        sanityFetch({
            query: FLEX_PAGE_SEO_QUERY,
            params: { slug: params.slug },
            stega: false,
        }),
        getSiteSettings(),
    ])

    if (!page) {
        notFound()
    }

    const title = text(page.seo?.title) ?? text(page.title) ?? ''
    const image = hasAsset(page.seo?.image) ? page.seo.image : undefined

    return pageMetadata(site, {
        path: documentPath('flexPage', params.slug),
        title: documentTitle(site, 'flexPage', title),
        shareTitle: title,
        // Without an SEO description the site's default description applies.
        description: page.seo?.description,
        image: image ? ogImage(image) : undefined,
    })
}

export default async function Page(props: Props) {
    const params = await props.params;
    const { data: page } = await sanityFetch({
        query: FLEX_PAGE_QUERY,
        params: { slug: params.slug },
    })

    if (!page) {
        notFound()
    }

    const {title, body} = page;
    return (
        <div className={styles.container}>
            <h1>{title}</h1>
            <PortableTextBody value={body}/>
        </div>
    )
}
