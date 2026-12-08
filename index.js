const express = require('express');
const app = express();
app.use(express.json());

// Get secrets from Render's environment variables
const SHARED_SECRET = process.env.SHARED_SECRET;
const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL;

app.post('/alert', async (req, res) => {
    // 1. Verify identity to prevent others from abusing your relay
    const auth = req.headers['x-auth'];
    if (!SHARED_SECRET || auth !== SHARED_SECRET) {
        return res.status(401).send('Unauthorized');
    }

    // 2. Receive the embed from Roblox
    const { embed } = req.body;
    if (!embed || typeof embed !== 'object') {
        return res.status(400).send('Missing embed');
    }

    // 3. Forward to Discord
    try {
        const discordRes = await fetch(DISCORD_WEBHOOK_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ embeds: [embed] }),
        });

        if (discordRes.ok) {
            console.log('Alert forwarded to Discord');
            return res.status(200).send('OK');
        } else {
            console.error('Discord error:', discordRes.status);
            return res.status(502).send('Discord error');
        }
    } catch (err) {
        console.error('Forward failed:', err);
        return res.status(500).send('Internal error');
    }
});

// Health check endpoint (used for Render's health checks and keep-alive)
app.get('/', (req, res) => res.send('Relay is running'));

// Render will inject the PORT environment variable, must use it
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Relay listening on port ${PORT}`);
});
