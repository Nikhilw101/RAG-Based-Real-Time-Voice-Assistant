/**
 * Comprehensive RAG Test
 * Verifies that the system fetches detailed data from the dataset
 * and only uses web fallback when appropriate
 */

require('dotenv').config();
const ragService = require('../services/ragService');

async function comprehensiveTest() {
    console.log('🧪 COMPREHENSIVE RAG SYSTEM TEST\n');
    console.log('='.repeat(80));

    const tests = [
        {
            category: '🏫 College Information',
            query: "What are VIT Pune's accreditations and when was it established?",
            expectedSource: 'college_info',
            shouldHaveWebSearch: false,
            keywords: ['NBA', 'NAAC', '1983', 'accreditation']
        },
        {
            category: '👨‍💼 Administration',
            query: "Who is the principal of VIT Pune and what is their contact?",
            expectedSource: 'administration',
            shouldHaveWebSearch: false,
            keywords: ['Sachin Vernekar', 'principal@vit.edu']
        },
        {
            category: '🎓 Departments',
            query: "Tell me about the Computer Science department HOD and faculty count",
            expectedSource: 'departments',
            shouldHaveWebSearch: false,
            keywords: ['Rohit Shinde', 'CSE', 'faculty']
        },
        {
            category: '📚 Courses',
            query: "What is the intake and duration for B.Tech AI and Data Science?",
            expectedSource: 'courses',
            shouldHaveWebSearch: false,
            keywords: ['60', '4', 'AI', 'Data Science']
        },
        {
            category: '👩‍🏫 Faculty',
            query: "Tell me about Dr. Anjali Sharma's research interests and publications",
            expectedSource: 'faculty',
            shouldHaveWebSearch: false,
            keywords: ['Distributed Systems', 'Cloud', '40', 'publications']
        },
        {
            category: '💼 Placements',
            query: "What are the placement statistics and top recruiters at VIT Pune?",
            expectedSource: 'placements',
            shouldHaveWebSearch: false,
            keywords: ['placement', 'package', 'recruiter']
        },
        {
            category: '🏠 Hostels',
            query: "Tell me about the hostel facilities and capacity",
            expectedSource: 'hostels',
            shouldHaveWebSearch: false,
            keywords: ['hostel', 'capacity', 'amenities']
        },
        {
            category: '🔬 Infrastructure',
            query: "What library and lab facilities are available?",
            expectedSource: 'infrastructure',
            shouldHaveWebSearch: false,
            keywords: ['library', 'lab']
        },
        {
            category: '📝 Admissions',
            query: "What is the admission process and eligibility criteria?",
            expectedSource: 'admissions',
            shouldHaveWebSearch: false,
            keywords: ['admission', 'eligibility', 'JEE', 'MHT-CET']
        },
        {
            category: '❓ FAQs',
            query: "What are the scholarship options available?",
            expectedSource: 'faqs',
            shouldHaveWebSearch: false,
            keywords: ['scholarship']
        },
        {
            category: '🌐 Web Fallback Test',
            query: "What is the current weather in Pune?",
            expectedSource: 'web_search',
            shouldHaveWebSearch: true,
            keywords: ['web', 'search']
        }
    ];

    let passedTests = 0;
    let failedTests = 0;
    const results = [];

    for (const test of tests) {
        console.log(`\n${test.category}`);
        console.log('-'.repeat(80));
        console.log(`Query: "${test.query}"`);

        try {
            const response = await ragService.generateResponse(test.query);

            // Check sources
            const hasExpectedSource = response.sources.some(s => s.category === test.expectedSource);
            const hasWebSearch = response.sources.some(s => s.category === 'web_search');

            // Check keywords in answer
            const answerLower = response.answer.toLowerCase();
            const foundKeywords = test.keywords.filter(kw =>
                answerLower.includes(kw.toLowerCase())
            );

            // Determine if test passed
            const sourceCheck = hasExpectedSource;
            const webSearchCheck = hasWebSearch === test.shouldHaveWebSearch;
            const keywordCheck = foundKeywords.length > 0;

            const passed = sourceCheck && webSearchCheck && keywordCheck;

            if (passed) {
                passedTests++;
                console.log('✅ PASSED');
            } else {
                failedTests++;
                console.log('❌ FAILED');
            }

            console.log(`\nSources (${response.sources.length}):`);
            response.sources.forEach((s, i) => {
                const marker = s.category === test.expectedSource ? '✓' : ' ';
                console.log(`  ${marker} ${i + 1}. [${s.category}] ${s.title} (Score: ${s.score.toFixed(3)})`);
            });

            console.log(`\nAnswer Preview (${response.answer.length} chars):`);
            console.log(response.answer.substring(0, 200) + '...');

            console.log(`\nValidation:`);
            console.log(`  ${sourceCheck ? '✓' : '✗'} Expected source '${test.expectedSource}': ${hasExpectedSource ? 'Found' : 'Not found'}`);
            console.log(`  ${webSearchCheck ? '✓' : '✗'} Web search: ${hasWebSearch ? 'Triggered' : 'Not triggered'} (Expected: ${test.shouldHaveWebSearch ? 'Yes' : 'No'})`);
            console.log(`  ${keywordCheck ? '✓' : '✗'} Keywords found: ${foundKeywords.length}/${test.keywords.length} (${foundKeywords.join(', ')})`);

            results.push({
                category: test.category,
                query: test.query,
                passed,
                hasExpectedSource,
                hasWebSearch,
                foundKeywords: foundKeywords.length,
                totalKeywords: test.keywords.length
            });

        } catch (error) {
            failedTests++;
            console.log('❌ ERROR:', error.message);
            results.push({
                category: test.category,
                query: test.query,
                passed: false,
                error: error.message
            });
        }
    }

    // Summary
    console.log('\n\n' + '='.repeat(80));
    console.log('📊 TEST SUMMARY');
    console.log('='.repeat(80));
    console.log(`Total Tests: ${tests.length}`);
    console.log(`✅ Passed: ${passedTests}`);
    console.log(`❌ Failed: ${failedTests}`);
    console.log(`Success Rate: ${((passedTests / tests.length) * 100).toFixed(1)}%`);

    console.log('\n📋 Detailed Results:');
    results.forEach((r, i) => {
        const status = r.passed ? '✅' : '❌';
        console.log(`${status} ${i + 1}. ${r.category}`);
        if (r.error) {
            console.log(`   Error: ${r.error}`);
        }
    });

    // Conclusion
    console.log('\n' + '='.repeat(80));
    if (passedTests === tests.length) {
        console.log('🎉 ALL TESTS PASSED! RAG system is working correctly.');
        console.log('✓ Fetching detailed data from dataset');
        console.log('✓ Web fallback only triggers when appropriate');
    } else {
        console.log('⚠️  SOME TESTS FAILED. Review the results above.');
    }
    console.log('='.repeat(80));

    process.exit(failedTests > 0 ? 1 : 0);
}

comprehensiveTest();
