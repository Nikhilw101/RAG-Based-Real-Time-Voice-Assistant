require('dotenv').config();
const elevenlabsService = require('../services/elevenlabsService');

async function listVoices() {
    try {
        console.log('Fetching voices from ElevenLabs...');
        const voices = await elevenlabsService.getVoices();

        console.log('\n--- Available Voices ---');
        voices.forEach(v => {
            console.log(`Name: ${v.name}`);
            console.log(`ID: ${v.voice_id}`);
            console.log(`Category: ${v.category}`);
            console.log(`Labels: ${JSON.stringify(v.labels)}`);
            console.log('------------------------');
        });

        console.log(`\nTotal Voices: ${voices.length}`);
    } catch (error) {
        console.error('Error:', error.message);
    }
}

listVoices();
