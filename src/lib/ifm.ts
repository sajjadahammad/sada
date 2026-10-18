import { createOpenAI } from '@ai-sdk/openai';

const apiKey = process.env.IFM_API_KEY || '';
const baseURL = process.env.IFM_BASE_URL || 'https://api.ifm.ai/v1';

export const ifm = createOpenAI({
  baseURL,
  apiKey,
});

export const K2_CHAT_MODEL = process.env.IFM_CHAT_MODEL || 'IFM/K2-Horizon-375B-A23B';
export const JAIS_ASR_MODEL = process.env.IFM_TRANSCRIPTION_MODEL || 'IFM/Jais-ASR';
