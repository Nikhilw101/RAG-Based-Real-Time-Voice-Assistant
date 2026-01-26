/**
 * Simplified Data Migration Script - Part 1: MongoDB Only
 * Migrates data from vitPuneData.json to MongoDB
 * 
 * Run: node scripts/migrateMongoDB.js
 */

// Load environment variables FIRST
require('dotenv').config();

const fs = require('fs').promises;
const { MongoClient, ObjectId } = require('mongodb');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/';
const DB_NAME = process.env.MONGODB_DB_NAME || 'edi_voice_rag';
const JSON_PATH = process.env.DATASET_PATH || './data/vitPuneData.json';

/**
 * Parse VIT Pune JSON data into structured documents
 */
function parseJSONData(data) {
    const documents = [];

    // College overview
    if (data.college) {
        documents.push({
            title: data.college.name,
            content: `${data.college.fullName} is located in ${data.college.location}. Established in ${data.college.established}, it is a ${data.college.type} affiliated with ${data.college.affiliation}. Accreditation: ${data.college.accreditation}. ${data.college.overview}`,
            lang: 'en',
            category: 'college_info',
            metadata: {
                type: 'overview',
                contact: data.college.contact
            }
        });
    }

    // Branches
    if (data.branches && Array.isArray(data.branches)) {
        data.branches.forEach(branch => {
            const content = `${branch.fullName} (${branch.code}) is a ${branch.duration} ${branch.degree} program with an intake of ${branch.intake} students. ${branch.description} 

Key Subjects: ${branch.subjects.join(', ')}

Career Opportunities: ${branch.careerOpportunities.join(', ')}

Faculty: ${branch.faculty}

Labs: ${branch.labs.join(', ')}`;

            documents.push({
                title: `${branch.name} - ${branch.code}`,
                content: content,
                lang: 'en',
                category: 'branches',
                metadata: {
                    branchId: branch.id,
                    code: branch.code,
                    intake: branch.intake
                }
            });
        });
    }

    // Admissions
    if (data.admissions) {
        const adm = data.admissions;
        const content = `Admission to VIT Pune is based on ${adm.entranceExam}. 

Eligibility: ${adm.eligibility}

Admission Process: ${adm.admissionProcess}

Application Mode: ${adm.applicationMode}

Important Dates:
- Application Start: ${adm.importantDates.applicationStart}
- Application End: ${adm.importantDates.applicationEnd}
- Entrance Exam: ${adm.importantDates.entranceExam}
- Counseling: ${adm.importantDates.counseling}`;

        documents.push({
            title: 'Admissions Information',
            content: content,
            lang: 'en',
            category: 'admissions',
            metadata: {
                type: 'admissions'
            }
        });
    }

    // Facilities
    if (data.facilities && Array.isArray(data.facilities)) {
        const content = `VIT Pune offers the following facilities: ${data.facilities.join(', ')}`;

        documents.push({
            title: 'Campus Facilities',
            content: content,
            lang: 'en',
            category: 'facilities',
            metadata: {
                type: 'facilities'
            }
        });
    }

    // Placement
    if (data.placement) {
        const plc = data.placement;
        const content = `VIT Pune Placement Statistics:

Average Package: ${plc.averagePackage}
Highest Package: ${plc.highestPackage}
Placement Rate: ${plc.placementRate}

Top Recruiters: ${plc.topRecruiters.join(', ')}`;

        documents.push({
            title: 'Placement Information',
            content: content,
            lang: 'en',
            category: 'placement',
            metadata: {
                type: 'placement'
            }
        });
    }

    // Research
    if (data.research) {
        const res = data.research;
        const content = `VIT Pune Research Areas: ${res.areas.join(', ')}

${res.publications}

${res.projects}`;

        documents.push({
            title: 'Research Activities',
            content: content,
            lang: 'en',
            category: 'research',
            metadata: {
                type: 'research'
            }
        });
    }

    return documents;
}

async function migrate() {
    const client = new MongoClient(MONGODB_URI);

    try {
        console.log('========================================');
        console.log('🚀 Starting MongoDB Migration');
        console.log('========================================\n');

        // Step 1: Connect to MongoDB
        console.log('📡 Step 1: Connecting to MongoDB...');
        await client.connect();
        const db = client.db(DB_NAME);
        console.log(`✅ Connected to database: ${DB_NAME}\n`);

        // Step 2: Read JSON file
        console.log('📖 Step 2: Reading JSON data...');
        const jsonData = await fs.readFile(JSON_PATH, 'utf-8');
        const data = JSON.parse(jsonData);
        console.log(`✅ JSON data loaded\n`);

        // Step 3: Parse and structure data
        console.log('🔄 Step 3: Parsing and structuring data...');
        const documents = parseJSONData(data);
        console.log(`✅ Parsed ${documents.length} documents\n`);

        // Step 4: Clear existing data
        console.log('🗑️  Step 4: Clearing existing documents...');
        const documentsCollection = db.collection('documents');
        const deleteResult = await documentsCollection.deleteMany({});
        console.log(`✅ Cleared ${deleteResult.deletedCount} existing documents\n`);

        // Step 5: Insert documents
        console.log('💾 Step 5: Inserting documents into MongoDB...');
        const docsWithTimestamps = documents.map(doc => ({
            ...doc,
            createdAt: new Date(),
            updatedAt: new Date()
        }));

        const insertResult = await documentsCollection.insertMany(docsWithTimestamps);
        console.log(`✅ Inserted ${Object.keys(insertResult.insertedIds).length} documents\n`);

        // Step 6: Create indexes
        console.log('🔍 Step 6: Creating indexes...');
        await documentsCollection.createIndexes([
            { key: { lang: 1 } },
            { key: { category: 1 } },
            { key: { createdAt: -1 } },
            { key: { title: 'text', content: 'text' } }
        ]);
        console.log(`✅ Indexes created\n`);

        // Step 7: Verify
        console.log('✅ Step 7: Verifying migration...');
        const count = await documentsCollection.countDocuments();
        const categories = await documentsCollection.distinct('category');

        console.log(`\nMigration Statistics:`);
        console.log(`  Documents: ${count}`);
        console.log(`  Categories: ${categories.join(', ')}`);

        console.log('\n========================================');
        console.log('✅ MongoDB Migration Completed!');
        console.log('========================================\n');

        await client.close();
        process.exit(0);
    } catch (error) {
        console.error('\n❌ Migration failed:', error.message);
        console.error(error.stack);

        await client.close();
        process.exit(1);
    }
}

migrate();
