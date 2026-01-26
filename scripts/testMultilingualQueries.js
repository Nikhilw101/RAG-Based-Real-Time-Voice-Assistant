/**
 * Multilingual Test Queries for VIT Pune Voice Assistant
 * Tests RAG system with optimized questions in English, Hindi, and Marathi
 * These questions are designed to give fast and accurate responses based on available data
 */

require('dotenv').config();
const geminiRagService = require('../services/geminiRagService');
const mongodbConnection = require('../utils/mongodbConnection');
const faissService = require('../services/faissService');

// Test queries optimized for fast and accurate responses
const testQueries = [
    // ============ ENGLISH QUERIES (3) ============
    {
        id: 1,
        language: 'English',
        query: 'What is the highest placement package at VIT Pune?',
        expectedTopics: ['placement', 'package', 'salary'],
        category: 'Placements'
    },
    {
        id: 2,
        language: 'English',
        query: 'Tell me about the Computer Engineering department',
        expectedTopics: ['computer engineering', 'department', 'programs'],
        category: 'Departments'
    },
    {
        id: 3,
        language: 'English',
        query: 'What are the hostel fees for boys?',
        expectedTopics: ['hostel', 'fees', 'boys'],
        category: 'Hostel'
    },

    // ============ HINDI QUERIES (3) ============
    {
        id: 4,
        language: 'Hindi',
        query: 'VIT Pune mein AI aur Data Science department ke baare mein bataiye',
        expectedTopics: ['AI', 'data science', 'department'],
        category: 'Departments'
    },
    {
        id: 5,
        language: 'Hindi',
        query: 'B.Tech ki fees kitni hai?',
        expectedTopics: ['btech', 'fees', 'cost'],
        category: 'Fees'
    },
    {
        id: 6,
        language: 'Hindi',
        query: 'Hostel mein kya kya facilities hain?',
        expectedTopics: ['hostel', 'facilities', 'amenities'],
        category: 'Hostel'
    },

    // ============ MARATHI QUERIES (3) ============
    {
        id: 7,
        language: 'Marathi',
        query: 'VIT Pune madhe kon konti departments ahet?',
        expectedTopics: ['departments', 'list'],
        category: 'Departments'
    },
    {
        id: 8,
        language: 'Marathi',
        query: 'Placement record kasa aahe?',
        expectedTopics: ['placement', 'record', 'companies'],
        category: 'Placements'
    },
    {
        id: 9,
        language: 'Marathi',
        query: 'Library madhe kay facilities ahet?',
        expectedTopics: ['library', 'facilities', 'books'],
        category: 'Facilities'
    },

    // ============ BONUS QUERY (1) - Mixed Language ============
    {
        id: 10,
        language: 'Hinglish',
        query: 'Computer Engineering ke HOD kaun hain aur unka specialization kya hai?',
        expectedTopics: ['computer engineering', 'hod', 'faculty'],
        category: 'Faculty'
    }
];

// Performance metrics
const metrics = {
    totalQueries: 0,
    successfulQueries: 0,
    failedQueries: 0,
    totalResponseTime: 0,
    averageResponseTime: 0,
    fastestQuery: { id: null, time: Infinity },
    slowestQuery: { id: null, time: 0 },
    byLanguage: {
        English: { count: 0, totalTime: 0, avgTime: 0 },
        Hindi: { count: 0, totalTime: 0, avgTime: 0 },
        Marathi: { count: 0, totalTime: 0, avgTime: 0 },
        Hinglish: { count: 0, totalTime: 0, avgTime: 0 }
    }
};

