import { minutesLabel } from '../../../components/design-system/cards/readTime.ts'
import { AuthorBio } from '../../../components/design-system/content/AuthorBio.tsx'
import { CodeBlock } from '../../../components/design-system/content/CodeBlock.tsx'
import { PageTitle } from '../../../components/design-system/content/PageTitle.tsx'
import { PostMeta } from '../../../components/design-system/content/PostMeta.tsx'
import { ProfileIntro } from '../../../components/design-system/content/ProfileIntro.tsx'
import { RichText } from '../../../components/design-system/content/RichText.tsx'
import { Cite, LinkList, Sources } from '../../../components/design-system/content/Sources.tsx'
import { Typewriter } from '../../../components/design-system/content/Typewriter.tsx'
import { WrapText } from '../../../components/design-system/content/WrapText.tsx'
import { paragraphs } from '../paragraphs.ts'
import type { DemoData } from '../demoTypes.ts'
import { BLE_SOURCES, CODE_LINKS, DEEP_LINKING_LINKS, PAGE_TITLE, TYPEWRITER_TEXT, UNIVERSAL_LINKS } from '../sampleContent.ts'
import { EmptyNote, From, Row, Spec, stretch } from './ui.tsx'

/**
 * Text components. PageTitle, Typewriter, Sources and LinkList have no Sanity content yet, so they
 * show sample text; the rest show the newest matching document.
 */
export function ContentDemo({ post, outline, code, author }: Pick<DemoData, 'post' | 'outline' | 'code' | 'author'>) {
  const name = author ? [author.firstName, author.lastName].filter(Boolean).join(' ') : ''
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Row>
        <Spec label="PageTitle · sample text">
          <PageTitle>{PAGE_TITLE}</PageTitle>
        </Spec>
        {post ? (
          <Spec
            label={
              <>
                PostMeta
                <From {...post.source} />
              </>
            }
          >
            <PostMeta items={[post.date, 'read in ' + minutesLabel(post.minutes)]} />
          </Spec>
        ) : (
          <Spec label="PostMeta">
            <EmptyNote>No blog post in Sanity.</EmptyNote>
          </Spec>
        )}
        <Spec label="Typewriter · sample text">
          <span style={{ maxWidth: 360, display: 'block' }}>
            <Typewriter text={TYPEWRITER_TEXT} />
          </span>
        </Spec>
      </Row>
      {outline ? (
        <Spec
          label={
            <>
              RichText · hover a heading for the # anchor · the first blocks from the first heading
              <From {...outline.source} />
            </>
          }
          style={stretch}
        >
          <div style={{ maxWidth: 720 }}>
            <RichText value={outline.blocks} />
          </div>
        </Spec>
      ) : (
        <Spec label="RichText" style={stretch}>
          <EmptyNote>No blog post with headings in Sanity.</EmptyNote>
        </Spec>
      )}
      <Spec label="Sources · end of post (#sources) · Cite for inline [n] · sample text" style={stretch}>
        <div style={{ maxWidth: 720 }}>
          <p style={{ margin: '0 0 1rem' }}>
            When a device is using Bluetooth Classic, it can only send data via point-to-point communication
            <Cite n={1} />. With a max transfer size of 512 bytes per transaction
            <Cite n={4} />, BLE is definitely not made to handle big data transfers.
          </p>
          <Sources items={BLE_SOURCES} />
        </div>
      </Spec>
      <Spec label="LinkList · links in the post body · sample text" style={stretch}>
        <div style={{ maxWidth: 720 }}>
          <p style={{ margin: 0 }}>After following Expo&apos;s guide on how to use Universal Links found here:</p>
          <LinkList items={UNIVERSAL_LINKS} />
          <p style={{ margin: 0 }}>and Configuring Deep Linking for React Navigation with the following guides:</p>
          <LinkList items={DEEP_LINKING_LINKS} />
          <p style={{ margin: 0 }}>you can find the code here:</p>
          <LinkList label="Code" items={CODE_LINKS} />
        </div>
      </Spec>
      {post ? (
        <Spec
          label={
            <>
              WrapText (Pretext) · left: browser default · right: balance / clamp
              <From {...post.source} />
            </>
          }
          style={stretch}
        >
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 300px))', gap: 16 }}>
            <div style={{ background: 'var(--mint)', color: '#000', padding: 16, width: 300 }}>
              <h2 style={{ margin: 0 }}>{post.title}</h2>
            </div>
            <div style={{ background: 'var(--mint)', color: '#000', padding: 16, width: 300 }}>
              <h2 style={{ margin: 0 }}>
                <WrapText text={post.title} />
              </h2>
            </div>
            <div style={{ padding: 16, width: 300, border: '1px solid var(--gray-2)' }}>
              <p style={{ margin: 0 }}>{post.intro}</p>
            </div>
            <div style={{ padding: 16, width: 300, border: '1px solid var(--gray-2)' }}>
              <p style={{ margin: 0 }}>
                <WrapText text={post.intro} mode="clamp" lines={3} />
              </p>
            </div>
          </div>
        </Spec>
      ) : (
        <Spec label="WrapText" style={stretch}>
          <EmptyNote>No blog post in Sanity.</EmptyNote>
        </Spec>
      )}
      {code ? (
        <Spec
          label={
            <>
              CodeBlock{code.language ? ` · ${code.language}` : ''}
              <From {...code.source} />
            </>
          }
          style={stretch}
        >
          <CodeBlock code={code.code} language={code.language} />
        </Spec>
      ) : (
        <Spec label="CodeBlock" style={stretch}>
          <EmptyNote>No code block in a blog post or project in Sanity.</EmptyNote>
        </Spec>
      )}
      {author ? (
        <>
          <Spec
            label={
              <>
                AuthorBio · dithered, mint (default) · hover the photo
                <From {...author.source} />
              </>
            }
            style={stretch}
          >
            <AuthorBio
              name={name}
              jobTitle={author.jobTitle}
              email={author.email}
              location={author.location}
              bio={author.bio}
              image={author.image?.url}
              imageAlt={author.image?.alt}
            />
          </Spec>
          <Spec label='AuthorBio · dither={{ tone: "white" }}' style={stretch}>
            <AuthorBio
              name={name}
              jobTitle={author.jobTitle}
              email={author.email}
              location={author.location}
              bio={author.bio}
              image={author.image?.url}
              imageAlt={author.image?.alt}
              dither={{ tone: 'white' }}
            />
          </Spec>
          <Spec
            label={
              <>
                ProfileIntro on mint · dithered by default
                <From {...author.source} />
              </>
            }
            style={stretch}
          >
            <div style={{ background: 'var(--mint)' }}>
              <ProfileIntro
                firstName={author.firstName}
                lastName={author.lastName}
                jobTitle={author.jobTitle}
                location={author.location}
                email={author.email}
                github={author.github}
                image={author.image?.url}
                imageAlt={author.image?.alt}
                bio={paragraphs(author.homeBio).map((paragraph, i) => (
                  <p key={i} style={{ margin: i === 0 ? 0 : '1rem 0 0' }}>
                    {paragraph}
                  </p>
                ))}
              />
            </div>
          </Spec>
        </>
      ) : (
        <Spec label="AuthorBio, ProfileIntro" style={stretch}>
          <EmptyNote>No home page author in Sanity.</EmptyNote>
        </Spec>
      )}
    </div>
  )
}
