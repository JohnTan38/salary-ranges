import Anthropic from '@anthropic-ai/sdk'
import { NextRequest } from 'next/server'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return new Response('API key not configured', { status: 503 })
  }

  let sheetName: string, data: { rank: string; min: number; max: number }[]
  try {
    const body = await req.json()
    sheetName = body.sheetName
    data = body.data
    if (typeof sheetName !== 'string' || !sheetName || !Array.isArray(data)) {
      return new Response('Invalid request body', { status: 400 })
    }
  } catch {
    return new Response('Invalid JSON', { status: 400 })
  }

  const encoder = new TextEncoder()
  const tableText = data
    .map(r => `  ${r.rank}: Min S$${r.min.toLocaleString()} / Max S$${r.max.toLocaleString()}`)
    .join('\n')

  try {
    const stream = await client.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 300,
      messages: [
        {
          role: 'user',
          content: `You are an HR compensation analyst at National University Health System (NUHS).
Analyze the following ${sheetName} department salary ranges and provide 3–5 sentences of professional business insight.
Cover: overall salary spread, notable grade differentials between Grade I and Grade II roles, the highest and lowest paid positions, and one actionable recommendation.
Be concise, data-driven, and professional. Do not use bullet points — write in paragraph form.

Salary data:
${tableText}`,
        },
      ],
    })

    const readable = new ReadableStream({
      async start(controller) {
        for await (const event of stream) {
          if (
            event.type === 'content_block_delta' &&
            event.delta.type === 'text_delta'
          ) {
            controller.enqueue(encoder.encode(event.delta.text))
          }
        }
        controller.close()
      },
    })

    return new Response(readable, {
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    })
  } catch (err) {
    console.error('Anthropic API error:', err)
    return new Response('Failed to generate insight', { status: 502 })
  }
}
