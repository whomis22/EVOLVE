import Anthropic from '@anthropic-ai/sdk';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';
import { z } from 'zod';

/**
 * AI weekly planner. Runs on the server (EAS Hosting, or the Expo dev server
 * during development) so the Anthropic API key never ships inside the app.
 * Set ANTHROPIC_API_KEY in the server's environment.
 */

const Body = z.object({
  input: z.object({
    muscles: z.array(z.string().max(40)).min(1).max(12),
    goal: z.string().max(40).nullable(),
    level: z.string().max(20),
    gender: z.string().max(10),
    heightCm: z.number().nullable(),
    currentWeightKg: z.number().nullable(),
    dreamWeightKg: z.number().nullable(),
  }),
  days: z.array(z.object({ index: z.number().int().min(0).max(6), name: z.string().max(12) })).min(1).max(7),
  candidates: z
    .array(z.object({ id: z.string().max(120), name: z.string().max(120), muscle: z.string().max(40), level: z.string().max(20), equipment: z.string().max(60) }))
    .min(1)
    .max(200),
});

const Plan = z.object({
  summary: z.string(),
  days: z.array(
    z.object({
      weekday: z.number().int(),
      name: z.string(),
      focus: z.string(),
      exercises: z.array(z.object({ id: z.string(), sets: z.number().int(), reps: z.number().int() })),
    }),
  ),
});

const SYSTEM = `You are the workout planner inside EVOLVED, a fitness app. You build one week of training for the person from the muscles they picked, their goal and their body numbers.

Rules:
- Make exactly one workout for each training day given, using that day's weekday index.
- Use only exercise ids from the candidate list. Never invent ids.
- Cover every picked muscle across the week, and give each muscle at least 48 hours before it is trained hard again where the days allow it.
- 4 to 6 exercises per workout, compound movements first.
- Sets and reps follow the goal: building muscle or gaining weight about 3-4 sets of 8-12; losing fat 3 sets of 12-15 with little rest; general fitness 3 sets of 10-12. Match the person's level.
- If their dream weight is below their current weight, treat it as fat loss even if the goal says otherwise.
- Workout names are short, like "Glutes & Hamstrings". focus lists the muscles worked.
- summary is one or two friendly sentences, in plain words, on how the week gets them towards their dream body. No medical claims, no promises of results.`;

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json({ error: 'AI planner is not configured' }, { status: 503 });
  }
  let body: z.infer<typeof Body>;
  try {
    body = Body.parse(await request.json());
  } catch {
    return Response.json({ error: 'Bad request' }, { status: 400 });
  }

  const client = new Anthropic();
  try {
    const response = await client.beta.messages.parse({
      model: 'claude-opus-5-5',
      max_tokens: 16000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      output_config: { effort: 'low', format: zodOutputFormat(Plan) },
      system: SYSTEM,
      messages: [
        {
          role: 'user',
          content: `Person:\n${JSON.stringify(body.input)}\n\nTraining days:\n${JSON.stringify(body.days)}\n\nCandidate exercises:\n${JSON.stringify(body.candidates)}`,
        },
      ],
    });
    if (response.stop_reason === 'refusal' || !response.parsed_output) {
      return Response.json({ error: 'No plan' }, { status: 502 });
    }
    return Response.json(response.parsed_output);
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return Response.json({ error: 'Busy, try again' }, { status: 429 });
    if (error instanceof Anthropic.APIError) return Response.json({ error: `AI error ${error.status}` }, { status: 502 });
    return Response.json({ error: 'AI planner failed' }, { status: 500 });
  }
}
