const express = require('express');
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
    
    console.log('📥 Получено напоминание:', { text, date, time });
    
    if (!text || !date || !time) {
        return res.status(400).json({ success: false, error: 'Missing fields' });
    }
    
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
    
    console.log(`⏰ Напоминание сохранено: "${text}" на ${date} ${time}`);
    res.json({ success: true });
});

app.post('/add-task', (req, res) => {
    console.log('📝 Задача получена:', req.body);
    res.json({ success: true });
});

// Отправка в Telegram
async function sendToTelegram(text) {
    if (!BOT_TOKEN) {
        console.log('❌ ОШИБКА: BOT_TOKEN не настроен! Добавь переменную окружения BOT_TOKEN');
        return false;
    }
    
    try {
        const url = `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`;
        
        // Используем http/https модуль вместо fetch для совместимости
        const https = require('https');
        const urlObj = new URL(url);
        
        const data = JSON.stringify({
            chat_id: YOUR_TELEGRAM_ID,
            text: text,
            parse_mode: 'HTML'
        });
        
        const options = {
            hostname: urlObj.hostname,
            path: urlObj.pathname,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Content-Length': Buffer.byteLength(data)
            }
        };
        
        return new Promise((resolve) => {
            const req = https.request(options, (res) => {
                let body = '';
                res.on('data', (chunk) => body += chunk);
                res.on('end', () => {
                    try {
                        const result = JSON.parse(body);
                        if (result.ok) {
                            console.log('✅ Отправлено в Telegram');
                            resolve(true);
                        } else {
                            console.log('❌ Ошибка Telegram:', result.description);
                            resolve(false);
                        }
                    } catch(e) {
                        console.log('❌ Ошибка парсинга ответа');
                        resolve(false);
                    }
                });
            });
            
            req.on('error', (e) => {
                console.log('❌ Ошибка отправки:', e.message);
                resolve(false);
            });
            
            req.write(data);
            req.end();
        });
        
    } catch(e) {
        console.log('❌ Ошибка:', e.message);
        return false;
    }
}

// Проверка напоминаний каждую минуту
setInterval(async () => {
    const now = Date.now();
    const toSend = reminders.filter(r => r.timestamp <= now && !r.sent);
    
    if (toSend.length > 0) {
        console.log(`🕐 Найдено ${toSend.length} напоминаний для отправки`);
    }
    
    for (const r of toSend) {
        const message = `🔔 НАПОМИНАНИЕ!\n\n📅 ${r.date}\n⏰ ${r.time}\n📝 ${r.text}`;
        const sent = await sendToTelegram(message);
        if (sent) {
            r.sent = true;
            console.log(`📢 Отправлено: "${r.text}"`);
        } else {
            console.log(`⚠️ Не удалось отправить: "${r.text}", попробуем позже`);
        }
    }
}, 60000);

const port = process.env.PORT || 3000;
app.listen(port, () => {
    console.log(`🚀 Сервер запущен на порту ${port}`);
    console.log(`📡 Адрес: http://localhost:${port}`);
    if (BOT_TOKEN) {
        console.log(`🤖 Telegram бот готов (токен: ${BOT_TOKEN.substring(0, 10)}...)`);
    } else {
        console.log(`⚠️ ВНИМАНИЕ: BOT_TOKEN не настроен! Напоминания не будут отправляться`);
        console.log(`💡 Добавь переменную окружения BOT_TOKEN в настройках сервиса`);
    }
});
