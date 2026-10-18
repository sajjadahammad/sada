import { NextRequest, NextResponse } from 'next/server';
import { JAIS_ASR_MODEL } from '@/lib/ifm';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: 'Audio file is required in formData' }, { status: 400 });
    }

    const apiKey = process.env.IFM_API_KEY || '';
    const baseURL = process.env.IFM_BASE_URL || 'https://api.ifm.ai/v1';

    // Build outbound multipart form data for IFM Jais-ASR
    const ifmFormData = new FormData();
    ifmFormData.append('file', file, (file as File).name || 'recording.webm');
    ifmFormData.append('model', JAIS_ASR_MODEL);
    
    // Optional language hint if passed
    const language = formData.get('language');
    if (language && typeof language === 'string' && language !== 'auto') {
      ifmFormData.append('language', language);
    }

    const res = await fetch(`${baseURL}/audio/transcriptions`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
      body: ifmFormData,
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error('IFM Jais-ASR Error:', res.status, errorText);
      return NextResponse.json({
        error: `Transcription failed with status ${res.status}: ${errorText}`
      }, { status: res.status });
    }

    const data = await res.json();
    return NextResponse.json({
      text: data.text || '',
      detected_language: data.language || 'ar',
      duration_seconds: data.duration_seconds || 0,
      segments: data.segments || [],
      no_speech: data.no_speech || false,
      truncated: data.truncated || false,
    });
  } catch (err: unknown) {
    console.error('Transcription route error:', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
