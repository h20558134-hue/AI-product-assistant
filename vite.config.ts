import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {GoogleGenAI} from '@google/genai';

export default defineConfig(() => {
  return {
    plugins: [
      react(), 
      tailwindcss(),
      {
        name: 'api-advisor-plugin',
        configureServer(server) {
          server.middlewares.use(async (req, res, next) => {
            if (req.url && req.url.startsWith('/api/advisor')) {
              if (req.method !== 'POST') {
                res.writeHead(405, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: 'Method not allowed. Use POST.' }));
                return;
              }

              try {
                let body = '';
                for await (const chunk of req) {
                  body += chunk;
                }
                
                let payload;
                try {
                  payload = JSON.parse(body);
                } catch (e) {
                  res.writeHead(400, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify({ error: 'Invalid JSON payload' }));
                  return;
                }

                const { action, items, basket } = payload;
                const apiKey = process.env.GEMINI_API_KEY;

                if (!apiKey) {
                  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                  res.end(JSON.stringify({ 
                    error: 'GEMINI_API_KEY не настроен. Пожалуйста, добавьте его в панель Secrets в AI Studio.',
                    isConfigError: true
                  }));
                  return;
                }

                const ai = new GoogleGenAI({
                  apiKey: apiKey,
                  httpOptions: {
                    headers: {
                      'User-Agent': 'aistudio-build',
                    }
                  }
                });

                if (action === 'estimate_custom') {
                  const prompt = `
You are a helpful Russian grocery shopping price estimator.
For the following list of custom products entered by the user: ${JSON.stringify(items)}
Identify a realistic category for each ("vegetables", "meat", "fish", or "groceries").
Provide realistic estimated prices in Russian Rubles (₽) for four stores: SPAR, Пятерочка, Лента, Чижик.
Reflect actual relative price positioning in Russia:
- SPAR: premium selection, high quality, fresh focus, prices are highest (e.g. 1.25x of average)
- Пятерочка: neighborhood discounter, very popular, budget/mid prices
- Лента: hypermarket, massive catalog, moderate mid-range prices, good seafood and meat deals
- Чижик: hard discounter, super cheap prices but limited assortment, lowest prices (sometimes not available - set 0 if it wouldn't typically be sold there, e.g. rare seafood)

Return the response strictly as a JSON object of this format:
{
  "estimates": [
    {
      "name": "Product Name in Russian capitalized (e.g. Яблоки Гала)",
      "category": "vegetables" | "meat" | "fish" | "groceries",
      "sparPrice": number,
      "pyaterochkaPrice": number,
      "lentaPrice": number,
      "chizhikPrice": number,
      "unit": "шт" | "кг" | "уп",
      "note": "Очень краткий лайфхак на русском языке (до 10 слов)"
    }
  ]
}
Return only the raw JSON. No markdown backticks, no wrap, no extra text.
`;

                  const response = await ai.models.generateContent({
                    model: 'gemini-3.5-flash',
                    contents: prompt,
                    config: {
                      responseMimeType: 'application/json',
                    }
                  });

                  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                  res.end(response.text || '{}');
                } else if (action === 'recipe_or_advice') {
                  const prompt = `
You are a friendly electronic Russian grocery shopping assistant ("Электронный помощник по выбору продуктов").
Based on this shopping basket selected by the user: ${JSON.stringify(basket)}
Provide:
1. A brief comparative summary of which store (SPAR, Пятерочка, Лента, Чижик) would be best for this specific combination and why in Russian.
2. A creative Russian recipe ("Умный рецепт от ИИ") that can be cooked using some or all of these ingredients, including any small extra ingredients they might need.
3. A few practical lifehacks for shopping these items in Russia.

Return the response strictly as a JSON object of this format:
{
  "bestStoreTip": "Текст сравнения магазинов на русском языке...",
  "recipe": {
    "title": "Название рецепта",
    "description": "Краткое аппетитное описание",
    "steps": ["шаг 1", "шаг 2", "шаг 3"],
    "additionalNeeded": ["ингредиент 1", "ингредиент 2"]
  },
  "lifehacks": ["лайфхак 1", "лайфхак 2"]
}
Return only the raw JSON. No markdown backticks, no wrap, no extra text.
`;

                  const response = await ai.models.generateContent({
                    model: 'gemini-3.5-flash',
                    contents: prompt,
                    config: {
                      responseMimeType: 'application/json',
                    }
                  });

                  res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
                  res.end(response.text || '{}');
                } else {
                  res.writeHead(400, { 'Content-Type': 'application/json' });
                  res.end(JSON.stringify({ error: 'Unknown action' }));
                }
              } catch (error: any) {
                res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
                res.end(JSON.stringify({ error: error.message || 'Ошибка выполнения запроса к AI.' }));
              }
            } else {
              next();
            }
          });
        }
      }
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
