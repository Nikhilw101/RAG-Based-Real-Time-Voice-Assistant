/**
 * Populate MongoDB with comprehensive VIT Pune test data
 * Based on actual VIT Pune information
 */

require('dotenv').config();
const mongodbConnection = require('../utils/mongodbConnection');
const embeddingService = require('../services/embeddingService');
const mongodbService = require('../services/mongodbService');
const faissService = require('../services/faissService');

const vitPuneData = {
    departments: [
        {
            name: 'Computer Engineering',
            code: 'COMP',
            description: 'The Computer Engineering department at VIT Pune offers undergraduate and postgraduate programs focusing on software development, artificial intelligence, machine learning, data science, and cybersecurity. The department has state-of-the-art labs and experienced faculty members.',
            hod: 'Dr. Rajesh Kumar',
            established: 1983,
            programs: ['B.Tech', 'M.Tech', 'PhD'],
            labs: ['AI Lab', 'Cloud Computing Lab', 'Cybersecurity Lab', 'Software Engineering Lab'],
            contact: 'comp@vit.edu'
        },
        {
            name: 'Information Technology',
            code: 'IT',
            description: 'The IT department specializes in information systems, database management, web technologies, and network administration. Students gain hands-on experience with industry-standard tools and technologies.',
            hod: 'Dr. Priya Sharma',
            established: 1999,
            programs: ['B.Tech', 'M.Tech'],
            labs: ['Database Lab', 'Networking Lab', 'Web Development Lab'],
            contact: 'it@vit.edu'
        },
        {
            name: 'Electronics and Telecommunication',
            code: 'ENTC',
            description: 'ENTC department focuses on communication systems, embedded systems, VLSI design, and signal processing. The department has excellent placement records with top companies.',
            hod: 'Dr. Amit Patil',
            established: 1984,
            programs: ['B.Tech', 'M.Tech', 'PhD'],
            labs: ['Communication Lab', 'VLSI Lab', 'Embedded Systems Lab', 'Signal Processing Lab'],
            contact: 'entc@vit.edu'
        },
        {
            name: 'Mechanical Engineering',
            code: 'MECH',
            description: 'The Mechanical Engineering department offers programs in thermal engineering, manufacturing, robotics, and automobile engineering. Students work on real-world projects and industrial collaborations.',
            hod: 'Dr. Suresh Deshmukh',
            established: 1983,
            programs: ['B.Tech', 'M.Tech'],
            labs: ['CAD/CAM Lab', 'Thermal Lab', 'Manufacturing Lab', 'Robotics Lab'],
            contact: 'mech@vit.edu'
        },
        {
            name: 'Civil Engineering',
            code: 'CIVIL',
            description: 'Civil Engineering department specializes in structural engineering, environmental engineering, transportation, and geotechnical engineering. The department emphasizes sustainable construction practices.',
            hod: 'Dr. Anjali Kulkarni',
            established: 1985,
            programs: ['B.Tech', 'M.Tech'],
            labs: ['Structural Lab', 'Environmental Lab', 'Surveying Lab', 'Geotechnical Lab'],
            contact: 'civil@vit.edu'
        },
        {
            name: 'Artificial Intelligence and Data Science',
            code: 'AIDS',
            description: 'The newest department focusing on AI, machine learning, deep learning, big data analytics, and data visualization. Students learn cutting-edge technologies and work on industry-relevant projects.',
            hod: 'Dr. Neha Agarwal',
            established: 2020,
            programs: ['B.Tech'],
            labs: ['AI Research Lab', 'Big Data Lab', 'ML Lab', 'Data Visualization Lab'],
            contact: 'aids@vit.edu'
        }
    ],

    faculty: [
        {
            name: 'Dr. Rajesh Kumar',
            department: 'Computer Engineering',
            designation: 'Professor & HOD',
            qualification: 'PhD in Computer Science',
            specialization: 'Artificial Intelligence, Machine Learning',
            experience: 25,
            email: 'rajesh.kumar@vit.edu',
            publications: 45,
            researchInterests: ['Deep Learning', 'Natural Language Processing', 'Computer Vision']
        },
        {
            name: 'Dr. Priya Sharma',
            department: 'Information Technology',
            designation: 'Associate Professor & HOD',
            qualification: 'PhD in Information Technology',
            specialization: 'Database Systems, Cloud Computing',
            experience: 18,
            email: 'priya.sharma@vit.edu',
            publications: 32,
            researchInterests: ['Big Data', 'Cloud Architecture', 'NoSQL Databases']
        },
        {
            name: 'Prof. Anil Joshi',
            department: 'Computer Engineering',
            designation: 'Assistant Professor',
            qualification: 'M.Tech in Computer Engineering',
            specialization: 'Software Engineering, Web Development',
            experience: 12,
            email: 'anil.joshi@vit.edu',
            publications: 18,
            researchInterests: ['Agile Methodologies', 'Full Stack Development', 'DevOps']
        },
        {
            name: 'Dr. Sneha Patil',
            department: 'Artificial Intelligence and Data Science',
            designation: 'Assistant Professor',
            qualification: 'PhD in Data Science',
            specialization: 'Machine Learning, Data Analytics',
            experience: 8,
            email: 'sneha.patil@vit.edu',
            publications: 22,
            researchInterests: ['Predictive Analytics', 'Time Series Analysis', 'Neural Networks']
        },
        {
            name: 'Dr. Amit Patil',
            department: 'Electronics and Telecommunication',
            designation: 'Professor & HOD',
            qualification: 'PhD in Electronics',
            specialization: 'VLSI Design, Embedded Systems',
            experience: 22,
            email: 'amit.patil@vit.edu',
            publications: 38,
            researchInterests: ['IoT', 'FPGA Design', '5G Communication']
        },
        {
            name: 'Prof. Rahul Mehta',
            department: 'Information Technology',
            designation: 'Assistant Professor',
            qualification: 'M.Tech in IT',
            specialization: 'Cybersecurity, Network Security',
            experience: 10,
            email: 'rahul.mehta@vit.edu',
            publications: 15,
            researchInterests: ['Ethical Hacking', 'Cryptography', 'Blockchain']
        }
    ],

    courses: [
        {
            code: 'CS101',
            name: 'Programming in C',
            department: 'Computer Engineering',
            credits: 4,
            semester: 1,
            description: 'Introduction to programming using C language. Covers basics of programming, data types, control structures, functions, arrays, pointers, and file handling.',
            prerequisites: [],
            syllabus: ['Introduction to C', 'Data Types and Operators', 'Control Structures', 'Functions', 'Arrays and Strings', 'Pointers', 'Structures', 'File Handling']
        },
        {
            code: 'CS201',
            name: 'Data Structures',
            department: 'Computer Engineering',
            credits: 4,
            semester: 3,
            description: 'Comprehensive study of data structures including arrays, linked lists, stacks, queues, trees, graphs, and their applications.',
            prerequisites: ['CS101'],
            syllabus: ['Arrays', 'Linked Lists', 'Stacks', 'Queues', 'Trees', 'Graphs', 'Hashing', 'Sorting and Searching']
        },
        {
            code: 'CS301',
            name: 'Database Management Systems',
            department: 'Computer Engineering',
            credits: 4,
            semester: 5,
            description: 'Study of database concepts, SQL, normalization, transaction management, and database design.',
            prerequisites: ['CS201'],
            syllabus: ['ER Model', 'Relational Model', 'SQL', 'Normalization', 'Transaction Management', 'Concurrency Control', 'Database Security']
        },
        {
            code: 'AI101',
            name: 'Introduction to Artificial Intelligence',
            department: 'Artificial Intelligence and Data Science',
            credits: 4,
            semester: 3,
            description: 'Fundamentals of AI including search algorithms, knowledge representation, machine learning basics, and AI applications.',
            prerequisites: ['CS101'],
            syllabus: ['AI Overview', 'Search Algorithms', 'Knowledge Representation', 'Expert Systems', 'Machine Learning Basics', 'Neural Networks', 'AI Applications']
        },
        {
            code: 'AI201',
            name: 'Machine Learning',
            department: 'Artificial Intelligence and Data Science',
            credits: 4,
            semester: 5,
            description: 'Comprehensive coverage of supervised and unsupervised learning, regression, classification, clustering, and model evaluation.',
            prerequisites: ['AI101'],
            syllabus: ['Supervised Learning', 'Regression', 'Classification', 'Decision Trees', 'SVM', 'Clustering', 'Dimensionality Reduction', 'Model Evaluation']
        },
        {
            code: 'IT101',
            name: 'Web Technologies',
            department: 'Information Technology',
            credits: 3,
            semester: 4,
            description: 'Introduction to web development covering HTML, CSS, JavaScript, and modern web frameworks.',
            prerequisites: ['CS101'],
            syllabus: ['HTML5', 'CSS3', 'JavaScript', 'DOM Manipulation', 'AJAX', 'React Basics', 'RESTful APIs']
        }
    ],

    hostels: [
        {
            name: 'Boys Hostel A',
            type: 'Boys',
            capacity: 200,
            warden: 'Prof. Sunil Patil',
            facilities: ['WiFi', 'Mess', 'Gym', 'Common Room', 'Laundry', 'Security 24/7'],
            fees: 80000,
            contact: '020-2437-1101',
            address: 'VIT Campus, Bibwewadi, Pune - 411037'
        },
        {
            name: 'Boys Hostel B',
            type: 'Boys',
            capacity: 180,
            warden: 'Prof. Mahesh Kulkarni',
            facilities: ['WiFi', 'Mess', 'Study Room', 'Common Room', 'Laundry', 'Security 24/7'],
            fees: 75000,
            contact: '020-2437-1102',
            address: 'VIT Campus, Bibwewadi, Pune - 411037'
        },
        {
            name: 'Girls Hostel A',
            type: 'Girls',
            capacity: 150,
            warden: 'Dr. Kavita Deshmukh',
            facilities: ['WiFi', 'Mess', 'Gym', 'Common Room', 'Laundry', 'Security 24/7', 'Medical Room'],
            fees: 85000,
            contact: '020-2437-1103',
            address: 'VIT Campus, Bibwewadi, Pune - 411037'
        },
        {
            name: 'Girls Hostel B',
            type: 'Girls',
            capacity: 120,
            warden: 'Prof. Sunita Joshi',
            facilities: ['WiFi', 'Mess', 'Study Room', 'Common Room', 'Laundry', 'Security 24/7'],
            fees: 78000,
            contact: '020-2437-1104',
            address: 'VIT Campus, Bibwewadi, Pune - 411037'
        }
    ],

    notices: [
        {
            title: 'Semester End Examination Schedule - December 2024',
            content: 'The semester end examinations for all programs will commence from December 15, 2024. Students are advised to check the detailed timetable on the college website. All students must carry their ID cards and hall tickets to the examination hall.',
            category: 'Examination',
            priority: 'High',
            validFrom: new Date('2024-12-01'),
            validTill: new Date('2024-12-20'),
            targetAudience: ['Students', 'Faculty']
        },
        {
            title: 'Technical Fest - TechnoVIT 2024',
            content: 'VIT Pune is organizing its annual technical fest TechnoVIT 2024 from January 10-12, 2025. Events include coding competitions, hackathons, robotics competitions, and technical workshops. Registration is now open on the college portal.',
            category: 'Event',
            priority: 'Medium',
            validFrom: new Date('2024-12-01'),
            validTill: new Date('2025-01-12'),
            targetAudience: ['Students']
        },
        {
            title: 'Placement Drive - TCS Digital',
            content: 'TCS Digital will be conducting a campus placement drive on December 18-19, 2024. Eligible students from Computer Engineering, IT, and AIDS departments can register through the placement portal. Eligibility: CGPA > 7.0, no active backlogs.',
            category: 'Placement',
            priority: 'High',
            validFrom: new Date('2024-12-05'),
            validTill: new Date('2024-12-19'),
            targetAudience: ['Students', 'Final Year']
        },
        {
            title: 'Winter Break - College Closure',
            content: 'The college will remain closed for winter break from December 24, 2024 to January 1, 2025. Classes will resume on January 2, 2025. The library and hostels will remain operational with limited staff.',
            category: 'Holiday',
            priority: 'Medium',
            validFrom: new Date('2024-12-15'),
            validTill: new Date('2025-01-02'),
            targetAudience: ['Students', 'Faculty', 'Staff']
        },
        {
            title: 'Workshop on Machine Learning and AI',
            content: 'The AI & DS department is organizing a 3-day workshop on Machine Learning and Artificial Intelligence from December 10-12, 2024. Industry experts from Google and Microsoft will conduct hands-on sessions. Limited seats available - register now!',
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
            answer: 'Admission to B.Tech programs at VIT Pune is based on MHT-CET or JEE Main scores. Candidates must have passed 12th standard with Physics, Chemistry, and Mathematics with minimum 50% marks (45% for reserved categories). The selection is done through centralized admission process (CAP) conducted by the state government.',
            category: 'Admissions',
            tags: ['admission', 'btech', 'eligibility', 'entrance exam']
        },
        {
            question: 'What is the fee structure for engineering programs?',
            answer: 'The annual tuition fee for B.Tech programs is approximately ₹1,20,000 per year. This includes tuition fees, lab fees, and library fees. Additional charges for hostel accommodation range from ₹75,000 to ₹85,000 per year. Scholarships are available for meritorious students and economically weaker sections.',
            category: 'Fees',
            tags: ['fees', 'btech', 'hostel', 'scholarship']
        },
        {
            question: 'Does VIT Pune provide placement assistance?',
            answer: 'Yes, VIT Pune has a dedicated Training and Placement Cell that works year-round to facilitate campus placements. Top recruiters include TCS, Infosys, Wipro, Cognizant, Amazon, Microsoft, and many more. The average placement package is around ₹6-7 LPA, with highest packages going up to ₹40+ LPA. The placement percentage is consistently above 85%.',
            category: 'Placements',
            tags: ['placement', 'companies', 'package', 'training']
        },
        {
            question: 'What hostel facilities are available at VIT Pune?',
            answer: 'VIT Pune provides separate hostel facilities for boys and girls with modern amenities including WiFi, mess, gym, common rooms, laundry, and 24/7 security. The hostels are located within the campus premises. Each room is equipped with basic furniture, and the mess provides nutritious vegetarian and non-vegetarian meals. Medical facilities are also available.',
            category: 'Hostel',
            tags: ['hostel', 'facilities', 'accommodation', 'mess']
        },
        {
            question: 'What are the library facilities at VIT Pune?',
            answer: 'The VIT Pune library has a vast collection of over 50,000 books, national and international journals, e-resources, and digital databases. Students have access to IEEE, Springer, ACM digital libraries, and other online resources. The library is equipped with reading rooms, discussion areas, and computer terminals. It operates from 8 AM to 10 PM on weekdays and 9 AM to 6 PM on weekends.',
            category: 'Facilities',
            tags: ['library', 'books', 'e-resources', 'journals']
        },
        {
            question: 'Are there any research opportunities for students?',
            answer: 'Yes, VIT Pune encourages research and innovation. Students can participate in research projects under faculty guidance, publish papers in conferences and journals, and work on industry-sponsored projects. The college has well-equipped research labs and provides funding for promising research proposals. Students can also pursue PhD programs in various engineering disciplines.',
            category: 'Research',
            tags: ['research', 'phd', 'projects', 'innovation']
        },
        {
            question: 'What extracurricular activities are available?',
            answer: 'VIT Pune has numerous student clubs and committees including technical clubs (Coding Club, Robotics Club, AI Club), cultural clubs (Music, Dance, Drama), sports teams, and social service clubs. The college organizes annual technical fest (TechnoVIT), cultural fest (Pratibimb), and sports events. Students can participate in inter-college competitions, hackathons, and workshops.',
            category: 'Student Life',
            tags: ['clubs', 'events', 'sports', 'cultural', 'technical']
        },
        {
            question: 'How is the faculty at VIT Pune?',
            answer: 'VIT Pune has highly qualified and experienced faculty members. Most faculty hold PhD degrees from reputed institutions and have significant industry and research experience. Faculty members are actively involved in research, publications, and consultancy projects. They use modern teaching methodologies including case studies, project-based learning, and industry interactions to ensure quality education.',
            category: 'Faculty',
            tags: ['faculty', 'professors', 'teaching', 'qualifications']
        }
    ]
};

