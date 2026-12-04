import { jsonLdScript, type JsonLd as JsonLdData } from '@/lib/structuredData'

/** JSON-LD structured data for search engines (lib/structuredData.ts builds it). */
export default function JsonLd({ data }: { data: JsonLdData }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdScript(data) }} />
}
