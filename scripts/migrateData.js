/**
 * Data Migration Script
 * Migrates data from vitPuneData.json to MongoDB and builds FAISS index
 * 
 * Run: node scripts/migrateData.js
 */

// Load environment variables FIRST
require('dotenv').config();

const fs = require('fs').promises;
const path = require('path');
const mongodbConnection = require('../utils/mongodbConnection');
const mongodbService = require('../services/mongodbService');
const embeddingService = require('../services/embeddingService');
const faissService = require('../services/faissService');
const chunkingUtility = require('../utils/chunkingUtility');
const logger = require('../utils/logger');

class DataMigration {
    constructor() {
        this.jsonPath = process.env.DATASET_PATH || './data/vitPuneData.json';
    }

    /**
     * Parse VIT Pune JSON data into structured documents
     * @param {Object} data - JSON data
     * @returns {Array<Object>} - Array of document objects
     */
    /**
     * Parse VIT Pune JSON data into structured documents
     * @param {Object} data - JSON data
     * @returns {Array<Object>} - Array of document objects
     */
    parseJSONData(data) {
        const documents = [];

        // 1. College Info
        if (data.college_info) {
            const info = data.college_info;
            const content = `${info.name} (${info.short_name}), established in ${info.established_year}, is a ${info.type} affiliated to ${info.affiliated_to}. 
            Location: ${info.location.address}, ${info.location.city}. 
            Campus Size: ${info.campus_size_acres} acres. 
            Student Strength: ${info.student_strength_total}. 
            Faculty Strength: ${info.faculty_strength_total}.
            Accreditations: ${info.accreditations.join(', ')}.
            Vision: ${info.vision}
            Mission: ${info.mission.join(' ')}
            Contact: Phone: ${info.contact.main_phone}, Email: ${info.contact.general_email}, Website: ${info.contact.website}`;

            documents.push({
                title: 'College Overview',
                content: content,
                lang: 'en',
                category: 'college_info',
                metadata: { type: 'overview' }
            });
        }

        // 2. Administration
        if (data.administration) {
            const admin = data.administration;
            let content = `Principal: ${admin.principal.name} (${admin.principal.email}).\n`;

            if (admin.vice_principals) {
                content += "Vice Principals: " + admin.vice_principals.map(vp => `${vp.name} (${vp.role})`).join(', ') + ".\n";
            }
            if (admin.deans) {
                content += "Deans: " + admin.deans.map(d => `${d.name} (${d.role})`).join(', ') + ".\n";
            }

            documents.push({
                title: 'Administration',
                content: content,
                lang: 'en',
                category: 'administration',
                metadata: { type: 'admin_structure' }
            });
        }

        // 3. Departments
        if (data.departments && Array.isArray(data.departments)) {
            data.departments.forEach(dept => {
                documents.push({
                    title: `Department: ${dept.name} (${dept.dept_id})`,
                    content: `${dept.name} Department. HOD: ${dept.hod}. Faculty Count: ${dept.faculty_count}. Description: ${dept.description}`,
                    lang: 'en',
                    category: 'departments',
                    metadata: { dept_id: dept.dept_id, hod: dept.hod }
                });
            });
        }

        // 4. Courses
        if (data.courses && Array.isArray(data.courses)) {
            data.courses.forEach(course => {
                documents.push({
                    title: `Course: ${course.title}`,
                    content: `${course.title} (${course.course_code}) is a ${course.duration_years}-year ${course.degree} program offered by ${course.department} department. Intake: ${course.intake || 'N/A'}.`,
                    lang: 'en',
                    category: 'courses',
                    metadata: { course_code: course.course_code, degree: course.degree }
                });
            });
        }

        // 5. Faculty
        if (data.faculty && Array.isArray(data.faculty)) {
            data.faculty.forEach(fac => {
                documents.push({
                    title: `Faculty: ${fac.name}`,
                    content: `${fac.name} is a ${fac.designation} in ${fac.department} department. Qualification: ${fac.qualification}. Experience: ${fac.experience_years} years. Research Interests: ${fac.research_interests.join(', ')}. Email: ${fac.email}.`,
                    lang: 'en',
                    category: 'faculty',
                    metadata: { id: fac.id, dept: fac.department }
                });
            });
        }

        // 6. Placements
        if (data.placements) {
            const plc = data.placements;

            // Overall Stats
            if (plc.overall) {
                documents.push({
                    title: 'Placement Statistics 2024',
                    content: `Overall Placement Stats 2024: Total Placed: ${plc.overall.total_placed}/${plc.overall.total_students_eligible}. Placement Rate: ${plc.overall.placement_rate_percent}%. Highest Package: ${plc.overall.highest_package_lpa} LPA. Average Package: ${plc.overall.average_package_lpa} LPA. Median Package: ${plc.overall.median_package_lpa} LPA.`,
                    lang: 'en',
                    category: 'placements',
                    metadata: { type: 'overall_stats', year: 2024 }
                });
            }

            // Branch Stats
            if (plc.branch_stats) {
                let content = "Branch-wise Placement Stats:\n";
                for (const [branch, stats] of Object.entries(plc.branch_stats)) {
                    content += `${branch}: Placed ${stats.placed}/${stats.eligible}, Highest ${stats.highest_lpa} LPA, Avg ${stats.average_lpa} LPA.\n`;
                }
                documents.push({
                    title: 'Branch-wise Placements',
                    content: content,
                    lang: 'en',
                    category: 'placements',
                    metadata: { type: 'branch_stats' }
                });
            }

            // Company History
            if (plc.company_history) {
                const companies = plc.company_history.map(c => `${c.name} (${c.industry}) - Roles: ${c.roles.join(', ')}, Packages: ${c.packages_lpa.join('/')} LPA`).join('\n');
                documents.push({
                    title: 'Recruiting Companies History',
                    content: `History of companies visiting VIT Pune:\n${companies}`,
                    lang: 'en',
                    category: 'placements',
                    metadata: { type: 'companies' }
                });
            }
        }

        // 7. Hostels
        if (data.hostels && Array.isArray(data.hostels)) {
            data.hostels.forEach(hostel => {
                documents.push({
                    title: `Hostel: ${hostel.name}`,
                    content: `${hostel.name} (Capacity: ${hostel.capacity}). Rooms: ${hostel.rooms.join(', ')}. Warden: ${hostel.warden}. Mess: ${hostel.mess}. Amenities: ${hostel.amenities.join(', ')}.`,
                    lang: 'en',
                    category: 'hostels',
                    metadata: { id: hostel.hostel_id }
                });
            });
        }

        // 8. Infrastructure
        if (data.infrastructure) {
            const infra = data.infrastructure;

            // Library
            if (infra.library) {
                documents.push({
                    title: 'Central Library',
                    content: `Central Library has ${infra.library.total_books} books, ${infra.library.ebooks} ebooks, and ${infra.library.journals} journals. Sections: ${infra.library.sections.join(', ')}. Timings: ${infra.library.opening_hours}.`,
                    lang: 'en',
                    category: 'infrastructure',
                    metadata: { type: 'library' }
                });
            }

            // Labs
            if (infra.labs) {
                infra.labs.forEach(lab => {
                    documents.push({
                        title: `Lab: ${lab.name}`,
                        content: `${lab.name} (${lab.department}) has capacity ${lab.capacity}. Equipment: ${lab.equipment.join(', ')}.`,
                        lang: 'en',
                        category: 'infrastructure',
                        metadata: { type: 'lab', id: lab.id }
                    });
                });
            }

            // Sports
            if (infra.sports) {
                documents.push({
                    title: 'Sports Facilities',
                    content: `Sports facilities include: ${infra.sports.facilities.join(', ')}. Contact: ${infra.sports.sports_coach_contact}.`,
                    lang: 'en',
                    category: 'infrastructure',
                    metadata: { type: 'sports' }
                });
            }
        }

        // 9. Events & Clubs
        if (data.clubs_and_societies) {
            const clubs = data.clubs_and_societies.map(c => `${c.name} (${c.type}): ${c.about}. Coordinator: ${c.faculty_coordinator}.`).join('\n');
            documents.push({
                title: 'Clubs and Societies',
                content: `Student Clubs and Societies:\n${clubs}`,
                lang: 'en',
                category: 'student_life',
                metadata: { type: 'clubs' }
            });
        }

        if (data.events_and_fests) {
            data.events_and_fests.forEach(event => {
                documents.push({
                    title: `Event: ${event.name}`,
                    content: `${event.name} is a ${event.type} event. Date: ${event.start_date || event.date}. Highlights: ${event.highlights ? event.highlights.join(', ') : 'N/A'}.`,
                    lang: 'en',
                    category: 'events',
                    metadata: { id: event.id }
                });
            });
        }

        // 10. Admissions Details
        if (data.admissions) {
            const adm = data.admissions;
            documents.push({
                title: 'Admission Details',
                content: `Admission Eligibility: ${adm.eligibility}. Entry Modes: ${adm.entry_modes.join(', ')}. Process: ${adm.application_process}. Fees: B.Tech - ${adm.fees_structure.find(f => f.programme === 'B.Tech')?.tuition_fee_per_year}/year. Important Dates: App Start ${adm.important_dates.application_start}, End ${adm.important_dates.application_end}.`,
                lang: 'en',
                category: 'admissions',
                metadata: { type: 'details' }
            });
        }

        // 11. FAQs
        if (data.faqs) {
            data.faqs.forEach(faq => {
                documents.push({
                    title: `FAQ: ${faq.question}`,
                    content: `Question: ${faq.question}\nAnswer: ${faq.answer}`,
                    lang: 'en',
                    category: 'faq',
                    metadata: { id: faq.q_id }
                });
            });
        }

        // 12. Notices
        if (data.notices) {
            data.notices.forEach(notice => {
                documents.push({
                    title: `Notice: ${notice.title}`,
                    content: `Date: ${notice.date}. ${notice.content}`,
                    lang: 'en',
                    category: 'notices',
                    metadata: { id: notice.notice_id }
                });
            });
        }

        return documents;
    }

