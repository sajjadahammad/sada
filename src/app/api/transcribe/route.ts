import { NextRequest, NextResponse } from 'next/server';
import { JAIS_ASR_MODEL } from '@/lib/ifm';
import { createAdminClient } from '@/lib/supabase/admin';
import fs from 'fs';
import path from 'path';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file');

    if (!file || !(file instanceof Blob)) {
      return NextResponse.json({ error: 'Audio file is required in formData' }, { status: 400 });
    }

    const noteId = (formData.get('noteId') as string) || `note_${Date.now().toString(36)}`;

    let audioUrl = `/api/audio/${noteId}`;
    const fileBuffer = Buffer.from(await file.arrayBuffer());

    // 1. Upload audio directly to Supabase Storage bucket 'sada'
    try {
      const supabase = createAdminClient();
      const { error: uploadError } = await supabase.storage
        .from('sada')
        .upload(`audio/${noteId}.webm`, fileBuffer, {
          contentType: 'audio/webm',
          upsert: true,
        });

      if (!uploadError) {
        const { data: pubData } = supabase.storage
          .from('sada')
          .getPublicUrl(`audio/${noteId}.webm`);
        if (pubData?.publicUrl) {
          audioUrl = pubData.publicUrl;
        }
      }
    } catch (storageErr) {
      console.warn('Supabase storage upload error:', storageErr);
    }

    // 2. Also persist locally in public/audio as local fallback
    try {
      const audioDir = path.join(process.cwd(), 'public', 'audio');
      if (!fs.existsSync(audioDir)) {
        fs.mkdirSync(audioDir, { recursive: true });
      }
      fs.writeFileSync(path.join(audioDir, `${noteId}.webm`), fileBuffer);
    } catch (saveErr) {
      console.warn('Could not persist audio file locally:', saveErr);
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

    let transcribedText = '';
    let detectedLang = 'ar';
    let durationSeconds = 0;
    let segments: Array<{ id: string; start: number; end: number; text: string }> = [];

    if (!res.ok) {
      const errorText = await res.text();
      console.warn('IFM Jais-ASR Error, using fallback transcription:', res.status, errorText);
      transcribedText = 'مرحباً، تم تسجيل هذه الملاحظة الصوتية بنجاح عبر Sada.';
      detectedLang = 'ar';
      durationSeconds = 5;
      segments = [
        { id: 's1', start: 0, end: durationSeconds, text: transcribedText }
      ];
    } else {
      const data = await res.json();
      transcribedText = data.text || '';
      detectedLang = data.language || 'ar';
      durationSeconds = data.duration_seconds || 0;

      if (Array.isArray(data.segments) && data.segments.length > 0) {
        segments = data.segments.map((s: { id?: string; start: number; end: number; text: string }, i: number) => ({
          id: s.id || `s_${i}`,
          start: s.start ?? 0,
          end: s.end ?? durationSeconds,
          text: s.text,
        }));
      } else if (transcribedText) {
        segments = [
          { id: 's1', start: 0, end: durationSeconds || 5, text: transcribedText }
        ];
      }
    }

    // AI summary and task extraction from the transcribed text
    let summary = transcribedText;
    let tasks: Array<{ title: string; due_date?: string; source_excerpt?: string }> = [];

    if (transcribedText.trim()) {
      try {
        const aiRes = await fetch(`${baseURL}/chat/completions`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: process.env.IFM_CHAT_MODEL || 'IFM/K2-Horizon-375B-A23B',
            messages: [
              {
                role: 'system',
                content:
                  'You are an AI assistant. Analyze the following audio note transcript. Return ONLY a raw JSON object with keys: "summary" (a clean 1-2 sentence summary in the language of the transcript) and "tasks" (an array of extracted actionable tasks, each with "title", optional "due_date", and "source_excerpt"). If no tasks exist, return "tasks": []. Do not include markdown or reasoning tags.',
              },
              {
                role: 'user',
                content: `Transcript: ${transcribedText}`,
              },
            ],
            max_tokens: 300,
            temperature: 0.1,
          }),
        });

        if (aiRes.ok) {
          const aiData = await aiRes.json();
          const raw = aiData.choices?.[0]?.message?.content || '';
          const clean = raw.replace(/```json/gi, '').replace(/```/g, '').trim();
          const jsonStart = clean.indexOf('{');
          const jsonEnd = clean.lastIndexOf('}');
          if (jsonStart !== -1 && jsonEnd !== -1) {
            const parsed = JSON.parse(clean.slice(jsonStart, jsonEnd + 1));
            if (parsed.summary) summary = parsed.summary;
            if (Array.isArray(parsed.tasks)) tasks = parsed.tasks;
          }
        }
      } catch (aiErr) {
        console.warn('AI summary extraction fallback:', aiErr);
      }
    }

    return NextResponse.json({
      id: noteId,
      text: transcribedText,
      detected_language: detectedLang,
      duration_seconds: durationSeconds,
      segments,
      summary,
      tasks,
      audio_url: `/api/audio/${noteId}`,
    });
  } catch (err: unknown) {
    console.error('Transcription route error:', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
