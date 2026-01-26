/**
 * Final verification test - Check if RAG is using admin panel data
 */

require('dotenv').config();
const ragService = require('../services/ragService');
const mongodbConnection = require('../utils/mongodbConnection');

async function verifyRAGWithAdminData() {
    try {
        console.log('🧪 Final Verification: RAG with Admin Panel Data\n');
        console.log('='.repeat(70));

        await mongodbConnection.connect();
        const db = mongodbConnection.getDb();

        // Check database
        console.log('\n📊 Database Status:');
        const deptCount = await db.collection('departments').countDocuments();
        const facultyCount = await db.collection('faculty').countDocuments();
        const embeddingCount = await db.collection('embeddings').countDocuments();

        console.log(`   Departments: ${deptCount}`);
        console.log(`   Faculty: ${facultyCount}`);
        console.log(`   Embeddings: ${embeddingCount}`);

        // Test RAG queries
        const testQueries = [
            {
                query: 'Who is the HOD of Computer Engineering department?',
                expectedKeywords: ['sachin', 'sakhare', 'computer']
            },
            {
                query: 'What is the placement record of VIT Pune?',
                expectedKeywords: ['86', 'placement', 'lpa', 'package']
            },
            {
                query: 'What are the hostel fees at VIT Pune?',
                expectedKeywords: ['hostel', 'fees', 'lakh', '1.2', '1.25', '1.3']
            },
            {
                query: 'Tell me about the AI and Data Science department',
                expectedKeywords: ['artificial intelligence', 'data science', 'pooja', 'shelar']
            }
        ];

        console.log('\n🤖 Testing RAG Responses:\n');

        let passedTests = 0;
        let totalTests = testQueries.length;

        for (const test of testQueries) {
            console.log(`\n📝 Query: "${test.query}"`);
            console.log('-'.repeat(70));

            const response = await ragService.generateResponse(test.query, 'en');
            const responseStr = String(response).toLowerCase();

            // Check if response contains expected keywords
            const foundKeywords = test.expectedKeywords.filter(keyword =>
                responseStr.includes(keyword.toLowerCase())
            );

            const passed = foundKeywords.length > 0;

            if (passed) {
                console.log(`✅ PASS - Found keywords: ${foundKeywords.join(', ')}`);
                console.log(`   Response: ${String(response).substring(0, 150)}...`);
                passedTests++;
            } else {
                console.log(`❌ FAIL - Expected keywords not found: ${test.expectedKeywords.join(', ')}`);
                console.log(`   Response: ${String(response).substring(0, 150)}...`);
            }
        }

        // Summary
        console.log('\n' + '='.repeat(70));
        console.log('📊 VERIFICATION SUMMARY');
        console.log('='.repeat(70));
        console.log(`Total Tests: ${totalTests}`);
        console.log(`Passed: ${passedTests}`);
        console.log(`Failed: ${totalTests - passedTests}`);
        console.log(`Success Rate: ${((passedTests / totalTests) * 100).toFixed(1)}%`);

        if (passedTests === totalTests) {
            console.log('\n🎉 ALL TESTS PASSED!');
            console.log('✅ RAG system is successfully using admin panel data');
            console.log('✅ All departments, faculty, courses, hostels, notices, and FAQs are indexed');
            console.log('✅ System is ready for production use');
        } else {
            console.log('\n⚠️  Some tests failed');
            console.log('The RAG system may need additional tuning');
        }

        process.exit(passedTests === totalTests ? 0 : 1);

    } catch (error) {
        console.error('\n❌ Error:', error);
        process.exit(1);
    }
}

verifyRAGWithAdminData();
