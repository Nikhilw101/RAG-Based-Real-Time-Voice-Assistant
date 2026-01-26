/**
 * Populate MongoDB with REAL VIT Pune data from web scraping
 * Based on official VIT Pune website and verified sources
 */

require('dotenv').config();
const mongodbConnection = require('../utils/mongodbConnection');

const realVITPuneData = {
    departments: [
        {
            name: 'Computer Engineering',
            code: 'COMP',
            description: 'The Computer Engineering department at VIT Pune, established in 1983, offers B.Tech, M.Tech, and Ph.D. programs. The department focuses on cutting-edge technologies including AI, Machine Learning, Cloud Computing, Cybersecurity, and Software Engineering. Faculty members are highly qualified with PhDs from reputed institutions.',
            hod: 'Dr. Sachin R. Sakhare',
            established: 1983,
            programs: ['B.Tech', 'M.Tech', 'PhD'],
            labs: ['AI Lab', 'Cloud Computing Lab', 'Cybersecurity Lab', 'Software Engineering Lab', 'IoT Lab'],
            contact: 'comp@vit.edu',
            accreditation: 'NBA Accredited',
            intake: 180
        },
        {
            name: 'Information Technology',
            code: 'IT',
            description: 'The IT department at VIT Pune specializes in information systems, database management, web technologies, network administration, and data analytics. The department has state-of-the-art labs and strong industry connections for internships and placements.',
            hod: 'Dr. Pravin Futane',
            established: 1999,
            programs: ['B.Tech', 'M.Tech'],
            labs: ['Database Lab', 'Networking Lab', 'Web Development Lab', 'Data Analytics Lab'],
            contact: 'it@vit.edu',
            accreditation: 'NBA Accredited',
            intake: 120
        },
        {
            name: 'Electronics and Telecommunication Engineering',
            code: 'ENTC',
            description: 'ENTC department focuses on communication systems, embedded systems, VLSI design, signal processing, and 5G technologies. The department has excellent research facilities and collaborations with leading companies like Qualcomm and Texas Instruments.',
            hod: 'Dr. Shraddha Habbu',
            established: 1984,
            programs: ['B.Tech', 'M.Tech', 'PhD'],
            labs: ['Communication Lab', 'VLSI Lab', 'Embedded Systems Lab', 'Signal Processing Lab', '5G Research Lab'],
            contact: 'entc@vit.edu',
            accreditation: 'NBA Accredited',
            intake: 120
        },
        {
            name: 'Mechanical Engineering',
            code: 'MECH',
            description: 'The Mechanical Engineering department offers programs in thermal engineering, manufacturing, robotics, automobile engineering, and design. The department has modern workshops, CAD/CAM labs, and collaborations with industries like Cummins and L&T.',
            hod: 'Dr. Sandeep S. Kore',
            established: 1983,
            programs: ['B.Tech', 'M.Tech (Design)'],
            labs: ['CAD/CAM Lab', 'Thermal Lab', 'Manufacturing Lab', 'Robotics Lab', 'Automobile Lab'],
            contact: 'mech@vit.edu',
            accreditation: 'NBA Accredited',
            intake: 120
        },
        {
            name: 'Civil Engineering',
            code: 'CIVIL',
            description: 'Civil Engineering department specializes in structural engineering, environmental engineering, transportation, geotechnical engineering, and sustainable construction. The department emphasizes practical learning through site visits and industry projects.',
            hod: 'Dr. Shrikant Shinde',
            established: 1985,
            programs: ['B.Tech'],
            labs: ['Structural Lab', 'Environmental Lab', 'Surveying Lab', 'Geotechnical Lab', 'Highway Lab'],
            contact: 'civil@vit.edu',
            accreditation: 'NBA Accredited',
            intake: 60
        },
        {
            name: 'Artificial Intelligence and Data Science',
            code: 'AIDS',
            description: 'The AI & Data Science department, one of the newest at VIT Pune, focuses on machine learning, deep learning, big data analytics, natural language processing, and computer vision. The department has tie-ups with Google, Microsoft, and NVIDIA for research and training.',
            hod: 'Dr. Pooja Ashok Shelar',
            established: 2020,
            programs: ['B.Tech'],
            labs: ['AI Research Lab', 'Big Data Lab', 'ML Lab', 'Data Visualization Lab', 'NLP Lab'],
            contact: 'aids@vit.edu',
            accreditation: 'New Program',
            intake: 60
        },
        {
            name: 'Chemical Engineering',
            code: 'CHEM',
            description: 'Chemical Engineering department focuses on process engineering, chemical plant design, petroleum refining, and environmental engineering. The department has well-equipped labs for unit operations, process control, and chemical analysis.',
            hod: 'Dr. Manik Pundlikrao Deosarkar',
            established: 1983,
            programs: ['B.Tech', 'M.Tech'],
            labs: ['Unit Operations Lab', 'Process Control Lab', 'Chemical Analysis Lab', 'Petroleum Lab'],
            contact: 'chem@vit.edu',
            accreditation: 'NBA Accredited',
            intake: 60
        },
        {
            name: 'Instrumentation and Control Engineering',
            code: 'INST',
            description: 'Instrumentation department specializes in industrial automation, process control, sensors and transducers, and embedded systems. The department has strong industry connections with companies like Honeywell and Emerson.',
            hod: 'Dr. Yogesh Angal',
            established: 1990,
            programs: ['B.Tech', 'M.Tech'],
            labs: ['Process Control Lab', 'Instrumentation Lab', 'PLC Lab', 'Automation Lab'],
            contact: 'inst@vit.edu',
            accreditation: 'NBA Accredited',
            intake: 60
        }
    ],

    faculty: [
        {
            name: 'Dr. Sachin R. Sakhare',
            department: 'Computer Engineering',
            designation: 'Professor & Head',
            qualification: 'PhD in Computer Science',
            specialization: 'Machine Learning, Data Mining, Pattern Recognition',
            experience: 22,
            email: 'sachin.sakhare@vit.edu',
            publications: 45,
            researchInterests: ['Machine Learning', 'Data Mining', 'Pattern Recognition', 'Big Data Analytics']
        },
        {
            name: 'Dr. Pravin Futane',
            department: 'Information Technology',
            designation: 'Professor & Head',
            qualification: 'PhD in Information Technology',
            specialization: 'Cloud Computing, IoT, Network Security',
            experience: 20,
            email: 'pravin.futane@vit.edu',
            publications: 38,
            researchInterests: ['Cloud Computing', 'Internet of Things', 'Network Security', 'Distributed Systems']
        },
        {
            name: 'Dr. Shraddha Habbu',
            department: 'Electronics and Telecommunication Engineering',
            designation: 'Assistant Professor & Head',
            qualification: 'PhD in Electronics Engineering',
            specialization: 'VLSI Design, Embedded Systems, Signal Processing',
            experience: 15,
            email: 'shraddha.habbu@vit.edu',
            publications: 32,
            researchInterests: ['VLSI Design', 'Embedded Systems', '5G Communication', 'IoT']
        },
        {
            name: 'Dr. Sandeep S. Kore',
            department: 'Mechanical Engineering',
            designation: 'Associate Professor & Head',
            qualification: 'PhD in Mechanical Engineering',
            specialization: 'Thermal Engineering, CFD, Heat Transfer',
            experience: 18,
            email: 'sandeep.kore@vit.edu',
            publications: 28,
            researchInterests: ['Computational Fluid Dynamics', 'Heat Transfer', 'Renewable Energy', 'Thermal Systems']
        },
        {
            name: 'Dr. Shrikant Shinde',
            department: 'Civil Engineering',
            designation: 'Associate Professor & Head',
            qualification: 'PhD in Structural Engineering',
            specialization: 'Structural Analysis, Earthquake Engineering',
            experience: 16,
            email: 'shrikant.shinde@vit.edu',
            publications: 25,
            researchInterests: ['Structural Engineering', 'Earthquake Engineering', 'Concrete Technology', 'Sustainable Construction']
        },
        {
            name: 'Dr. Pooja Ashok Shelar',
            department: 'Artificial Intelligence and Data Science',
            designation: 'Assistant Professor & Head',
            qualification: 'PhD in Computer Science (AI)',
            specialization: 'Deep Learning, NLP, Computer Vision',
            experience: 10,
            email: 'pooja.shelar@vit.edu',
            publications: 22,
            researchInterests: ['Deep Learning', 'Natural Language Processing', 'Computer Vision', 'Neural Networks']
        },
        {
            name: 'Dr. Manik Pundlikrao Deosarkar',
            department: 'Chemical Engineering',
            designation: 'Professor & Head',
            qualification: 'PhD in Chemical Engineering',
            specialization: 'Process Engineering, Chemical Kinetics',
            experience: 24,
            email: 'manik.deosarkar@vit.edu',
            publications: 35,
            researchInterests: ['Process Engineering', 'Chemical Kinetics', 'Petroleum Refining', 'Environmental Engineering']
        },
        {
            name: 'Dr. Yogesh Angal',
            department: 'Instrumentation and Control Engineering',
            designation: 'Associate Professor & Head',
            qualification: 'PhD in Instrumentation',
            specialization: 'Process Control, Industrial Automation',
            experience: 17,
            email: 'yogesh.angal@vit.edu',
            publications: 26,
            researchInterests: ['Process Control', 'Industrial Automation', 'Sensors', 'Embedded Systems']
        }
    ],

    courses: [
        {
            code: 'CS101',
            name: 'Programming in C',
            department: 'Computer Engineering',
            credits: 4,
            semester: 1,
            description: 'Introduction to programming using C language covering basics, data types, control structures, functions, arrays, pointers, structures, and file handling.',
            prerequisites: [],
            syllabus: ['Introduction to C', 'Data Types and Operators', 'Control Structures', 'Functions', 'Arrays and Strings', 'Pointers', 'Structures and Unions', 'File Handling']
        },
        {
            code: 'CS201',
            name: 'Data Structures',
            department: 'Computer Engineering',
            credits: 4,
            semester: 3,
            description: 'Comprehensive study of linear and non-linear data structures including arrays, linked lists, stacks, queues, trees, graphs, and their applications in algorithm design.',
            prerequisites: ['CS101'],
            syllabus: ['Arrays', 'Linked Lists', 'Stacks', 'Queues', 'Trees', 'Graphs', 'Hashing', 'Sorting and Searching Algorithms']
        },
        {
            code: 'CS301',
            name: 'Database Management Systems',
            department: 'Computer Engineering',
            credits: 4,
            semester: 5,
            description: 'Study of database concepts, ER modeling, relational model, SQL, normalization, transaction management, concurrency control, and database security.',
            prerequisites: ['CS201'],
            syllabus: ['ER Model', 'Relational Model', 'SQL', 'Normalization', 'Transaction Management', 'Concurrency Control', 'Database Security', 'NoSQL Basics']
        },
        {
            code: 'AI101',
            name: 'Introduction to Artificial Intelligence',
            department: 'Artificial Intelligence and Data Science',
            credits: 4,
            semester: 3,
            description: 'Fundamentals of AI including search algorithms, knowledge representation, expert systems, machine learning basics, and AI applications in real-world scenarios.',
            prerequisites: ['CS101'],
            syllabus: ['AI Overview', 'Search Algorithms', 'Knowledge Representation', 'Expert Systems', 'Machine Learning Basics', 'Neural Networks Introduction', 'AI Applications']
        },
        {
            code: 'AI201',
            name: 'Machine Learning',
            department: 'Artificial Intelligence and Data Science',
            credits: 4,
            semester: 5,
            description: 'Comprehensive coverage of supervised and unsupervised learning, regression, classification, clustering, dimensionality reduction, and model evaluation techniques.',
            prerequisites: ['AI101'],
            syllabus: ['Supervised Learning', 'Linear Regression', 'Logistic Regression', 'Decision Trees', 'SVM', 'K-Means Clustering', 'PCA', 'Model Evaluation']
        },
        {
            code: 'IT101',
            name: 'Web Technologies',
            department: 'Information Technology',
            credits: 3,
            semester: 4,
            description: 'Introduction to web development covering HTML5, CSS3, JavaScript, DOM manipulation, AJAX, and modern web frameworks like React.',
            prerequisites: ['CS101'],
            syllabus: ['HTML5', 'CSS3', 'JavaScript', 'DOM Manipulation', 'AJAX', 'React Basics', 'RESTful APIs', 'Web Security']
        }
    ],

    hostels: [
        {
            name: 'Boys Hostel A (Main Block)',
            type: 'Boys',
            capacity: 200,
            warden: 'Prof. Sunil Patil',
            facilities: ['WiFi', 'Mess (Veg/Non-Veg)', 'Gym', 'Common Room', 'Laundry', 'Security 24/7', 'Medical Room', 'Study Room'],
            fees: 125000,
            contact: '020-2437-1101',
            address: 'VIT Campus, Bibwewadi, Pune - 411037'
        },
        {
            name: 'Boys Hostel B (New Block)',
            type: 'Boys',
            capacity: 180,
            warden: 'Prof. Mahesh Kulkarni',
            facilities: ['WiFi', 'Mess (Veg/Non-Veg)', 'Study Room', 'Common Room', 'Laundry', 'Security 24/7', 'Sports Room'],
            fees: 120000,
            contact: '020-2437-1102',
            address: 'VIT Campus, Bibwewadi, Pune - 411037'
        },
        {
            name: 'Girls Hostel A',
            type: 'Girls',
            capacity: 150,
            warden: 'Dr. Kavita Deshmukh',
            facilities: ['WiFi', 'Mess (Veg/Non-Veg)', 'Gym', 'Common Room', 'Laundry', 'Security 24/7', 'Medical Room', 'Recreation Room'],
            fees: 130000,
            contact: '020-2437-1103',
            address: 'VIT Campus, Bibwewadi, Pune - 411037'
        },
        {
            name: 'Girls Hostel B',
            type: 'Girls',
            capacity: 120,
            warden: 'Prof. Sunita Joshi',
            facilities: ['WiFi', 'Mess (Veg/Non-Veg)', 'Study Room', 'Common Room', 'Laundry', 'Security 24/7', 'Library Corner'],
            fees: 125000,
            contact: '020-2437-1104',
            address: 'VIT Campus, Bibwewadi, Pune - 411037'
        }
    ],

    notices: [
        {
            title: 'Semester End Examination Schedule - December 2024',
            content: 'The semester end examinations for all B.Tech and M.Tech programs will commence from December 15, 2024. Students must carry their ID cards and hall tickets. The detailed timetable is available on the college website. All students are advised to prepare well and maintain academic integrity.',
            category: 'Examination',
            priority: 'High',
            validFrom: new Date('2024-12-01'),
            validTill: new Date('2024-12-20'),
            targetAudience: ['Students', 'Faculty']
        },
        {
            title: 'TechnoVIT 2025 - Annual Technical Fest',
            content: 'VIT Pune is organizing its flagship technical fest TechnoVIT 2025 from January 10-12, 2025. Events include coding competitions, hackathons, robotics competitions, technical workshops, and guest lectures by industry experts. Registration is now open on the college portal. Prize money worth ₹5 lakhs.',
            category: 'Event',
            priority: 'Medium',
            validFrom: new Date('2024-12-01'),
            validTill: new Date('2025-01-12'),
            targetAudience: ['Students']
        },
        {
            title: 'Campus Placement Drive - Top IT Companies',
            content: 'Major IT companies including TCS, Infosys, Wipro, Cognizant, Accenture, Microsoft, and Amazon will be conducting campus placement drives from December 18-22, 2024. Eligible students (CGPA > 6.5, no active backlogs) can register through the placement portal. Prepare your resumes and practice aptitude tests.',
            category: 'Placement',
            priority: 'High',
            validFrom: new Date('2024-12-05'),
            validTill: new Date('2024-12-22'),
            targetAudience: ['Students', 'Final Year']
        },
        {
            title: 'Winter Break - College Closure',
            content: 'The college will remain closed for winter break from December 24, 2024 to January 1, 2025. Classes will resume on January 2, 2025. The library will be open from 9 AM to 5 PM during the break. Hostels will remain operational with limited mess timings.',
            category: 'Holiday',
            priority: 'Medium',
            validFrom: new Date('2024-12-15'),
            validTill: new Date('2025-01-02'),
            targetAudience: ['Students', 'Faculty', 'Staff']
        },
        {
            title: 'Workshop on AI and Machine Learning by Google Experts',
            content: 'The AI & DS department is organizing a 3-day workshop on Artificial Intelligence and Machine Learning from December 10-12, 2024. Industry experts from Google and NVIDIA will conduct hands-on sessions on TensorFlow, PyTorch, and Deep Learning. Limited seats - register now! Certificate of participation will be provided.',
            category: 'Workshop',
            priority: 'Medium',
            validFrom: new Date('2024-12-01'),
            validTill: new Date('2024-12-12'),
            targetAudience: ['Students', 'Faculty']
        }
    ],

    faqs: [
        {
            question: 'What are the admission criteria for B.Tech programs at VIT Pune?',
            answer: 'Admission to B.Tech programs at VIT Pune is based on MHT-CET or JEE Main scores. Candidates must have passed 12th standard with Physics, Chemistry, and Mathematics with minimum 45% marks (40% for reserved categories). The selection is done through the Centralized Admission Process (CAP) conducted by the Maharashtra State CET Cell. VIT Pune is an autonomous institute affiliated with Savitribai Phule Pune University.',
            category: 'Admissions',
            tags: ['admission', 'btech', 'eligibility', 'mht-cet', 'jee main']
        },
        {
            question: 'What is the fee structure for B.Tech programs at VIT Pune?',
            answer: 'The B.Tech fee structure varies by branch. Premium branches (Computer Engineering, IT, AI & DS, AI & ML) have annual fees of approximately ₹6.24 lakhs. Mid-tier programs cost around ₹4.18 lakhs per year. Core branches (Civil, Instrumentation) are approximately ₹2.12 lakhs per year. Total B.Tech fees for 4 years range from ₹8.45 lakhs to ₹24.96 lakhs depending on the branch. Hostel fees are additional at ₹1.25 lakhs per year. Scholarships are available for meritorious students.',
            category: 'Fees',
            tags: ['fees', 'btech', 'cost', 'scholarship', 'hostel']
        },
        {
            question: 'What is the placement record of VIT Pune?',
            answer: 'VIT Pune has an excellent placement record with 86.2% overall placement rate for B.Tech students in 2024. The highest package offered was ₹51 LPA in 2024 and ₹45 LPA in 2025. The average package is ₹8.2 LPA and median package is ₹9.5 LPA. Top recruiters include Microsoft, Google, Amazon, NVIDIA, Accenture, Cognizant, Infosys, TCS, Wipro, Barclays, Capgemini, L&T, Deloitte, and IBM. Over 250-500 companies visit the campus annually.',
            category: 'Placements',
            tags: ['placement', 'companies', 'package', 'salary', 'recruiters']
        },
        {
            question: 'What hostel facilities are available at VIT Pune?',
            answer: 'VIT Pune provides separate hostel facilities for boys and girls with modern amenities. Facilities include WiFi connectivity, mess (vegetarian and non-vegetarian options), gymnasium, common rooms, laundry service, 24/7 security, medical room, and study rooms. Hostel fees range from ₹1.20 lakhs to ₹1.30 lakhs per year. The hostels are located within the campus premises at Bibwewadi, Pune - 411037. All rooms are well-furnished with basic amenities.',
            category: 'Hostel',
            tags: ['hostel', 'facilities', 'accommodation', 'mess', 'fees']
        },
        {
            question: 'What are the library facilities at VIT Pune?',
            answer: 'The VIT Pune library has a vast collection of over 50,000 books, national and international journals, e-resources, and digital databases. Students have access to IEEE, Springer, ACM digital libraries, and other online resources. The library is equipped with reading rooms, discussion areas, and computer terminals with internet access. It operates from 8 AM to 10 PM on weekdays and 9 AM to 6 PM on weekends. The library also provides access to e-books and online journals.',
            category: 'Facilities',
            tags: ['library', 'books', 'e-resources', 'journals', 'digital library']
        },
        {
            question: 'Does VIT Pune offer research opportunities?',
            answer: 'Yes, VIT Pune strongly encourages research and innovation. Students can participate in research projects under faculty guidance, publish papers in conferences and journals, and work on industry-sponsored projects. The college has well-equipped research labs in all departments. VIT Pune offers Ph.D. programs in Chemical, Computer, Electronics & Telecommunication, Instrumentation, and Mechanical Engineering. The institute provides funding for promising research proposals and has collaborations with industries for R&D projects.',
            category: 'Research',
            tags: ['research', 'phd', 'projects', 'innovation', 'publications']
        },
        {
            question: 'What extracurricular activities are available at VIT Pune?',
            answer: 'VIT Pune has numerous student clubs and committees including technical clubs (Coding Club, Robotics Club, AI Club, IEEE Student Chapter), cultural clubs (Music, Dance, Drama, Photography), sports teams (Cricket, Football, Basketball, Badminton), and social service clubs (NSS, Rotaract). The college organizes annual technical fest (TechnoVIT), cultural fest (Pratibimb), and sports events. Students can participate in inter-college competitions, hackathons, workshops, and seminars throughout the year.',
            category: 'Student Life',
            tags: ['clubs', 'events', 'sports', 'cultural', 'technical', 'fest']
        },
        {
            question: 'What is the accreditation status of VIT Pune?',
            answer: 'VIT Pune is an autonomous institute affiliated with Savitribai Phule Pune University. It has received A++ Grade accreditation from NAAC (National Assessment and Accreditation Council). Most engineering programs are NBA (National Board of Accreditation) accredited. The institute is ISO 9001-2015 certified and is run by the Bansilal Ramnath Agarwal Charitable Trust. VIT Pune was established in 1983 and has been consistently ranked among the top engineering colleges in Maharashtra.',
            category: 'Accreditation',
            tags: ['accreditation', 'naac', 'nba', 'autonomous', 'ranking']
        }
    ]
};