    /**
     * Run migration
     */
    async migrate() {
        try {
            logger.info('========================================');
            logger.info('🚀 Starting Data Migration');
            logger.info('========================================');

            // Step 1: Connect to MongoDB
            logger.info('\n📡 Step 1: Connecting to MongoDB...');
            await mongodbConnection.connect();
            await mongodbService.initializeCollections();

            // Step 2: Read JSON file
            logger.info('\n📖 Step 2: Reading JSON data...');
            const jsonData = await fs.readFile(this.jsonPath, 'utf-8');
            const data = JSON.parse(jsonData);
            logger.info(`✅ JSON data loaded`);

            // Step 3: Parse and structure data
            logger.info('\n🔄 Step 3: Parsing and structuring data...');
            let documents;
            try {
                documents = this.parseJSONData(data);
                logger.info(`✅ Parsed ${documents.length} documents`);
            } catch (parseError) {
                logger.error(`❌ Error parsing JSON data: ${parseError.message}`);
                throw parseError;
            }

            // Step 4: Clear existing data (optional - for clean migration)
            logger.info('\n🗑️  Step 4: Clearing existing data...');
            const existingDocs = await mongodbService.getAllDocuments();
            for (const doc of existingDocs) {
                await mongodbService.deleteDocument(doc._id.toString());
            }
            logger.info(`✅ Cleared ${existingDocs.length} existing documents`);

            // Step 5: Insert documents into MongoDB
            logger.info('\n💾 Step 5: Inserting documents into MongoDB...');
            const insertedDocs = [];
            for (const doc of documents) {
                try {
                    const inserted = await mongodbService.createDocument(doc);
                    insertedDocs.push(inserted);
                } catch (insertError) {
                    logger.error(`❌ Error inserting document "${doc.title}": ${insertError.message}`);
                    // Continue with other documents
                }
            }
            logger.info(`✅ Inserted ${insertedDocs.length} documents`);

            if (insertedDocs.length === 0) {
                throw new Error('No documents were inserted. Aborting migration.');
            }

            // Step 6: Generate chunks
            logger.info('\n✂️  Step 6: Generating document chunks...');
            const allChunks = [];
            for (const doc of insertedDocs) {
                const chunks = chunkingUtility.chunkDocument(doc);
                chunks.forEach(chunk => {
                    allChunks.push({
                        doc_id: doc._id,
                        ...chunk
                    });
                });
            }
            logger.info(`✅ Generated ${allChunks.length} chunks`);

            // Step 7: Generate embeddings
            logger.info('\n🧠 Step 7: Generating embeddings (this may take a few minutes)...');
            const chunkTexts = allChunks.map(c => c.chunk);

            // Batch processing for embeddings to avoid timeouts/limits
            const batchSize = 50;
            const embeddings = [];

            for (let i = 0; i < chunkTexts.length; i += batchSize) {
                const batch = chunkTexts.slice(i, i + batchSize);
                logger.info(`   Processing embedding batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(chunkTexts.length / batchSize)}`);
                try {
                    const batchEmbeddings = await embeddingService.generateEmbeddings(batch);
                    embeddings.push(...batchEmbeddings);
                } catch (embError) {
                    logger.error(`❌ Error generating embeddings for batch ${i}: ${embError.message}`);
                    // If a batch fails, we might want to abort or skip. For now, aborting to ensure consistency.
                    throw embError;
                }
            }
            logger.info(`✅ Generated ${embeddings.length} embeddings`);

            // Step 8: Insert embeddings into MongoDB
            logger.info('\n💾 Step 8: Inserting embeddings into MongoDB...');
            const embeddingDocs = allChunks.map((chunk, index) => ({
                ...chunk,
                embedding: embeddings[index]
            }));

            // Filter out any chunks that might miss embeddings due to errors (if we changed logic above)
            const validEmbeddingDocs = embeddingDocs.filter(d => d.embedding);

            const insertedEmbeddings = await mongodbService.bulkCreateEmbeddings(validEmbeddingDocs);
            logger.info(`✅ Inserted ${Object.keys(insertedEmbeddings).length} embeddings`);

            // Step 9: Build FAISS index
            logger.info('\n🔍 Step 9: Building FAISS index...');
            await faissService.initialize();

            const embeddingIds = Object.values(insertedEmbeddings).map(id => id.toString());
            await faissService.addVectors(embeddings, embeddingIds);

            logger.info(`✅ FAISS index built with ${embeddings.length} vectors`);

            // Step 10: Save FAISS index to disk
            logger.info('\n💾 Step 10: Saving FAISS index to disk...');
            await faissService.saveIndex();
            logger.info(`✅ FAISS index saved to ${process.env.FAISS_INDEX_PATH}`);

            // Step 11: Verify migration
            logger.info('\n✅ Step 11: Verifying migration...');
            const stats = {
                documents: (await mongodbService.getAllDocuments()).length,
                embeddings: (await mongodbService.getAllEmbeddings()).length,
                faissVectors: faissService.getStats().totalVectors
            };

            logger.info('Migration Statistics:', stats);

            logger.info('\n========================================');
            logger.info('✅ Migration Completed Successfully!');
            logger.info('========================================');
            logger.info(`\nDocuments: ${stats.documents}`);
            logger.info(`Embeddings: ${stats.embeddings}`);
            logger.info(`FAISS Vectors: ${stats.faissVectors}`);

            // Close connection
            await mongodbConnection.close();

            // Free resources
            chunkingUtility.free();

            process.exit(0);
        } catch (error) {
            logger.error(`\n❌ Migration failed: ${error.message}`);
            logger.error(error.stack);

            // Close connection
            await mongodbConnection.close();

            process.exit(1);
        }
    }
}

// Run migration
const migration = new DataMigration();
migration.migrate();
