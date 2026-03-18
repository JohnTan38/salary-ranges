import Anthropic from '@anthropic-ai/sdk'
import { NextRequest } from 'next/server'
import { SheetMode, TimeSeriesRow } from '@/lib/parseExcel'
import { RankRow } from '@/lib/groupRanks'

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return new Response('API key not configured', { status: 503 })
  }

  let sheetName: string,
    fileName: string,
    mode: SheetMode,
    data: RankRow[] | TimeSeriesRow[]

  try {
    const body = await req.json()
    sheetName = body.sheetName
    fileName = body.fileName ?? ''
    mode = body.mode
    data = body.data
    if (
      typeof sheetName !== 'string' || !sheetName ||
      !Array.isArray(data) || data.length === 0 ||
      (mode !== 'range' && mode !== 'timeseries')
    ) {
      return new Response('Invalid request body', { status: 400 })
    }
  } catch {
    return new Response('Invalid JSON', { status: 400 })
  }

  const encoder = new TextEncoder()
  const fileLabel = fileName.replace(/\.[^.]+$/, '').toLowerCase()
  const contextLabel = fileLabel ? `${fileLabel} — ${sheetName}` : sheetName

  let tableText: string
  let prompt: string

  if (mode === 'range') {
    const rangeData = data as RankRow[]
    tableText = rangeData
      .map(r => `  ${r.rank}: Min S$${r.min.toLocaleString()} / Max S$${r.max.toLocaleString()}`)
      .join('\n')
    prompt = `You are an HR compensation analyst at National University Health System (NUHS).
Analyze the following ${sheetName} department salary ranges in exactly 2–3 sentences (~100 words max).
Cover: salary spread, top/bottom positions, and one key observation or recommendation.
Be concise and professional. Paragraph form only. No bullet points. No headers.

Salary data:
${tableText}`
  } else {
    const tsData = data as TimeSeriesRow[]
    tableText = tsData.map(r => `  ${r.label}: ${r.value}`).join('\n')
    prompt = `You are a financial data analyst.
Analyze the following ${contextLabel} data in exactly 2–3 sentences (~100 words max).
Cover: overall trend, notable inflections, and one key observation or outlook.
Be concise and professional. Paragraph form only. No bullet points. No headers.

Data:
${tableText}`
  }

  try {
    const stream = await client.messages.stream({
      model: 'claude-sonnet-4-6',
      max_tokens: 140,
      messages: [{ role: 'user', content: prompt }],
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
