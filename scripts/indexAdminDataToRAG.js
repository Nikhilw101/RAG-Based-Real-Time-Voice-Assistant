/**
 * Index all admin panel data into RAG system
 * This ensures departments, faculty, courses, hostels, notices, and FAQs are searchable
 */

require('dotenv').config();
const mongodbConnection = require('../utils/mongodbConnection');
const mongodbService = require('../services/mongodbService');
const embeddingService = require('../services/embeddingService');
const faissService = require('../services/faissService');

async function indexAdminData() {
    try {
        console.log('🚀 Starting admin data indexing for RAG...\n');

        await mongodbConnection.connect();
        await mongodbService.connect();
        await faissService.initialize();

        // The final index is rebuilt from MongoDB after all admin content is
        // embedded, so discard any stale vectors loaded above.
        faissService.vectors = [];
        faissService.ids = [];

        const db = mongodbConnection.getDb();

        // Clear old embeddings for admin data categories
        console.log('🧹 Clearing old admin data embeddings...');
        const categoriesToClear = ['department', 'faculty', 'course', 'hostel', 'notice', 'faq'];
        for (const category of categoriesToClear) {
            const result = await db.collection('embeddings').deleteMany({ category });
            console.log(`   Deleted ${result.deletedCount} ${category} embeddings`);
        }

        let totalIndexed = 0;

        // 1. Index Departments
        console.log('\n📚 Indexing Departments...');
        const departments = await db.collection('departments').find({}).toArray();
        for (const dept of departments) {
            const text = `Department: ${dept.name} (${dept.code}). ${dept.description} Head of Department: ${dept.hod}. Programs offered: ${dept.programs?.join(', ')}. Contact: ${dept.contact}`;

            const embedding = await embeddingService.generateEmbedding(text, 'search_document');

            const embDoc = await mongodbService.createEmbedding({
                doc_id: dept._id,
                chunk_index: 0,
                chunk: text,
                embedding: embedding,
                category: 'department',
                title: dept.name,
                lang: 'en'
            });

            await faissService.addVectors([embedding], [embDoc._id.toString()]);
            totalIndexed++;
        }
        console.log(`✅ Indexed ${departments.length} departments`);

        // 2. Index Faculty
        console.log('\n👨‍🏫 Indexing Faculty...');
        const faculty = await db.collection('faculty').find({}).toArray();
        for (const fac of faculty) {
            const text = `Faculty: ${fac.name}, ${fac.designation} in ${fac.department} department. Qualification: ${fac.qualification}. Specialization: ${fac.specialization}. Experience: ${fac.experience} years. Email: ${fac.email}. Research interests: ${fac.researchInterests?.join(', ')}`;

            const embedding = await embeddingService.generateEmbedding(text, 'search_document');

            const embDoc = await mongodbService.createEmbedding({
                doc_id: fac._id,
                chunk_index: 0,
                chunk: text,
                embedding: embedding,
                category: 'faculty',
                title: fac.name,
                lang: 'en'
            });

            await faissService.addVectors([embedding], [embDoc._id.toString()]);
            totalIndexed++;
        }
        console.log(`✅ Indexed ${faculty.length} faculty members`);

        // 3. Index Courses
        console.log('\n📖 Indexing Courses...');
        const courses = await db.collection('courses').find({}).toArray();
        for (const course of courses) {
            const text = `Course: ${course.code} - ${course.name}. Department: ${course.department}. Credits: ${course.credits}. Semester: ${course.semester}. Description: ${course.description} Prerequisites: ${course.prerequisites?.join(', ')}. Syllabus: ${course.syllabus?.join(', ')}`;

            const embedding = await embeddingService.generateEmbedding(text, 'search_document');

            const embDoc = await mongodbService.createEmbedding({
                doc_id: course._id,
                chunk_index: 0,
                chunk: text,
                embedding: embedding,
                category: 'course',
                title: `${course.code} - ${course.name}`,
                lang: 'en'
            });

            await faissService.addVectors([embedding], [embDoc._id.toString()]);
            totalIndexed++;
        }
        console.log(`✅ Indexed ${courses.length} courses`);

        // 4. Index Hostels
        console.log('\n🏠 Indexing Hostels...');
        const hostels = await db.collection('hostels').find({}).toArray();
        for (const hostel of hostels) {
            const text = `Hostel: ${hostel.name} (${hostel.type}). Capacity: ${hostel.capacity} students. Warden: ${hostel.warden}. Facilities: ${hostel.facilities?.join(', ')}. Annual fees: ₹${hostel.fees}. Contact: ${hostel.contact}. Address: ${hostel.address}`;

            const embedding = await embeddingService.generateEmbedding(text, 'search_document');

            const embDoc = await mongodbService.createEmbedding({
                doc_id: hostel._id,
                chunk_index: 0,
                chunk: text,
                embedding: embedding,
                category: 'hostel',
                title: hostel.name,
                lang: 'en'
            });

            await faissService.addVectors([embedding], [embDoc._id.toString()]);
            totalIndexed++;
        }
        console.log(`✅ Indexed ${hostels.length} hostels`);

        // 5. Index Notices
        console.log('\n📢 Indexing Notices...');
        const notices = await db.collection('notices').find({}).toArray();
        for (const notice of notices) {
            const text = `Notice: ${notice.title}. Category: ${notice.category}. Priority: ${notice.priority}. ${notice.content} Target audience: ${notice.targetAudience?.join(', ')}`;

            const embedding = await embeddingService.generateEmbedding(text, 'search_document');

            const embDoc = await mongodbService.createEmbedding({
                doc_id: notice._id,
                chunk_index: 0,
                chunk: text,
                embedding: embedding,
                category: 'notice',
                title: notice.title,
                lang: 'en'
            });

            await faissService.addVectors([embedding], [embDoc._id.toString()]);
            totalIndexed++;
        }
        console.log(`✅ Indexed ${notices.length} notices`);

        // 6. Index FAQs
        console.log('\n❓ Indexing FAQs...');
        const faqs = await db.collection('faqs').find({}).toArray();
        for (const faq of faqs) {
            const text = `Question: ${faq.question} Answer: ${faq.answer} Category: ${faq.category}`;

            const embedding = await embeddingService.generateEmbedding(text, 'search_document');

            const embDoc = await mongodbService.createEmbedding({
                doc_id: faq._id,
                chunk_index: 0,
                chunk: text,
                embedding: embedding,
                category: 'faq',
                title: faq.question,
                lang: 'en'
            });

            await faissService.addVectors([embedding], [embDoc._id.toString()]);
            totalIndexed++;
        }
        console.log(`✅ Indexed ${faqs.length} FAQs`);

        // Rebuild the in-memory index from MongoDB so it also contains any
        // uploaded-document vectors that were not part of this pass.
        console.log('\n💾 Rebuilding vector index from MongoDB...');
        const allEmbeddings = await mongodbService.getAllEmbeddingVectors();
        faissService.vectors = [];
        faissService.ids = [];
        for (const row of allEmbeddings) {
            if (!Array.isArray(row.embedding) || row.embedding.length !== faissService.dimension) {
                continue;
            }
            faissService.vectors.push(new Float32Array(row.embedding));
            faissService.ids.push(row._id.toString());
        }
        faissService.isInitialized = true;
        console.log(`   Vectors in MongoDB: ${faissService.vectors.length}`);

        await faissService.saveIndex();

        console.log('\n✅ Admin data indexing completed!');
        console.log(`📊 Total items indexed: ${totalIndexed}`);
        console.log(`📈 FAISS vectors: ${faissService.count()}`);

        console.log('\n🎯 RAG System Ready:');
        console.log('   - All admin panel data is now searchable');
        console.log('   - Departments, Faculty, Courses, Hostels, Notices, FAQs indexed');
        console.log('   - RAG will prioritize uploaded_document > admin data > web search');

        process.exit(0);
    } catch (error) {
        console.error('❌ Indexing error:', error);
        process.exit(1);
    }
}

indexAdminData();
