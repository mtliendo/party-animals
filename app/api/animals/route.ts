import { getEvent } from '@/lib/event-settings'
import { after, NextRequest, NextResponse } from 'next/server'
import { put } from '@vercel/blob'
import { createAnimal, getAllAnimals } from '@/lib/db'
import { generateAndSaveVideo, isVideoGenerationConfigured } from '@/lib/video'
import { v4 as uuidv4 } from 'uuid'

export const maxDuration = 300
export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'
export const revalidate = 0

const NO_STORE = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
  Pragma: 'no-cache',
}

export async function GET() {
  try {
    const animals = await getAllAnimals()
    return NextResponse.json(animals, { headers: NO_STORE })
  } catch (err) {
    console.error('[GET /api/animals]', err)
    return NextResponse.json(
      { error: 'Failed to fetch animals' },
      { status: 500, headers: NO_STORE },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData()
    const imageFile = formData.get('image') as File | null
    const githubHandle = formData.get('githubHandle') as string | null

    if (!imageFile || !githubHandle?.trim()) {
      return NextResponse.json(
        { error: 'Missing image or GitHub handle' },
        { status: 400 },
      )
    }

    const imageId = uuidv4()
    const imageBuffer = await imageFile.arrayBuffer()
    const event = await getEvent()
    const imageBlob = await put(`events/${event.slug}/animals/${imageId}/drawing.png`, imageBuffer, {
      access: 'public',
      token: process.env.PARTY_ANIMAL_BLOB_READ_WRITE_TOKEN,
      contentType: 'image/png',
    })

    const handle = githubHandle.trim().replace(/^@/, '')
    const animal = await createAnimal({
      github_handle: `@${handle}`,
      image_url: imageBlob.url,
    })

    const animationConfigured = isVideoGenerationConfigured()
    if (animationConfigured) {
      const imageBytes = imageBuffer.slice(0)
      after(() =>
        generateAndSaveVideo({
          animalId: animal.id,
          imageUrl: imageBlob.url,
          imageBytes,
        }).catch((err) => {
          console.error('[generateAndSaveVideo]', animal.id, err)
        }),
      )
    }

    return NextResponse.json(
      { ...animal, animationConfigured },
      { status: 201 },
    )
  } catch (err) {
    console.error('[POST /api/animals]', err)
    return NextResponse.json({ error: 'Submission failed' }, { status: 500 })
  }
}