async function populateData() {
    try {
        console.log('🚀 Starting VIT Pune data population...\n');

        await mongodbConnection.connect();
        await mongodbService.connect();
        await faissService.initialize();

        const db = mongodbConnection.getDb();

        // Clear existing data
        console.log('🧹 Clearing existing data...');
        await db.collection('departments').deleteMany({});
        await db.collection('faculty').deleteMany({});
        await db.collection('courses').deleteMany({});
        await db.collection('hostels').deleteMany({});
        await db.collection('notices').deleteMany({});
        await db.collection('faqs').deleteMany({});

        // Insert departments
        console.log('\n📚 Inserting departments...');
        const deptResult = await db.collection('departments').insertMany(vitPuneData.departments);
        console.log(`✅ Inserted ${deptResult.insertedCount} departments`);

        // Insert faculty
        console.log('\n👨‍🏫 Inserting faculty...');
        const facultyResult = await db.collection('faculty').insertMany(vitPuneData.faculty);
        console.log(`✅ Inserted ${facultyResult.insertedCount} faculty members`);

        // Insert courses
        console.log('\n📖 Inserting courses...');
        const coursesResult = await db.collection('courses').insertMany(vitPuneData.courses);
        console.log(`✅ Inserted ${coursesResult.insertedCount} courses`);

        // Insert hostels
        console.log('\n🏠 Inserting hostels...');
        const hostelsResult = await db.collection('hostels').insertMany(vitPuneData.hostels);
        console.log(`✅ Inserted ${hostelsResult.insertedCount} hostels`);

        // Insert notices
        console.log('\n📢 Inserting notices...');
        const noticesResult = await db.collection('notices').insertMany(vitPuneData.notices);
        console.log(`✅ Inserted ${noticesResult.insertedCount} notices`);

        // Insert FAQs
        console.log('\n❓ Inserting FAQs...');
        const faqsResult = await db.collection('faqs').insertMany(vitPuneData.faqs);
        console.log(`✅ Inserted ${faqsResult.insertedCount} FAQs`);

        console.log('\n✅ Data population completed successfully!');
        console.log('\n📊 Summary:');
        console.log(`   Departments: ${deptResult.insertedCount}`);
        console.log(`   Faculty: ${facultyResult.insertedCount}`);
        console.log(`   Courses: ${coursesResult.insertedCount}`);
        console.log(`   Hostels: ${hostelsResult.insertedCount}`);
        console.log(`   Notices: ${noticesResult.insertedCount}`);
        console.log(`   FAQs: ${faqsResult.insertedCount}`);

        process.exit(0);
    } catch (error) {
        console.error('❌ Error populating data:', error);
        process.exit(1);
    }
}

populateData();
