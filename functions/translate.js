exports.handler = async function (event) {
  if (event.httpMethod !== "POST") {
    return { statusCode: 405, body: "Method Not Allowed" };
  }

  const OPENAI_KEY = process.env.OPENAI_API_KEY;

  let text, direction;
  try {
    const body = JSON.parse(event.body);
    text = body.text;
    direction = body.direction || "jp-id";
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: "Invalid request." }) };
  }

  if (!text || !text.trim()) {
    return { statusCode: 400, body: JSON.stringify({ error: "Teks kosong." }) };
  }

  const systemPrompt = direction === "id-jp"
    ? `Kamu adalah penerjemah profesional dari bahasa Indonesia ke bahasa Jepang. Terjemahkan secara alami dan kontekstual — jangan terjemahkan kata per kata secara harfiah. Gunakan ungkapan dan ekspresi yang benar-benar dipakai penutur asli bahasa Jepang sesuai konteksnya. Pertimbangkan nuansa budaya, tingkat kesopanan (keigo), dan konteks percakapan. Keluarkan hanya terjemahannya saja, tanpa penjelasan atau catatan tambahan.`
    : `You are a professional Japanese to Indonesian translator. Translate naturally and contextually — never translate word-for-word literally. Use expressions and phrasing that native Indonesian speakers actually use in the appropriate context. Consider cultural nuance, implied meaning, tone, and conversational context. For example, "お疲れ様でした" should be translated as "Kerja bagus" or "Terima kasih atas kerja kerasnya" — not a stiff literal translation. Output only the translation, no explanations or notes.`;

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${OPENAI_KEY}`
      },
      body: JSON.stringify({
        model: "gpt-4o",
        max_tokens: 1024,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: text }
        ]
      })
    });

    const data = await response.json();

    if (data.error) {
      return { statusCode: 500, body: JSON.stringify({ error: data.error.message }) };
    }

    const translation = data.choices[0].message.content.trim();
    return {
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ translation })
    };

  } catch (err) {
    return {
      statusCode: 503,
      body: JSON.stringify({ error: "Tidak dapat terhubung ke OpenAI. Periksa koneksi internet." })
    };
  }
};
