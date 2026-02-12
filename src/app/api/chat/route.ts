import { NextResponse } from 'next/server';
import { readSession } from '@/lib/auth';
import { getOpenAIClient } from '@/lib/openai';

export async function POST(req: Request) {
  try {
    const { prompt, mode } = await req.json();
    if (!prompt) return NextResponse.json({ error: 'Пустой запрос' }, { status: 400 });

    const isGuest = mode === 'guest';
    const session = await readSession();
    if (!isGuest && !session) {
      return NextResponse.json({ error: 'Нужен вход' }, { status: 401 });
    }

    let answer = 'К сожалению, не удалось получить ответ.';

    try {
      const openai = getOpenAIClient();
      const completion = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content:
              'Ты — виртуальный депутат. Отвечай коротко, ясно и по делу, помогая гражданам и депутатам. Учитывай российский контекст и законодательство.'
          },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3
      });
      answer = completion.choices[0]?.message?.content?.trim() || answer;
    } catch (err) {
      answer = 'Сейчас нет подключения к OpenAI. Попробуйте позже или проверьте ключ.';
    }

    // Больше не сохраняем автоматически; сохраняет клиент по кнопке
    return NextResponse.json({ answer });
  } catch (err) {
    return NextResponse.json({ error: 'Ошибка на сервере' }, { status: 500 });
  }
}
