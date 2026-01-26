/**
 * Migrate data from separate collections to unified documents collection
 * This fixes the admin panel showing 0 items
 */

require('dotenv').config();
const mongodbConnection = require('../utils/mongodbConnection');

async function migrateToUnifiedCollection() {
    try {
        console.log('🔄 Migrating data to unified documents collection...\n');

        await mongodbConnection.connect();
        const db = mongodbConnection.getDb();

        let totalMigrated = 0;

        // 1. Migrate Departments
        console.log('📚 Migrating Departments...');
        const departments = await db.collection('departments').find({}).toArray();
        for (const dept of departments) {
            const doc = {
                title: `Department: ${dept.name}`,
                content: `${dept.description} Head of Department: ${dept.hod}. Established: ${dept.established}. Programs: ${dept.programs?.join(', ')}. Contact: ${dept.contact}`,
                lang: 'en',
                category: 'departments',
                metadata: {
                    dept_id: dept.code,
                    name: dept.name,
                    hod: dept.hod,
                    established: dept.established,
                    programs: dept.programs,
                    labs: dept.labs,
                    contact: dept.contact,
                    accreditation: dept.accreditation,
                    intake: dept.intake
                },
                createdAt: new Date(),
                updatedAt: new Date(),
                version: 1
            };
            await db.collection('documents').insertOne(doc);
            totalMigrated++;
        }
        console.log(`✅ Migrated ${departments.length} departments`);

        // 2. Migrate Faculty
        console.log('\n👨‍🏫 Migrating Faculty...');
        const faculty = await db.collection('faculty').find({}).toArray();
        for (const fac of faculty) {
            const doc = {
                title: `Faculty: ${fac.name}`,
                content: `${fac.name}, ${fac.designation} in ${fac.department} department. Qualification: ${fac.qualification}. Specialization: ${fac.specialization}. Experience: ${fac.experience} years. Research Interests: ${fac.researchInterests?.join(', ')}. Email: ${fac.email}`,
                lang: 'en',
                category: 'faculty',
                metadata: {
                    name: fac.name,
                    department: fac.department,
                    designation: fac.designation,
                    qualification: fac.qualification,
                    specialization: fac.specialization,
                    experience: fac.experience,
                    email: fac.email,
                    publications: fac.publications,
                    researchInterests: fac.researchInterests
                },
                createdAt: new Date(),
                updatedAt: new Date(),
                version: 1
            };
            await db.collection('documents').insertOne(doc);
            totalMigrated++;
        }
        console.log(`✅ Migrated ${faculty.length} faculty members`);

        // 3. Migrate Courses
        console.log('\n📖 Migrating Courses...');
        const courses = await db.collection('courses').find({}).toArray();
        for (const course of courses) {
            const doc = {
                title: `Course: ${course.code} - ${course.name}`,
                content: `${course.name} (${course.code}). Department: ${course.department}. Credits: ${course.credits}. Semester: ${course.semester}. Description: ${course.description} Syllabus: ${course.syllabus?.join(', ')}`,
                lang: 'en',
                category: 'courses',
                metadata: {
                    code: course.code,
                    name: course.name,
                    department: course.department,
                    credits: course.credits,
                    semester: course.semester,
                    description: course.description,
                    prerequisites: course.prerequisites,
                    syllabus: course.syllabus
                },
                createdAt: new Date(),
                updatedAt: new Date(),
                version: 1
            };
            await db.collection('documents').insertOne(doc);
            totalMigrated++;
        }
        console.log(`✅ Migrated ${courses.length} courses`);

        // 4. Migrate Hostels
        console.log('\n🏠 Migrating Hostels...');
        const hostels = await db.collection('hostels').find({}).toArray();
        for (const hostel of hostels) {
            const doc = {
                title: `Hostel: ${hostel.name}`,
                content: `${hostel.name} (${hostel.type}). Capacity: ${hostel.capacity} students. Warden: ${hostel.warden}. Facilities: ${hostel.facilities?.join(', ')}. Annual Fees: ₹${hostel.fees}. Contact: ${hostel.contact}. Address: ${hostel.address}`,
                lang: 'en',
                category: 'hostels',
                metadata: {
                    name: hostel.name,
                    type: hostel.type,
                    capacity: hostel.capacity,
                    warden: hostel.warden,
                    facilities: hostel.facilities,
                    fees: hostel.fees,
                    contact: hostel.contact,
                    address: hostel.address
                },
                createdAt: new Date(),
                updatedAt: new Date(),
                version: 1
            };
            await db.collection('documents').insertOne(doc);
            totalMigrated++;
        }
        console.log(`✅ Migrated ${hostels.length} hostels`);

        // 5. Migrate Notices
        console.log('\n📢 Migrating Notices...');
        const notices = await db.collection('notices').find({}).toArray();
        for (const notice of notices) {
            const doc = {
                title: `Notice: ${notice.title}`,
                content: `${notice.content} Category: ${notice.category}. Priority: ${notice.priority}. Target Audience: ${notice.targetAudience?.join(', ')}`,
                lang: 'en',
                category: 'notices',
                metadata: {
                    title: notice.title,
                    content: notice.content,
                    category: notice.category,
                    priority: notice.priority,
                    validFrom: notice.validFrom,
                    validTill: notice.validTill,
                    targetAudience: notice.targetAudience
                },
                createdAt: new Date(),
                updatedAt: new Date(),
                version: 1
            };
            await db.collection('documents').insertOne(doc);
            totalMigrated++;
        }
        console.log(`✅ Migrated ${notices.length} notices`);

        // 6. Migrate FAQs
        console.log('\n❓ Migrating FAQs...');
        const faqs = await db.collection('faqs').find({}).toArray();
        for (const faq of faqs) {
            const doc = {
                title: `FAQ: ${faq.question}`,
                content: `Question: ${faq.question} Answer: ${faq.answer} Category: ${faq.category}`,
                lang: 'en',
                category: 'faqs',
                metadata: {
                    question: faq.question,
                    answer: faq.answer,
                    category: faq.category,
                    tags: faq.tags
                },
                createdAt: new Date(),
                updatedAt: new Date(),
                version: 1
            };
            await db.collection('documents').insertOne(doc);
            totalMigrated++;
        }
        console.log(`✅ Migrated ${faqs.length} FAQs`);

        // Verify migration
        console.log('\n📊 Verification:');
        const docCount = await db.collection('documents').countDocuments();
        console.log(`   Total documents in unified collection: ${docCount}`);
        console.log(`   Total migrated: ${totalMigrated}`);

        console.log('\n✅ Migration completed successfully!');
        console.log('🎯 Admin panel should now show all data');
        console.log('\n📝 Next step: Refresh admin panel and verify all menu items show data');

        process.exit(0);
    } catch (error) {
        console.error('❌ Migration error:', error);
        process.exit(1);
    }
}

migrateToUnifiedCollection();
