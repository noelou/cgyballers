// Sends a prompt to the free AI model running on this laptop through Ollama
// (http://localhost:11434) and returns its answer. Used by recap.mjs and
// preview.mjs. Set OLLAMA_MODEL to try a different model.

const OLLAMA = 'http://localhost:11434';
export const MODEL = process.env.OLLAMA_MODEL || 'llama3.2';

export async function askOllama(prompt) {
  let res;
  try {
    res = await fetch(`${OLLAMA}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: MODEL, prompt, stream: false }),
    });
  } catch {
    throw new Error('Could not reach Ollama. Is it running? Open the Ollama app and try again.');
  }
  const body = await res.json();
  if (!res.ok) throw new Error(`Ollama: ${body.error} (try: ollama pull ${MODEL})`);
  return body.response.trim();
}
