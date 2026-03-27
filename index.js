const express = require('express');
const fetch = require('node-fetch');
const app = express();

app.use(express.json());

const BOT_TOKEN = process.env.BOT_TOKEN;
const YOUR_TELEGRAM_ID = '8467166855';

let reminders = [];

app.get('/', (req, res) => {
    res.send('🚀 NEON Bot работает!');
});

app.get('/keep-alive', (req, res) => {
    res.send('alive');
});

app.post('/add-reminder', (req, res) => {
    const { text, date, time } = req.body;
    
    const [year, month, day] = date.split('-');
    const [hours, minutes] = time.split(':');
    const timestamp = new Date(year, month-1, day, hours, minutes, 0).getTime();
    
    reminders.push({
        id: Date.now(),
        text: text,
        date: date,
        time: time,
        timestamp: timestamp,
        sent: false
    });
    
    console.log(`⏰ Напоминание добавлено: "${text}" на ${date} ${time}`);
    res.json({ success: true, message: 'Напоминание сохранено' });
});

app.post('/add-task', (req, res) => {
    console.log('📝 Задача:', req.body);
    res.json({ success: true });
});

async function sendToTelegram(text) {
    if (!BOT_TOKEN) {
        console.log('❌ BOT_TOKEN не настроен!');
        return false;
    }
    
    try {
        const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: YOUR_TELEGRAM_ID,
                text: text,
                parse_mode: 'HTML'
            })
        });
        const result = await response.json();
        if (result.ok) {
            console.log('✅ Отправлено в Telegram');
            return true;
        } else {
            console.log('❌ Ошибка Telegram:', result.description);
            return false;
        }
    } catch(e) {
        console.log('❌ Ошибка отправки:', e.message);
        return false;
    }
}

setInterval(async () => {
    const now = Date.now();
    const toSend = reminders.filter(r => r.timestamp <= now && !r.sent);
    
    if (toSend.length > 0) {
        console.log(`🕐 Отправляю ${toSend.length} напоминаний...`);
    }
    
    for (const r of toSend) {
        const message = `🔔 НАПОМИНАНИЕ!\n\n📅 ${r.date}\n⏰ ${r.time}\n📝 ${r.text}`;
        const sent = await sendToTelegram(message);
        if (sent) {
            r.sent = true;
            console.log(`📢 Отправлено: ${r.text}`);
        }
    }
}, 60000);

const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`🚀 Сервер запущен на порту ${port}`);
    console.log(`🤖 Telegram бот готов`);
    if (!BOT_TOKEN) {
        console.log(`⚠️ ВНИМАНИЕ: BOT_TOKEN не настроен!`);
    }
});
