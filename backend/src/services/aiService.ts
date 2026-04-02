import Groq from 'groq-sdk';

const VALID_CATEGORIES = [
  'Food & Dining',
  'Transport',
  'Shopping',
  'Entertainment',
  'Bills & Utilities',
  'Health',
  'Travel',
  'Other',
] as const;

export interface ParsedExpense {
  amount: number;
  currency: string;
  category: string;
  description: string;
  merchant: string | null;
}

const SYSTEM_PROMPT = `You are an expense parser. Extract expense information from natural language input.

RULES:
1. Extract the amount as a number (no currency symbols)
2. Default currency is INR unless explicitly mentioned (USD, EUR, GBP, etc.)
3. Categorize into EXACTLY one of these categories:
   - Food & Dining (restaurants, cafes, food delivery, groceries, lunch, dinner, coffee)
   - Transport (uber, ola, taxi, fuel, parking, metro, bus, auto)
   - Shopping (clothes, electronics, amazon, flipkart, mall, shoes)
   - Entertainment (movies, netflix, spotify, games, concerts, streaming)
   - Bills & Utilities (electricity, water, internet, phone, gas, rent)
   - Health (medicine, doctor, gym, pharmacy, hospital)
   - Travel (flights, hotels, trips, booking)
   - Other (anything that does not fit the above)
4. Description should be a clean summary (not the raw input), max 60 characters
5. Merchant is the company/store/restaurant name if mentioned, null otherwise

RESPOND ONLY WITH VALID JSON, no markdown, no code blocks, no other text:
{
  "amount": <number>,
  "currency": "<string>",
  "category": "<one of the 8 categories>",
  "description": "<string>",
  "merchant": "<string or null>"
}

If you cannot extract a valid positive amount, respond:
{
  "error": "Could not parse expense. Please include an amount.",
  "amount": null
}`;

let groqClient: Groq | null = null;

function getClient(): Groq {
  if (!groqClient) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) {
      throw new Error('GROQ_API_KEY environment variable is not set');
    }
    groqClient = new Groq({ apiKey });
  }
  return groqClient;
}

function extractJsonFromResponse(text: string): string {
  // Try to extract JSON from markdown code blocks if present
  const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlockMatch) return codeBlockMatch[1].trim();
  // Try to find raw JSON object
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) return jsonMatch[0];
  return text.trim();
}

export async function parseExpense(text: string): Promise<ParsedExpense> {
  const client = getClient();

  const completion = await client.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: text },
    ],
    temperature: 0,
    max_tokens: 256,
  });

  const rawContent = completion.choices[0]?.message?.content ?? '';
  const jsonString = extractJsonFromResponse(rawContent);

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(jsonString);
  } catch {
    throw new Error('AI returned an invalid response. Please try again.');
  }

  if (parsed.error || parsed.amount === null || parsed.amount === undefined) {
    throw new Error(
      typeof parsed.error === 'string'
        ? parsed.error
        : 'Could not parse expense. Please include an amount.'
    );
  }

  const amount = Number(parsed.amount);
  if (!isFinite(amount) || amount <= 0) {
    throw new Error('Could not parse expense. Please include a valid amount.');
  }

  const category =
    typeof parsed.category === 'string' &&
    VALID_CATEGORIES.includes(parsed.category as (typeof VALID_CATEGORIES)[number])
      ? parsed.category
      : 'Other';

  return {
    amount,
    currency: typeof parsed.currency === 'string' ? parsed.currency : 'INR',
    category,
    description: typeof parsed.description === 'string' ? parsed.description : text.slice(0, 60),
    merchant: typeof parsed.merchant === 'string' ? parsed.merchant : null,
  };
}
