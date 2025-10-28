import axios from 'axios';

export const callPlanner = async (prompt: string, timeoutMs = 15000) => {
  const resp = await axios.post('http://localhost:8000/generate', { instruction: prompt, max_new_tokens: 256 }, { timeout: timeoutMs });
  return resp.data.generated_text;
};
