import Anthropic from '@anthropic-ai/sdk'
import { NextRequest } from 'next/server'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: NextRequest) {
  const { sheetName, data } = await req.json()

  const tableText = data
    .map((r: { rank: string; min: number; max: number }) =>
      `  ${r.rank}: Min ₱${r.min.toLocaleString()} / Max ₱${r.max.toLocaleString()}`
    )
    .join('\n')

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
          controller.enqueue(new TextEncoder().encode(event.delta.text))
        }
      }
      controller.close()
    },
  })

  return new Response(readable, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  })
}
