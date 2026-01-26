const { MongoClient } = require('mongodb');
require('dotenv').config();

const run = async () => {
    const client = new MongoClient(process.env.MONGODB_URI);

    try {
        await client.connect();
        console.log('Connected to MongoDB');

        const adminDb = client.db().admin();
        const dbs = await adminDb.listDatabases();
        console.log('Databases:', dbs.databases.map(d => d.name));

        for (const dbInfo of dbs.databases) {
            const dbName = dbInfo.name;
            if (['admin', 'local', 'config'].includes(dbName)) continue;

            console.log(`\nChecking DB: ${dbName}`);
            const db = client.db(dbName);
            const collections = await db.listCollections().toArray();
            const colNames = collections.map(c => c.name);
            console.log(`Collections: ${colNames.join(', ')}`);

            if (colNames.includes('documents')) {
                console.log(`FOUND 'documents' in ${dbName}!`);
                const collection = db.collection('documents');

                const faculty = await collection.findOne({ category: 'faculty' });
                if (faculty) {
                    console.log('--- FACULTY SAMPLE ---');
                    console.log(JSON.stringify(faculty, null, 2));
                } else {
                    console.log('No faculty in this collection');
                }

                const hostel = await collection.findOne({ category: 'hostels' });
                if (hostel) {
                    console.log('--- HOSTEL SAMPLE ---');
                    console.log(JSON.stringify(hostel, null, 2));
                } else {
                    console.log('No hostels in this collection');
                }

                // If we found data, we can stop
                if (faculty || hostel) break;
            }
        }

    } catch (error) {
        console.error('Error:', error);
    } finally {
        await client.close();
    }
};

run();
