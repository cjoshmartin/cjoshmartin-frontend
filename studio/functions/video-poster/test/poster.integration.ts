/**
 * VIDEOTHUMBS: the poster maker with the real ffmpeg (this machine's ffmpeg-static build), on a
 * generated portrait MP4 that starts with half a second of black, served from a local HTTP server
 * like the Sanity CDN. The upload is a stub that keeps the JPEG. Run with `npm run test:ffmpeg`.
 */
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {createServer} from 'node:http'
import type {AddressInfo} from 'node:net'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {describe, it} from 'node:test'
import type {Readable} from 'node:stream'

import type {SanityClient} from '@sanity/client'

import {ffmpegStaticPath, runFfmpeg} from '../../video-to-mp4/ffmpeg'
import {createSanityPosterMaker} from '../sanity'

/** Width and height from a baseline or progressive JPEG's SOF marker. */
function jpegSize(bytes: Buffer): {width: number; height: number} {
  assert.equal(bytes.readUInt16BE(0), 0xffd8, 'a JPEG')
  let offset = 2
  while (offset < bytes.length) {
    const marker = bytes.readUInt16BE(offset)
    const length = bytes.readUInt16BE(offset + 2)
    if (marker === 0xffc0 || marker === 0xffc2) {
      return {height: bytes.readUInt16BE(offset + 5), width: bytes.readUInt16BE(offset + 7)}
    }
    offset += 2 + length
  }
  throw new Error('no SOF marker')
}

/** The mean luma of the JPEG, 0–255, read back with ffmpeg. */
async function meanLuma(ffmpeg: string, file: string): Promise<number> {
  const raw = join(tmpdir(), `luma-${process.pid}.gray`)
  const run = await runFfmpeg(ffmpeg, ['-v', 'error', '-i', file, '-vf', 'scale=16:16', '-f', 'rawvideo', '-pix_fmt', 'gray', '-y', raw], Date.now() + 30_000)
  assert.equal(run.code, 0, run.stderr)
  const pixels = await readFile(raw)
  return pixels.reduce((sum, value) => sum + value, 0) / pixels.length
}

describe('poster maker with ffmpeg (VIDEOTHUMBS)', () => {
  it('saves a bright frame (not the black start) of a 1080x1920 video at 540x960, as a JPEG', async () => {
    const ffmpeg = await ffmpegStaticPath()
    const video = join(tmpdir(), `poster-src-${process.pid}.mp4`)
    // 0.5 s of black, then 2.5 s of a colour test pattern; portrait, H.264 with faststart.
    const made = await runFfmpeg(
      ffmpeg,
      [
        '-v', 'error',
        '-f', 'lavfi', '-i', 'color=c=black:s=1080x1920:r=30:d=0.5',
        '-f', 'lavfi', '-i', 'testsrc2=s=1080x1920:r=30:d=2.5',
        '-filter_complex', '[0:v][1:v]concat=n=2:v=1:a=0',
        '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-y', video,
      ],
      Date.now() + 60_000,
    )
    assert.equal(made.code, 0, made.stderr)
    const body = await readFile(video)

    const server = createServer((request, response) => {
      const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.range ?? '')
      const start = range ? Number(range[1]) : 0
      const end = range && range[2] ? Number(range[2]) : body.length - 1
      response.writeHead(range ? 206 : 200, {
        'content-type': 'video/mp4',
        'accept-ranges': 'bytes',
        'content-length': String(end - start + 1),
        ...(range ? {'content-range': `bytes ${start}-${end}/${body.length}`} : {}),
      })
      response.end(request.method === 'HEAD' ? undefined : body.subarray(start, end + 1))
    })
    server.listen(0, '127.0.0.1')
    await new Promise((resolve) => server.once('listening', resolve))
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}/video.mp4`

    let uploaded: Buffer | undefined
    let uploadOptions: Record<string, unknown> | undefined
    const client = {
      assets: {
        async upload(type: string, stream: Readable, options: Record<string, unknown>) {
          assert.equal(type, 'image')
          const chunks: Buffer[] = []
          for await (const chunk of stream) chunks.push(chunk as Buffer)
          uploaded = Buffer.concat(chunks)
          uploadOptions = options
          return {_id: 'image-test-540x960-jpg', metadata: {dimensions: jpegSize(uploaded)}}
        },
      },
    } as unknown as SanityClient

    try {
      const maker = createSanityPosterMaker(client, {ffmpeg: async () => ffmpeg, deadline: Date.now() + 60_000, log: () => undefined})
      const poster = await maker.make({
        _id: 'file-abc-mp4',
        _type: 'sanity.fileAsset',
        url,
        originalFilename: 'Clip.mp4',
      })
      assert.deepEqual(poster, {assetId: 'image-test-540x960-jpg', width: 540, height: 960})
      assert.ok(uploaded)
      assert.equal(uploadOptions?.filename, 'Clip-poster.jpg')
      assert.equal(uploadOptions?.contentType, 'image/jpeg')
      assert.deepEqual(uploadOptions?.source, {name: 'video-poster', id: 'file-abc-mp4'})
      assert.deepEqual(uploadOptions?.extract, ['lqip'])
      // No EXIF (APP1) segment.
      assert.equal(uploaded.includes(Buffer.from('Exif\0')), false)
      const file = join(tmpdir(), `poster-out-${process.pid}.jpg`)
      await import('node:fs/promises').then((fs) => fs.writeFile(file, uploaded!))
      assert.ok((await meanLuma(ffmpeg, file)) > 40, 'not a black frame')
    } finally {
      server.close()
    }
  })
})