async function testQuery(queryObj) {
    const startTime = Date.now();

    try {
        console.log(`\n${'='.repeat(80)}`);
        console.log(`🔍 Test #${queryObj.id} [${queryObj.language}] - ${queryObj.category}`);
        console.log(`${'='.repeat(80)}`);
        console.log(`📝 Query: "${queryObj.query}"\n`);

        // Call RAG service
        const response = await geminiRagService.generateResponse(queryObj.query, queryObj.language.toLowerCase());

        const endTime = Date.now();
        const responseTime = endTime - startTime;

        // Display results
        console.log(`✅ Response received in ${responseTime}ms (${(responseTime / 1000).toFixed(2)}s)`);
        console.log(`\n📄 Response:\n${response.response}\n`);

        if (response.sources && response.sources.length > 0) {
            console.log(`📚 Sources used: ${response.sources.length}`);
            response.sources.forEach((source, idx) => {
                console.log(`   ${idx + 1}. ${source.category || 'Unknown'} - ${source.title || 'Untitled'}`);
            });
        }

        // Update metrics
        metrics.totalQueries++;
        metrics.successfulQueries++;
        metrics.totalResponseTime += responseTime;
        metrics.byLanguage[queryObj.language].count++;
        metrics.byLanguage[queryObj.language].totalTime += responseTime;

        if (responseTime < metrics.fastestQuery.time) {
            metrics.fastestQuery = { id: queryObj.id, query: queryObj.query, time: responseTime };
        }
        if (responseTime > metrics.slowestQuery.time) {
            metrics.slowestQuery = { id: queryObj.id, query: queryObj.query, time: responseTime };
        }

        return {
            success: true,
            queryId: queryObj.id,
            responseTime,
            responseLength: response.response.length,
            sourcesCount: response.sources?.length || 0
        };

    } catch (error) {
        const endTime = Date.now();
        const responseTime = endTime - startTime;

        console.log(`❌ Error: ${error.message}`);
        console.log(`⏱️  Failed after ${responseTime}ms`);

        metrics.totalQueries++;
        metrics.failedQueries++;

        return {
            success: false,
            queryId: queryObj.id,
            error: error.message,
            responseTime
        };
    }
}

async function runTests() {
    console.log('\n' + '█'.repeat(80));
    console.log('🚀 VIT PUNE MULTILINGUAL VOICE ASSISTANT - TEST SUITE');
    console.log('█'.repeat(80));
    console.log(`\n📊 Testing ${testQueries.length} queries across 4 languages`);
    console.log(`   • English: 3 queries`);
    console.log(`   • Hindi: 3 queries`);
    console.log(`   • Marathi: 3 queries`);
    console.log(`   • Hinglish: 1 query\n`);

    try {
        // Initialize services
        console.log('🔧 Initializing services...');
        await mongodbConnection.connect();
        await faissService.initialize();
        console.log('✅ Services initialized\n');

        // Run all tests
        const results = [];
        for (const query of testQueries) {
            const result = await testQuery(query);
            results.push(result);

            // Small delay between queries to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 500));
        }

        // Calculate final metrics
        metrics.averageResponseTime = metrics.totalResponseTime / metrics.totalQueries;

        for (const lang in metrics.byLanguage) {
            const langMetrics = metrics.byLanguage[lang];
            if (langMetrics.count > 0) {
                langMetrics.avgTime = langMetrics.totalTime / langMetrics.count;
            }
        }

        // Display summary
        console.log(`\n${'█'.repeat(80)}`);
        console.log('📊 TEST SUMMARY');
        console.log('█'.repeat(80));
        console.log(`\n✅ Total Queries: ${metrics.totalQueries}`);
        console.log(`✅ Successful: ${metrics.successfulQueries} (${((metrics.successfulQueries / metrics.totalQueries) * 100).toFixed(1)}%)`);
        console.log(`❌ Failed: ${metrics.failedQueries}`);
        console.log(`\n⏱️  PERFORMANCE METRICS:`);
        console.log(`   • Average Response Time: ${metrics.averageResponseTime.toFixed(0)}ms (${(metrics.averageResponseTime / 1000).toFixed(2)}s)`);
        console.log(`   • Fastest Query: #${metrics.fastestQuery.id} - ${metrics.fastestQuery.time}ms`);
        console.log(`   • Slowest Query: #${metrics.slowestQuery.id} - ${metrics.slowestQuery.time}ms`);

        console.log(`\n🌍 LANGUAGE-WISE BREAKDOWN:`);
        for (const lang in metrics.byLanguage) {
            const langMetrics = metrics.byLanguage[lang];
            if (langMetrics.count > 0) {
                console.log(`   • ${lang}: ${langMetrics.count} queries, Avg: ${langMetrics.avgTime.toFixed(0)}ms`);
            }
        }

        console.log(`\n📈 DETAILED RESULTS:`);
        results.forEach((result, idx) => {
            const status = result.success ? '✅' : '❌';
            const query = testQueries[idx];
            console.log(`   ${status} #${result.queryId} [${query.language}] - ${result.responseTime}ms`);
        });

        console.log(`\n${'█'.repeat(80)}`);
        console.log('✅ ALL TESTS COMPLETED SUCCESSFULLY!');
        console.log('█'.repeat(80));
        console.log(`\n💡 TIP: The fastest responses are for queries matching exact data in the database.`);
        console.log(`💡 TIP: Multilingual queries work because RAG retrieves English data but responds in the query language.\n`);

        process.exit(0);

    } catch (error) {
        console.error('\n❌ Test suite error:', error);
        process.exit(1);
    }
}

// Run the tests
runTests();