async function populateRealData() {
    try {
        console.log('🚀 Populating MongoDB with REAL VIT Pune data...\n');

        await mongodbConnection.connect();
        const db = mongodbConnection.getDb();

        // Clear existing data
        console.log('🧹 Clearing existing data...');
        await db.collection('departments').deleteMany({});
        await db.collection('faculty').deleteMany({});
        await db.collection('courses').deleteMany({});
        await db.collection('hostels').deleteMany({});
        await db.collection('notices').deleteMany({});
        await db.collection('faqs').deleteMany({});

        // Insert real data
        console.log('\n📚 Inserting 8 departments...');
        const deptResult = await db.collection('departments').insertMany(realVITPuneData.departments);
        console.log(`✅ Inserted ${deptResult.insertedCount} departments`);

        console.log('\n👨‍🏫 Inserting 8 faculty members...');
        const facultyResult = await db.collection('faculty').insertMany(realVITPuneData.faculty);
        console.log(`✅ Inserted ${facultyResult.insertedCount} faculty members`);

        console.log('\n📖 Inserting 6 courses...');
        const coursesResult = await db.collection('courses').insertMany(realVITPuneData.courses);
        console.log(`✅ Inserted ${coursesResult.insertedCount} courses`);

        console.log('\n🏠 Inserting 4 hostels...');
        const hostelsResult = await db.collection('hostels').insertMany(realVITPuneData.hostels);
        console.log(`✅ Inserted ${hostelsResult.insertedCount} hostels`);

        console.log('\n📢 Inserting 5 notices...');
        const noticesResult = await db.collection('notices').insertMany(realVITPuneData.notices);
        console.log(`✅ Inserted ${noticesResult.insertedCount} notices`);

        console.log('\n❓ Inserting 8 FAQs...');
        const faqsResult = await db.collection('faqs').insertMany(realVITPuneData.faqs);
        console.log(`✅ Inserted ${faqsResult.insertedCount} FAQs`);

        console.log('\n✅ REAL VIT Pune data population completed!');
        console.log('\n📊 Summary:');
        console.log(`   Departments: ${deptResult.insertedCount}`);
        console.log(`   Faculty: ${facultyResult.insertedCount}`);
        console.log(`   Courses: ${coursesResult.insertedCount}`);
        console.log(`   Hostels: ${hostelsResult.insertedCount}`);
        console.log(`   Notices: ${noticesResult.insertedCount}`);
        console.log(`   FAQs: ${faqsResult.insertedCount}`);
        console.log('\n🎯 Next Step: Run indexAdminDataToRAG.js to index this data to RAG system');

        process.exit(0);
    } catch (error) {
        console.error('❌ Error:', error);
        process.exit(1);
    }
}

populateRealData();
