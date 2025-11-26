export type StationEntry = { station: number; total: number | null };
export type ScorecardExtraction = {
  stations: StationEntry[];
  grand_total: number | null;
};

async function fileToDataUrl(file: File): Promise<string> {
  const r = new FileReader();
  return new Promise((res, rej) => {
    r.onload = () => res(String(r.result));
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

export async function analyzeScorecardDirect(
  image: File | string,
  apiKey: string,
  model = "gpt-4.1-mini"
): Promise<ScorecardExtraction> {
  const imageUrl = typeof image === "string" ? image : await fileToDataUrl(image);

  const schema = {
    type: "object",
    additionalProperties: false,
    properties: {
      stations: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          properties: {
            station: { type: "integer", minimum: 1 },
            total: { type: "integer", minimum: 0, maximum: 10, nullable: true }
          },
          required: ["station", "total"]
        }
      },
      grand_total: { type: "integer", minimum: 0, nullable: true }
    },
    required: ["stations", "grand_total"]
  } as const;

  const task =
    "You are reading a Super Sporting/clay shooting scorecard image.\n" +
    "Extract the numeric TOTAL for each station and the GRAND TOTAL.\n" +
    "If any station/total is unreadable or missing, set that value to '-'.\n" +
    "All markings in the total column will be a number.  Ensure the number 1 isn't skipped if its written as a vertical line.\n" +
    "Return only JSON that matches the provided schema.";

  const resp = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Authorization": `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: "system", content: "You are a careful data extraction engine." },
        {
          role: "user",
          content: [
            { type: "text", text: task },
            { type: "image_url", image_url: { url: imageUrl } }
          ]
        }
      ],

      response_format: {
        type: "json_schema",
        json_schema: {
          name: "scorecard_extraction",
          schema,
          strict: true
        }
      },
      temperature: 1
    })
  });

  if (!resp.ok) {
    const msg = await resp.text().catch(() => "");
    throw new Error(`OpenAI error ${resp.status}: ${msg || resp.statusText}`);
  }

  const data = await resp.json();
  
  // Chat Completions returns the JSON in choices[0].message.content
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("No JSON in response");
  return JSON.parse(text) as ScorecardExtraction;
}
